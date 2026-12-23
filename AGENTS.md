# Development

## Repository structure

| Directory    | Purpose                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/`   | GitHub assets, e.g. the screenshot shown in the README, and the workflow deploying the website to GitHub Pages.                                                                       |
| `assets/`    | Files Hugo processes: stylesheets (`css/`, one per component, bundled via `main.css`), scripts (`js/`) and the logo. Fonts and MapLibre are mounted in from the flake, not committed. |
| `content/`   | The site's pages in Markdown: editions with their categories and articles (`ausgaben/`), news (`news/`) and plain pages (Über, Kontakt, Impressum, …).                                |
| `data/`      | YAML data used by templates: author bios (`authors.yaml`) and the shops selling the magazine (`shops.yaml`).                                                                          |
| `layouts/`   | Hugo templates: the base frame (`_default/`), page layouts per section (`ausgaben/`, `news/`), partials and shortcodes.                                                               |
| `magazin/`   | Local source material of the printed issues (covers, images, print PDFs, fonts). Ignored by git.                                                                                      |
| `nix/`       | The flake's outputs as flake-parts modules: dev shell, formatter and one module per package in `packages/<name>/` (fonts, MapLibre, web assets, website).                             |
| `public/`    | Hugo's build output. Generated, ignored by git.                                                                                                                                       |
| `resources/` | Hugo's cache of processed assets and images. Generated, ignored by git.                                                                                                               |

## Tools

- `nix develop` — dev shell with Hugo; also links the flake-built fonts and MapLibre to `.web-assets`, which `hugo.yaml`
  mounts into `assets/`. With direnv this happens automatically. Reload the shell after changing a package in `nix/`.
- `nix fmt` — formats the Nix files (nixfmt) and the CSS and JS (Prettier).
- `nix build` — builds the website (the default package) into `result/`. `nix build .#<package>` builds a single
  output, e.g. `.#web-assets`, `.#archivo`, `.#maplibre-gl`.
- `nix flake check` — checks all flake outputs at once (formatting and the website build with `--panicOnWarning`).
  It is expensive; prefer the specific command (`nix fmt`, `nix build`) for what you changed.
