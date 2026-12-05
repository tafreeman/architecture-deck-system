# Contributing to Architecture Deck System

Architecture Deck System is a React and TypeScript app for building slide decks as code. Pull requests are welcome. Follow the existing code style, add or update tests with each change, and make sure CI passes.

## Set up

```bash
npm ci
npm run dev
```

Use Node.js 24 to match CI. See the [README](README.md#commands) for every command.

## Before you open a pull request

Run the same checks that CI runs:

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run verify:layouts
npm run check:docs
npm run build
```

If you change documentation, `npm run check:docs` is the important one. It checks that file paths cited in the docs exist, that the counts of layouts, themes, style modes, and content packs match the code, and that deck labels match `src/content/content-registry.ts`.

If you change a layout, also look at it in Storybook (`npm run storybook`). Layouts are reviewed there, not in unit tests.

## What CI checks

CI is defined in `.github/workflows/ci.yml`. It runs on pushes to `main` and on pull requests to `main`.

- **Main job:** ESLint, the TypeScript check, Vitest with a coverage floor, the layout-count check, the documentation fact check, the Vite build, and a single-file HTML export.
- **Dependency audit:** `npm audit` on production dependencies, inside the main job. It runs on every push to `main`, and on pull requests only when they change `package.json` or `package-lock.json`.
- **Storybook job:** builds Storybook. It runs alongside the main job.
- **Export job:** builds the HTML, PNG, and PDF exports with Playwright. It runs only after the main job passes.

## How changes are verified

This repository is built by one person with AI coding assistants. There is no second human reviewer, so automated checks are the main gate on correctness:

- Vitest unit tests and the layout-count check pin the registry and rendering contracts.
- The documentation fact check keeps the docs in line with the code.
- AI-assisted changes must pass these checks before merge. The CI output is the record that a change was verified.
