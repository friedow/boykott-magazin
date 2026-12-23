// Breaks the article into screen-height pages of three columns, separated by a
// page divider. A sheet gets a fixed height and `column-fill: auto`, so text
// that does not fit spills into a fourth column outside the box — that spill is
// what we measure to decide where a page ends. A paragraph that straddles the
// break is split at a word boundary, a list (footnotes included) between its
// items, so the last column fills to the bottom.
(function () {
  const content = document.querySelector(".article-content");
  if (!content) return;

  // The pristine flow, cloned on every pass so we can re-paginate on resize.
  const source = Array.from(content.children);
  if (!source.length) return;

  const WORD = /\S/;
  const EMBED = "img, br, hr, svg, video, iframe";

  const isHeading = (node) => node && /^H[1-6]$/.test(node.tagName);
  const canSplit = (node) => node.tagName === "P" || node.tagName === "BLOCKQUOTE";

  const textNodes = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    let node;
    while ((node = walker.nextNode())) found.push(node);
    return found;
  };

  // Words and the whitespace between them, in document order.
  const tokenize = (text) => text.split(/(\s+)/).filter((token) => token !== "");

  const countWords = (root) => {
    let words = 0;
    for (const text of textNodes(root)) {
      for (const token of tokenize(text.data)) if (WORD.test(token)) words++;
    }
    return words;
  };

  // Inline markup left holding no words after a slice would still draw a box.
  const prune = (root) => {
    for (const node of Array.from(root.querySelectorAll("*")).reverse()) {
      if (node.matches(EMBED) || node.querySelector(EMBED)) continue;
      if (!node.textContent.trim()) node.remove();
    }
  };

  // A copy of `root` holding only the words in [from, to).
  const sliceWords = (root, from, to) => {
    const copy = root.cloneNode(true);
    let index = 0;
    let open = false;

    for (const text of textNodes(copy)) {
      let kept = "";
      for (const token of tokenize(text.data)) {
        if (WORD.test(token)) {
          if (index >= from && index < to) {
            kept += token;
            open = true;
          }
          index++;
        } else if (open && index < to) {
          kept += token;
        }
      }
      text.data = kept;
    }

    prune(copy);
    return copy;
  };

  const overflows = (sheet) => sheet.scrollWidth > sheet.clientWidth + 1;

  // Splits `node` into `count` parts (words or list items) and finds, by bisection, the most
  // leading parts that still fit on `sheet`: { head, tail } built by `slice(node, from, to)`,
  // or null when not even one part fits beside the sheet's content.
  const splitToFit = (sheet, node, count, slice) => {
    if (count < 2) return null;

    let fitting = 0;
    let tooMany = count;
    let head = null;

    while (tooMany - fitting > 1) {
      const middle = (fitting + tooMany) >> 1;
      const candidate = slice(node, 0, middle);
      sheet.append(candidate);
      const fits = !overflows(sheet);
      candidate.remove();

      if (fits) {
        fitting = middle;
        head = candidate;
      } else {
        tooMany = middle;
      }
    }

    if (!fitting || !head) return null;
    return { head, tail: slice(node, fitting, count) };
  };

  // Largest word-prefix of a paragraph that still fits on `sheet`, plus the rest.
  const splitWordsToFit = (sheet, node) => splitToFit(sheet, node, countWords(node), sliceWords);

  // The list a node holds: the node itself, or the one in the footnotes block.
  const listOf = (node) => (/^[OU]L$/.test(node.tagName) ? node : node.querySelector(":scope > ol, :scope > ul"));

  // A copy of `node` holding only list items [from, to). A continuation keeps
  // counting where the first part stopped and drops the footnotes' rule.
  const sliceItems = (node, from, to) => {
    const copy = node.cloneNode(true);
    const list = listOf(copy);
    Array.from(list.children).forEach((item, index) => {
      if (index < from || index >= to) item.remove();
    });
    if (from > 0) {
      if (list.tagName === "OL") list.start += from;
      for (const rule of copy.querySelectorAll(":scope > hr")) rule.remove();
    }
    return copy;
  };

  // Most leading list items of `node` that still fit on `sheet`, plus the rest.
  const splitListToFit = (sheet, node) => {
    const list = listOf(node);
    return splitToFit(sheet, node, list ? list.children.length : 0, sliceItems);
  };

  const newSheet = () => {
    const sheet = document.createElement("div");
    sheet.className = "article-sheet";
    return sheet;
  };

  const newDivider = (page) => {
    const divider = document.createElement("p");
    divider.className = "page-divider";
    divider.textContent = `Seite ${page}`;
    return divider;
  };

  // Gives the browser a moment to paint and answer input.
  const yieldToMain = () =>
    globalThis.scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve));

  // Counts layout passes, so a pass overtaken by a newer one (after a resize) gives up.
  let pass = 0;

  // The pages are set in a hidden copy of the text, as wide as the real one, and swapped in
  // once all are done. Setting a long article takes a while, so it pauses after every page
  // instead of blocking the page in one long task; meanwhile the reader sees the plain text.
  const paginate = async () => {
    const current = ++pass;
    const stage = content.cloneNode(false);
    stage.classList.add("is-paginated");
    stage.setAttribute("aria-hidden", "true");
    // fixed: out of the flow without adding to the page's scroll height
    Object.assign(stage.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: `${content.getBoundingClientRect().width}px`,
      visibility: "hidden",
    });
    content.after(stage);

    try {
      const queue = source.map((node) => node.cloneNode(true));

      // The end mark goes after the last paragraph of text. It is set before
      // measuring, so a line it pushes over counts towards the page.
      const textEnd = queue.findLast((node) => node.tagName === "P");
      if (textEnd) textEnd.classList.add("is-text-end");

      let sheet = newSheet();
      let pages = 1;
      stage.append(sheet);

      while (queue.length) {
        const node = queue.shift();
        sheet.append(node);
        if (!overflows(sheet)) continue;

        node.remove();

        const carried = [];
        const parts = canSplit(node) ? splitWordsToFit(sheet, node) : splitListToFit(sheet, node);

        if (parts) {
          // Only the paragraph's last part carries the end mark.
          parts.head.classList.remove("is-text-end");
          sheet.append(parts.head);
          queue.unshift(parts.tail);
        } else if (!sheet.children.length) {
          // An unsplittable node taller than a whole page has nowhere else to go.
          sheet.append(node);
          continue;
        } else {
          queue.unshift(node);
          // Don't leave a section heading stranded at the bottom of a page.
          while (isHeading(sheet.lastElementChild) && sheet.children.length > 1) {
            carried.unshift(sheet.lastElementChild);
            sheet.lastElementChild.remove();
          }
        }

        stage.append(newDivider(++pages));
        sheet = newSheet();
        stage.append(sheet);
        if (carried.length) sheet.append(...carried);

        await yieldToMain();
        if (current !== pass) return;
      }

      // The last page fills its columns one after another like every other page.
      // Only when its text ends in the first column does it shrink to that text,
      // instead of leaving a screen of empty columns below it.
      const sheetBox = sheet.getBoundingClientRect();
      const end = sheet.lastElementChild.getBoundingClientRect();
      if (end.right <= sheetBox.left + sheetBox.width / 3) {
        sheet.classList.add("is-single-column");
      }

      content.classList.add("is-paginated");
      content.replaceChildren(...stage.childNodes);
    } finally {
      // overtaken, failed or done: the hidden copy goes, the reader keeps the plain text or the pages
      stage.remove();
    }
  };

  // Whether the text is set in pages: the stylesheet says so in --paginate, so the
  // breakpoint lives there alone (phones read one continuous column, no sheets).
  const paginates = () => getComputedStyle(content).getPropertyValue("--paginate").trim() === "yes";

  const flow = () => {
    pass++;
    content.classList.remove("is-paginated");
    content.replaceChildren(...source.map((node) => node.cloneNode(true)));
  };

  const layout = () => {
    if (paginates()) {
      paginate().catch(reportError);
      return;
    }
    // Mobile browsers fire resize when the URL bar hides; skip if already flowing.
    if (content.classList.contains("is-paginated")) flow();
  };

  // Webfont metrics decide where the breaks fall, so wait for them.
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);

  let pending;
  addEventListener("resize", () => {
    clearTimeout(pending);
    pending = setTimeout(layout, 150);
  });
})();
