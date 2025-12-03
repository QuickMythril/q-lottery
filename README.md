# Q-Lottery

React + TypeScript + Vite app for creating, discovering, and entering Qortal Lottery ATs.

## Overview
- Create & deploy a Lottery AT with a configurable entry window and minimum entry amount.
- Discover active and historical lotteries.
- Enter active lotteries via Qortal Hub (exact-amount SEND_QORT).

## Requirements
- Node.js 18+ (develop/build).
- Qortal Hub (Dev Mode) for deploy/enter actions; browsing works with a reachable node API.

## Running
```bash
npm install
npm run dev
```
- Open inside Qortal Hub so `qortalRequest` is available. In a regular browser, create/deploy/enter will fail due to missing Hub API.
- Production build: `npm run build` (outputs to `dist/`).

## Configuration
- **Code bytes:** bundled only (`src/lib/lottery/code.ts`). Env override is not used; no missing-bytes banner is shown.
- **Deploy type & tags:** canonical `type` is `lottery` (lowercase); default tags are `lottery,<min>`.
- **Validation bounds:** entry window 10–43,200 minutes; minimum entry 0.01–1000 QORT. The UI enforces these bounds with inline errors.
- **Post-deploy feedback:** current UX shows a toast and clears the “ready” flag; a richer success view is planned.

## Known gaps (current behavior)
- History is paginated with bounded enrichment; additional batching remains optional.
- Post-deploy success view is basic (success alert + copy details); a richer modal is optional.
- No node URL override; app follows the Hub’s configured node (mock `qortalRequest` for local e2e).
- React 19 + MUI 7 are in use; monitor for upstream regressions.

## Scripts
- `npm run dev` — start Vite dev server.
- `npm run build` — type-check then build.
- `npm run test` — Vitest test suite.
- `npm run typecheck` — TypeScript type check.
- `npm run lint` / `npm run format` — lint/format.
