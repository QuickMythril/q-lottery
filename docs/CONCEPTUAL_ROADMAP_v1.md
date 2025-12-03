# Q-Lottery v1.0 — Conceptual Roadmap

**Date:** 2025-08-17  
**Goal:** Deliver a lean, reliable v1.0 focused on three user jobs: **Create**, **Discover**, and **Enter** lotteries — with clear defaults, strong guardrails, and minimal friction.

---

## Must-Have Scope

1. **Create:** Users set parameters to create and deploy a Lottery AT (CIYAM AT v2).
2. **Discover:** Users browse **Active** lotteries and **History** (ended) with key facts.
3. **Enter:** Users submit a valid entry to active lotteries (send exactly X QORT).
4. **Quality:** Basic tests, helpful errors, simple post-deploy success screen.

**Out of scope (post-1.0):** presets library, deep analytics, “My Entries”, full real-time updates, extensive i18n.

---

## Core Conventions

- **Type:** `lottery` (lowercase) for discoverability; tags `lottery,<min>`.
- **Bridge:** Use only the injected Hub `qortalRequest` (no `window.top/parent`).
- **Create endpoint:** `/at/create` must accept **text/plain** or **JSON**.
- **Bytes source:** Bundled bytes in `src/lib/lottery/code.ts` (no env override).
- **Default funding:** `0.20 QORT`, `assetId = 0 (QORT)`.
- **Copy:** “Send exactly X QORT. Multiple payments don’t increase odds.”

---

## Milestones

**M0 — Harden Create/Deploy**  
Env-first code bytes; enforce type; dynamic name/tags/description; post-deploy success view; unit tests green.

**M1 — Discover**  
List Active & History; details panel; empty states; refresh; simple sorting.

**M2 — Enter**  
Confirm exact amount; Hub payment flow; window checks; success acknowledgement.

**M3 — Polish & Release**  
A11y basics; error clarity; docs; pagination for History; semantic version bump to 1.0.0.

---

## Tests & Acceptance Gates

- Unit: data encoding, create parsing, bridge wrapper.
- Integration (mocked): Create→Deploy, Discover adapter, Enter flow.
- Manual smoke in Hub Dev.
- All tests green; P1 bugs closed; docs updated.

---

## Risks & Mitigations

- Endpoint variability → dual parser + clear messages.
- AT state inference → prefer explicit state; conservative fallbacks.
- Mis-send risk → prominent “exact amount” copy + confirm step.
- Missing bytes → not expected (bundled bytes shipped); if replaced in future, surface clear warning before Build/Deploy.

**End.**
