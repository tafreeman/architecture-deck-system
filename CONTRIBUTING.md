# Contributing to Architecture Deck System

Architecture Deck System is a TypeScript presentation-tooling library; contributions should follow the existing code style, keep CI green, and add or update tests alongside any change.

---

## Development Provenance & Verification

This repository is built solo with AI-assisted tooling. Because there is no second human reviewer, correctness is gated by **automated evidence**, not peer sign-off:

- **CI checks:** ESLint, `tsc` type-check, Vitest with coverage, the layout-registry and documentation fact checks, the Vite build, and the Storybook build run for pushes to `main` and pull requests. A production dependency audit runs on pushes to `main` and on pull requests that change dependency files. Pull requests also run the HTML/image/PDF export job after the main correctness job passes.
- **Behavioral verification:** Vitest unit tests plus the layout-registry count check assert the registry and rendering contracts.
- **Provenance:** AI-assisted changes are verified against these gates before merge; the CI and evaluation output is the verification artifact of record.

Contributions are welcome via PR; CI must pass and changes should add or update tests.

For documentation changes, run `npm run check:docs`. It checks cited source paths, registered layout/theme/style-mode/content-pack counts, and deck labels against the current code.
