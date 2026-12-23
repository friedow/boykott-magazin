// Sends the newsletter sign-up (layouts/partials/newsletter-form.html) to Sendinblue in the
// background and shows the outcome below the form. Sendinblue answers in JSON, so without
// this script the browser would leave the page for a bare JSON response.
(function () {
  const form = document.querySelector(".newsletter form");
  if (!form) return;
  const button = form.querySelector("button");
  const status = form.querySelector(".newsletter-status");

  const DONE = "Danke für eure Anmeldung!";
  const FAILED = "Die Anmeldung hat leider nicht geklappt. Bitte versucht es noch einmal.";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    let message = FAILED;
    try {
      // a form-encoded body keeps this a simple request: Sendinblue rejects CORS preflights
      const response = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) });
      const result = await response.json();
      if (result.success) {
        form.reset();
        message = DONE;
      } else {
        // Sendinblue names the field it did not accept, e.g. { errors: { EMAIL: "…" } }
        message = Object.values(result.errors ?? {})[0] ?? FAILED;
      }
    } catch {
      // offline, blocked or an answer that is not JSON: FAILED stands
    }
    status.textContent = message;
    status.hidden = false;
    button.disabled = false;
  });
})();
