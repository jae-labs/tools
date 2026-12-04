# AGENTS.md

## Overview

- Network diagnostics and developer utility suite running on Prisma Compute (Bun runtime), with a Vite/Tailwind frontend in `src/client/`, server handlers in `src/server/` (`src/server.ts`), and shared utilities in `src/shared/`.
- Server-side probes and calculators are exposed as JSON/streaming `/api/*` endpoints; client-side utilities run directly in the browser.

## Commands

- `npm ci` — install dependencies
- `npm run check` — lint (`oxlint`), typecheck (`tsc`), test (`vitest run`), and build
- `npm run dev` — build and start local Prisma emulator
- `lefthook run pre-commit` — run configured pre-commit checks (`lefthook.yml`)

## Constraints

- Composer declarations live in `module.ts`, `service.ts`, and `prisma.config.ts`.
- Bind `0.0.0.0` on `service.port()`; never read `process.env` in service runtime code.
- Always run `npm run build` before `prisma dev` or `prisma deploy`.
- All server-side network probes must validate targets and block private, loopback, link-local, and reserved IPs to prevent SSRF.
- All code changes must go through a pull request with passing CI checks; merge only after CI passes.
- Every time code changes, scan and update affected docs, tests, and CI workflows in the same change.
