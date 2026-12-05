# Architecture Deck System

[![CI](https://github.com/tafreeman/architecture-deck-system/actions/workflows/ci.yml/badge.svg)](https://github.com/tafreeman/architecture-deck-system/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://tafreeman.github.io/architecture-deck-system/demo/)

A browser app for building and presenting technical slide decks as code. It is written in React 19 and TypeScript and is built with Vite 8.

It ships with 6 content decks, 39 registered layouts, 16 themes, and 4 style modes. You can export a deck as one HTML file, as PNG images, or as a PDF.

![Onboarding Guidebook deck, midnight-teal theme, info-cards layout](docs/screenshots/slide-preview.png)

*The Onboarding Guidebook deck with the midnight-teal theme and the info-cards layout.*

## Who it is for

- **People who present technical work.** Architects and engineers who want slides that look consistent and can live in version control like code.
- **Developers who want a worked example.** The repo shows a layout registry, design tokens, and swappable content in a typed React app.

Use it when you want slides you can diff, review, and rebuild. It is not a drag-and-drop slide editor. You write slides as JSON and JavaScript files.

## Key terms

- **Deck:** a set of slides on one topic, with a landing page that links to each slide.
- **Layout:** a React component that draws one kind of slide, such as a card grid or a timeline. Each layout has an ID, such as `info-cards`.
- **Layout family:** a group of layouts that share a visual style, such as `onboarding` or `verge-pop`. There are 8 families.
- **Theme:** a set of colors and fonts, such as `midnight-teal`.
- **Style mode:** a second styling choice (`default`, `brutalist`, `editorial`, or `pop`) that changes spacing, borders, and type. Any theme works with any style mode.
- **Design tokens:** named values for color, spacing, type, and timing, kept in `src/tokens/`. Layouts read tokens instead of hard-coded values.
- **Content pack:** the text for a deck, kept in a `content.json` file apart from the slide structure.

## What it does

- **Presents decks in the browser.** Open a deck, pick a slide from the landing page, and use the Back button to return.
- **Changes the look while you present.** A **Design** tab on the right edge of the screen opens a settings panel. Use it to change the deck, theme, and style mode.
- **Swaps content between decks.** For the 6 content decks, the panel's **Content** section can load one deck's text into another deck's layouts. The panel shows how many slides match.
- **Redraws slides in another family.** On layouts that support it, the panel's **Render As** section redraws the slides in another layout family.
- **Exports.** Scripts build one self-contained HTML file, one PNG per slide, and a PDF.
- **Checks itself.** CI runs ESLint, a TypeScript check, Vitest unit tests, a layout-count check, and a documentation fact check.

## Live demo

[Open the deck viewer](https://tafreeman.github.io/architecture-deck-system/demo/) or read the [project overview page](https://tafreeman.github.io/architecture-deck-system/). Click the **Design** tab to switch decks, themes, and style modes.

The demo is rebuilt only after CI passes on `main`. When CI is failing, the demo shows the last build that passed, which can be older than `main`.

## Quick start

You need Node.js and npm. CI uses Node.js 24, so use that version to match it.

```bash
git clone https://github.com/tafreeman/architecture-deck-system.git
cd architecture-deck-system
npm ci
npm run dev
```

`npm ci` installs the exact versions in `package-lock.json`. `npm run dev` starts the Vite dev server. Open the address it prints (by default http://localhost:5173). The app opens on the Onboarding deck.

To open a different deck, add `?deck=<key>` to the address, for example `http://localhost:5173/?deck=studio`. The keys are listed under [Content decks](#content-decks).

## Commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the dev server with live reload. |
| `npm run build` | Builds the app into `dist/`. The build uses relative paths, so a web server can host it from any folder. To open a deck straight from disk, use `npm run export:html` instead. |
| `npm run lint` | Runs ESLint. |
| `npm run typecheck` | Runs the TypeScript compiler without writing files (`tsc --noEmit`). |
| `npm test` | Runs the Vitest unit tests once. |
| `npm run test:coverage` | Runs the tests and fails if coverage drops below the floor set in `vitest.config.ts`. |
| `npm run verify:layouts` | Checks the count of registered layouts against the registration code. |
| `npm run check:docs` | Checks that counts, deck labels, and file paths in the docs match the code. |
| `npm run storybook` | Starts Storybook on port 6006. |
| `npm run build-storybook` | Builds a static Storybook into `storybook-static/`. |

Storybook is a tool that shows each component on its own page. This repo uses it to review layouts by eye. Layouts are checked in Storybook, not in unit tests.

## Export a deck

All export output goes to the `single-file/` folder.

| Command | Output | Needs |
|---------|--------|-------|
| `npm run export:html` | `single-file/architecture-deck-system.html`: the whole app in one file, with fonts embedded | Internet access to download Google Fonts |
| `npm run export:html:offline` | The same file, but it links to the fonts instead of embedding them | No internet during the build |
| `npm run export:images` | One 1920x1080 PNG per slide in `single-file/slide-images/` | Playwright Chromium |
| `npm run export:pdf` | `single-file/<deck title>-Deck.pdf` | Playwright Chromium |
| `npm run export:all` | HTML, then images, then PDF | All of the above |

Playwright is a browser automation tool. The image and PDF scripts use it to open each slide in a hidden Chromium browser and take a screenshot. Install the browser once before your first export:

```bash
npx playwright install chromium
npm run export:all
```

If Chromium is not installed, the image and PDF scripts print a "browser executable doesn't exist" error and then stay open instead of exiting. Press Ctrl+C, install Chromium, and run the command again.

The image and PDF scripts export the Onboarding deck by default. To export another deck, pass its folder name under `src/content/`:

```bash
npm run export:pdf -- studio
```

This works for `current`, `engineering`, `onboarding`, `verge-pop`, and `studio`. It does not work for `genai` yet. That deck's folder is named `genai-advocacy`, and the scripts expect the folder name to match the deck key.

## Content Decks

| Deck Key | Label | Default theme |
|----------|-------|---------------|
| `current` | Current (Advocacy) | midnight-teal |
| `genai` | AI Fluency Guidebook | midnight-teal |
| `engineering` | Engineering | arctic-steel |
| `onboarding` | Onboarding | gamma-dark |
| `verge-pop` | Verge Pop | verge-orange |
| `studio` | Studio Handbook | studio-craft |

Each content deck has these files in its folder under `src/content/`:

- `structure.js` sets the slide order, the layout for each slide, and the colors.
- `content.json` holds the text.
- `deck.js` merges the two so the deck can appear in the deck picker.

The deck picker also shows a seventh deck, `onboarding-op` (Onboarding One-Pagers). It reuses the Onboarding text in denser one-page layouts with the `linear` theme. It is defined only in `src/content/onboarding-op/deck.js`, so it has no content pack of its own and does not offer content swapping.

All sample deck text uses generic, made-up examples. It contains no client or employer material.

## How it works

1. Each deck's `structure.js` and `content.json` are merged into one list of slides.
2. Each slide gets its accent colors from the active theme.
3. If you picked another layout family, the slide text is converted to fit that family.
4. `LayoutRenderer` looks up the slide's layout ID in the layout registry and draws that component.

Layouts register themselves when the app starts. `src/decks.ts` imports `src/layouts/register-all.ts`, which loads each family's `register.ts`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full layer table and every layout ID.

## Integrations

- **GitHub Actions CI** (`.github/workflows/ci.yml`) runs on pushes and pull requests to `main`. One job runs lint, typecheck, tests with coverage, the layout and doc checks, the build, and a single-file HTML export. A second job builds Storybook. A third job runs the full image and PDF export after the first job passes. A production dependency audit (`npm audit`) runs on pushes to `main` and on pull requests that change `package.json` or `package-lock.json`.
- **GitHub Pages** (`.github/workflows/deploy-pages.yml`) publishes the `docs/` overview page and the built viewer under `/demo/`. It runs after CI passes on a push to `main`.
- **Dependabot** opens weekly update pull requests for npm packages and GitHub Actions.
- **SonarQube** settings live in `sonar-project.properties` for local scans. No CI workflow runs SonarQube.

## Limitations and known gaps

- **No visual editor.** You change slides by editing files.
- **Fixed export size.** Images and the PDF are 1920x1080 pixels.
- **The `genai` deck cannot be exported by name.** See [Export a deck](#export-a-deck).
- **The default HTML export needs the internet** to download fonts. Use `npm run export:html:offline` without a network.
- **Layouts have no unit tests.** They are reviewed in Storybook. Coverage covers the content, token, transcription, and registry code only (see `vitest.config.ts`).
- **No static security scan in CI.** CI runs `npm audit` on dependencies but no SAST (static application security testing) tool on the code.
- **CI status.** Check the CI badge above for the current state of `main`. Do not assume it is green.
- **Not a package.** `package.json` is marked private and has no version number. The project is not published to npm.

## Contributing notes

These are easy to trip over when you change the code:

- Import TypeScript files with their `.ts` or `.tsx` extension. That is the convention across the repo.
- Components are `.tsx`. Storybook stories are `.jsx`.
- Layout components receive the slide as a prop named `topic`, not `slide`.
- `stat-cards-manifest` is already a layout ID. `LayoutRenderer` picks it for `stat-cards` slides that have manifest fields. Do not register a new layout with that ID.
- `@storybook/addon-actions` is not installed. Use `console.log` in stories instead.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks a pull request must pass, and [SECURITY.md](SECURITY.md) to report a vulnerability.

## More documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, data flow, every layout family and ID, and the theme and style mode lists.
- [docs/DOCUMENTATION-REVIEW.md](docs/DOCUMENTATION-REVIEW.md): how to add a layout family, theme, or content deck; key interfaces; known issues and technical debt.
- [docs/DECK-SHAPE-SPEC.md](docs/DECK-SHAPE-SPEC.md): the shape that `structure.js` and `content.json` must follow.
- `presentation-design-guide.html` and `presentation-design-references.html` in the repo root: slide design reference notes. Open them in a browser.

## Built with AI assistance

This project was built with AI coding assistants under human review. With no second human reviewer, the automated checks in CI are the main gate on correctness.

## License

MIT. See [LICENSE](LICENSE).
