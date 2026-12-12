# AGENTS.md

## Overview

- Network diagnostics and developer utility suite running on Prisma Compute (Bun runtime), with a Vite/Tailwind frontend in `src/client/`, server handlers in `src/server/` (`src/server.ts`), and shared utilities in `src/shared/`.
- Server-side probes and calculators are exposed as JSON/streaming `/api/*` endpoints; client-side utilities run directly in the browser.

## Commands

- `npm ci` — install dependencies
- `npm run dev` — build and start local Prisma emulator
- `lefthook run pre-commit` — run configured pre-commit checks (`lefthook.yml`)

## Constraints

- Composer declarations live in `module.ts`, `service.ts`, and `prisma.config.ts`.
- Bind `0.0.0.0` on `service.port()`; never read `process.env` in service runtime code.
- Always run `npm run build` before `prisma dev` or `prisma deploy`.
- All server-side network probes must validate targets and block private, loopback, link-local, and reserved IPs to prevent SSRF.
- All code changes must go through a pull request with passing CI checks; merge only after CI passes.
- Update affected docs and CI workflows in the same change when needed.

## Testing

Follow the [JAE Labs testing guidelines](https://github.com/jae-labs/.github/blob/main/AGENTS.md#testing).

- Run `npm run check` for lint, type checking, Vitest, and build. Run `npm run test:browser` for the required Chromium user-flow tests.

## Engineering Principles & Org Standards

Follow the shared JAE Labs [engineering principles](https://github.com/jae-labs/.github/blob/main/AGENTS.md#engineering-principles), [CI and security](https://github.com/jae-labs/.github/blob/main/AGENTS.md#ci-and-security), [dependencies and releases](https://github.com/jae-labs/.github/blob/main/AGENTS.md#dependencies-and-releases), and [pull request rules](https://github.com/jae-labs/.github/blob/main/AGENTS.md#pull-requests).
