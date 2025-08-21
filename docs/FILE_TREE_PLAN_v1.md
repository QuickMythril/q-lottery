# Q-Lottery — File Tree Plan for v1.0

**Generated:** 2025-08-18

This document inventories the current repository, then outlines all **new** files to add and **existing** files to modify, followed by an **expected final file tree** that we can use as a build checklist.

---

## A) Current Project Snapshot (from archive)

```

```

---

## B) Planned Changes (NEW vs MODIFY)

- **MODIFY** `src/features/lottery/DeployLottery.tsx` — Use env‑first code bytes loader; enforce type="LOTTERY"; dynamic name/tags/description; post‑deploy success view.
- **MODIFY** `src/lib/lottery/codeSource.ts` — Ensure env override is primary and surfaced to UI banner when missing.
- **MODIFY** `src/lib/lottery/code.ts` — Keep fallback bytes with SHA‑256 provenance comment; guard for placeholder detection.
- **MODIFY** `src/lib/lottery/api.ts` — Harden dual parsing and error messages; keep text/plain or JSON compatibility.
- **MODIFY** `src/lib/qortal/index.ts` — Confirm strict `qortalRequest` usage and typed result normalization.
- **MODIFY** `src/lib/lottery/dataBytes.ts` — Verify ranges and constants; expose helper to derive default name/tags/description.
- **MODIFY** `src/types/qortal.d.ts` — Ensure global typing for `qortalRequest` covers Deploy + Payment actions.
- **NEW** `docs/.env.example` — Document VITE_AT_CREATE_URL and VITE_LOTTERY_CODE_BYTES_BASE64 usage.
- **NEW** `docs/CLEANUP.md` — Track tech‑debt decisions and deferred items post v1.0.
- **NEW** `vitest.config.ts` — Configure Vitest environment and path aliases.
- **MODIFY** `package.json` — Add test scripts and devDependencies for Vitest + Typescript types.
- **NEW** `src/services/chain/lotteryAdapter.ts` — Adapter interface + primary implementation for listing active/history and details.
- **NEW** `src/services/chain/index.ts` — Exporter for chain services (adapter contract).
- **NEW** `src/features/discover/ActiveList.tsx` — UI list for active lotteries with sorting and refresh.
- **NEW** `src/features/discover/HistoryList.tsx` — UI list for historical lotteries with paging.
- **NEW** `src/features/discover/DetailsPanel.tsx` — Drawer/panel to show selected lottery details and entry instructions.
- **NEW** `src/features/discover/index.tsx` — Discover view shell (tabs: Active | History).
- **NEW** `src/models/lottery.ts` — Domain models (LotteryListItem, LotteryDetails, EnterAction, ErrorModel).
- **NEW** `src/utils/format.ts` — Formatting helpers: QORT amounts, durations, addresses.
- **NEW** `src/utils/time.ts` — Time/window calculations; derive active vs ended; progress.
- **NEW** `src/services/payments/qortPayment.ts` — Thin wrapper to initiate Hub QORT payments with exact amount.
- **NEW** `src/features/enter/EnterButton.tsx` — Reusable button that checks eligibility and invokes payment.
- **NEW** `src/__tests__/integration/create_deploy.spec.ts` — Mocked end‑to‑end Create → Deploy.
- **NEW** `src/__tests__/integration/discover.spec.ts` — Adapter list/normalize/status derive; Active/History rendering.
- **NEW** `src/__tests__/integration/enter.spec.ts` — Enter flow: guards + Hub call.
- **MODIFY** `src/lib/lottery/__tests__/dataBytes.test.ts` — Keep boundary/negative tests aligned to constants.
- **MODIFY** `src/lib/lottery/__tests__/createApi.test.ts` — Cover parser fallbacks and errors.
- **MODIFY** `src/lib/lottery/__tests__/deploy.test.ts` — Ensure strict `DEPLOY_AT` shape and result normalization.
- **NEW** `src/components/Banner.tsx` — Site‑wide info/warning banner (e.g., missing code bytes).
- **NEW** `src/components/CopyField.tsx` — Address and bytes copy utility UI.
- **NEW** `src/routes.tsx` — App routing for Create, Discover, Details.
- **MODIFY** `README.md` — Quickstart, Hub Dev usage, smoke test steps.
- **MODIFY** `docs/TECHNICAL_ROADMAP_v1.md` — Keep in sync as we implement.
- **NEW** `docs/CONCEPTUAL_ROADMAP_v1.md` — Conceptual roadmap (this exists now).

> Notes
>
> - _NEW_ files are greenfield additions to support Discover and Enter features, testing, and docs.
> - _MODIFY_ files keep their public contracts but are hardened for env-first bytes, strict type casing, better UX, and tests.

---

## C) Expected Final File Tree (Checklist)

```
docs/
  .env.example
  CLEANUP.md
  CONCEPTUAL_ROADMAP_v1.md
  TECHNICAL_ROADMAP_v1.md
src/
  __tests__/
    integration/
      create_deploy.spec.ts
      discover.spec.ts
      enter.spec.ts
  components/
    Banner.tsx
    CopyField.tsx
  features/
    discover/
      ActiveList.tsx
      DetailsPanel.tsx
      HistoryList.tsx
      index.tsx
    enter/
      EnterButton.tsx
    lottery/
      DeployLottery.tsx
  lib/
    lottery/
      __tests__/
        createApi.test.ts
        dataBytes.test.ts
        deploy.test.ts
      api.ts
      code.ts
      codeSource.ts
      dataBytes.ts
    qortal/
      index.ts
  models/
    lottery.ts
  services/
    chain/
      index.ts
      lotteryAdapter.ts
    payments/
      qortPayment.ts
  types/
    qortal.d.ts
  utils/
    format.ts
    time.ts
  routes.tsx
README.md
package.json
vitest.config.ts
```

**Checklist usage:** Mark each path as implemented/updated. For NEW files, ensure a simple smoke test or unit test accompanies the first commit. For MODIFY files, keep changes small and update tests in the same commit.

---

## D) Acceptance Reminders

- `type: "LOTTERY"` enforced in deploy and any discover filters.
- Env-first code bytes, with visible banner if absent; fallback includes SHA-256 provenance.
- `/at/create` parser supports text/plain and JSON.
- Discover lists: Active & History; details panel; empty states.
- Enter flow: exact-amount Hub payment; pre-checks for window and amount.
- Tests: unit + integration green.
- Docs: README, conceptual & technical roadmaps, `.env.example`, cleanup notes.

**End.**
