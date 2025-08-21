# Q-Lottery v1.0 — Technical Roadmap (Implementation-Oriented)

**Date:** 2025-08-17  
**Audience:** Developers and contributors  
**Purpose:** Translate the high-level v1.0 roadmap into a practical, implementation-oriented plan that describes _how_ we will build and verify Q‑Lottery — without locking us to specific files or vendor libraries.

---

## 1) Scope & Non‑Goals (v1.0)

### In-Scope (must ship)

- **Create**: Users configure and create Lottery ATs; app builds the AT data segment and calls `/at/create`, then deploys via the Hub bridge.
- **Discover**: Users can browse **Active** lotteries in progress and **History** for ended lotteries, with essential metadata and simple outcomes.
- **Enter**: Users can submit a valid entry to an active lottery (QORT payment of the exact amount to the AT address).
- **Reliability & UX**: Clear errors, minimal post‑deploy confirmation screen, basic accessibility, unit/integration tests.

### Out of Scope (post‑1.0 candidates)

- Preset templates library, “My Entries” dashboard, deep analytics, full historical entrant lists, full real‑time subscriptions, extensive i18n.

---

## 2) Guardrails & Core Decisions (contract)

- **AT Type:** Enforce `LOTTERY` (uppercase) end‑to‑end for discoverability and consistency.
- **Code Bytes Source:** Env‑first via `VITE_LOTTERY_CODE_BYTES_BASE64`; fallback to a bundled constant with **SHA‑256** comment for auditability.
- **Hub Bridge:** Interact **only** through the injected `qortalRequest` global (Qortal Hub). No `window.parent` / `window.top` usage.
- **Create Endpoint:** `/at/create` must accept **text/plain** or **JSON** responses; client parses both robustly.
- **Defaults:** `assetId = 0 (QORT)`, `amount = 0.20 QORT`, name and tags aligned to on‑chain conventions, description contains **“Send exactly X QORT…”**.
- **Validation:** Sleep/entry window minutes and minimum QORT amounts are range‑checked; invalid inputs produce friendly, actionable messages.
- **Security:** The app never touches private keys; all sensitive actions go through Hub user approvals.

---

## 3) Architecture (conceptual)

### 3.1 Client Application

- **UI Layer**: Single‑page application with a routed surface for **Create**, **Discover**, and **Details/Enter**.
- **State Layer**: Lightweight reactive store for form state, lists, selection, in‑flight requests, and errors. Keep it framework‑agnostic (any minimal state container is fine).

### 3.2 Service/Adapter Layer (boundary to external systems)

1. **AT Create Service**
   - **Input**: Validated form data → CIYAM AT v2 data bytes (big‑endian u64).
   - **Call**: `POST` to `/at/create` (URL from env). `Content-Type: application/octet-stream` or JSON payload if required by the provider.
   - **Parse**: Support **text/plain** body (raw `creationBytes`) and `{ "creationBytes": "..." }` JSON shape.
   - **Output**: `creationBytes` string for the deploy call.

2. **Deployment Service (Hub Bridge)**
   - **Input**: `creationBytes` + metadata (type/name/tags/amount/assetId).
   - **Call**: Global `qortalRequest` with a `DEPLOY_AT` action payload. The call must be shaped to trigger the Hub’s native “Deploy AT?” confirmation modal.
   - **Output**: Deployment result object (should include an AT address or reference). Provide typed decoding + minimal normalization.

3. **Chain Data Service (Discover)**
   - **Purpose**: Provide **Active** and **History** lottery listings and details via an **adapter** abstraction to allow multiple backends:
     - **Direct node** queries (Qortal node API for ATs filtered by `type`).
     - **Indexer/helper** endpoint (optional) that pre‑indexes AT metadata for faster queries.
     - **QDN data** snapshot (optional) published by the app or community.
   - **Contract**: Uniform methods like `listActiveLotteries()`, `listHistoricalLotteries({limit, cursor})`, `getLotteryDetails(atAddress)` returning normalized domain models.
   - **Status derivation**: Compute “active vs ended” from on‑chain AT state (e.g., state flag, sleep/end timestamps, last op) or height‑based heuristics. Prefer exact state when available; fall back to defensive heuristics.

4. **Entry Service**
   - **Input**: Lottery details (AT address, required entry amount) + user action.
   - **Call**: `qortalRequest` to initiate a **QORT** payment with the **exact** amount to the AT address. Include memo/comment only if the protocol supports/needs it (default: none).
   - **Pre‑checks**: Entry window still open; amount matches minimum; warn that multiple sends do **not** increase odds.
   - **Output**: Payment initiation result (Hub modal confirmation flow).

5. **Telemetry/Diagnostics (optional for v1.0)**
   - Feature‑scoped debug logger toggled by env. No user PII; all logs can be disabled in production.

### 3.3 Domain Models (normalized)

- **LotteryListItem**: `{ atAddress, name, type, minQort, windowMinutes, startedAt, endsAt, status, tags }`
- **LotteryDetails**: `LotteryListItem` + `{ description, creationBytesHash?, bestDistance?, seedPot?, rulesSummary }` (fields optional if not derivable)
- **EnterAction**: `{ atAddress, amountQort, canEnter, reasonIfBlocked }`
- **ErrorModel**: `{ code, message, hint?, cause? }` for consistent UX copy.

---

## 4) Feature Tracks & “How”

### 4.1 M0 — Harden Create/Deploy

- **Env‑first code bytes load**: On app init, read env for code bytes; if absent, use bundled constant. Provide a visible **missing‑bytes** warning banner that disables Deploy.
- **Type enforcement**: Always set `type = "LOTTERY"` in the deploy payload and surface it in UI readouts.
- **Defaults & dynamic copy**:
  - **Name**: “Qortal Lottery – <duration>” generated from the entry window minutes.
  - **Tags**: `["lottery", "<minEntryQort>"]` for searchability.
  - **Description**: Inject “Send exactly **X QORT**” and “Multiple payments don’t increase odds.”
- **Post‑deploy**:
  - Parse deploy result, extract **AT address**. Show a dedicated success view with copy/share and a link pattern to open in the user’s preferred explorer (string only; no dependence on a specific site).
- **Error handling**: Normalize create/deploy failures into `ErrorModel` with friendly hints (e.g., “Create endpoint returned unexpected format; ensure your node returns text/plain or JSON”).

### 4.2 M1 — Discover (Active & History)

- **Adapter design**:
  - Define an interface with methods for listing active and historical lotteries and fetching details.
  - Provide a **primary adapter** for direct node queries. Keep a **shim** that can later point to an indexer/QDN without UI changes.
- **Query shape** (conceptual):
  - **Filter** by `type == "LOTTERY"` on the node’s AT listing endpoint.
  - **Select** minimal fields needed for the list; enrich on demand in details.
  - **Pagination** via cursor (height+address tuple) or offset if the endpoint supports it.
- **Status computation**:
  - Prefer reading AT state fields that indicate active/ended if exposed by the node API.
  - If absent, infer by comparing current chain height/time vs AT parameters; add a fallback to scan for a terminal operation marker in AT state/history if cheaply available.
- **Sorting**:
  - **Active**: sort by proximity to end (soonest ending first), then recency.
  - **History**: sort by end height/time descending.
- **UX behaviors**:
  - **Tabs** for Active/History; empty states with clear text and a refresh control.
  - **Details drawer/panel** with parameters and “How to enter” guidance.
  - Background **refresh** on interval with manual refresh button; avoid aggressive polling.

### 4.3 M2 — Enter (Submission)

- **Pre‑entry checks**:
  - Confirm the lottery is still active and within the entry window.
  - Validate that the entry amount equals the configured minimum (or computed rule).
- **Payment request**:
  - Use `qortalRequest` to initiate a **QORT** transfer to the **AT address** with the exact required amount.
  - Show a confirmation step summarizing the rules and the amount.
- **Post‑send UX**:
  - Render “Entry initiated” state with tips to verify on chain.
  - Optionally poll for the transaction confirmation (if a simple status endpoint is available); otherwise show non‑blocking guidance.
- **Edge cases**:
  - Attempted multiple sends: warn that odds do not improve.
  - Late entry (window closed while user is confirming): detect and block with a clear message.

### 4.4 M3 — Polish & Release

- **Accessibility**: Label every input, ensure tab order, announce errors near fields, avoid color‑only states.
- **Performance**: Use simple pagination or windowed list rendering for History; avoid loading the entire archive.
- **Errors**: Unify messages via `ErrorModel`; map low‑level causes to user‑friendly hints.
- **Docs**: Minimal user guide, bytes provenance with SHA‑256, testing instructions, `.env` guide.
- **Release toggles**: Feature flags for experimental adapters; verbose logging off by default.

---

## 5) Data Flow (Create → Deploy)

1. **Input validation** → numeric bounds → formatted fields.
2. **Data bytes build**:
   - Encode CIYAM AT v2 data segment: big‑endian u64 slots for sleep minutes, min amount in atoms, sentinel values (bestDistance `FFFF…`), segment length, etc.
   - Generate deterministic byte layout; unit‑test boundary values.
3. **Create call**:
   - Send payload to `/at/create`.
   - Accept **text/plain** or **JSON**; extract `creationBytes` string.
4. **Deploy call**:
   - Build `DEPLOY_AT` payload for `qortalRequest` with metadata + `creationBytes`.
   - On success, parse result → **AT address** → show success view.

---

## 6) Data Flow (Discover)

1. **List fetch** via Chain Data Service (adapter interface).
2. **Normalize** into `LotteryListItem` models.
3. **Status derive** (active/ended); compute window progress if needed.
4. **Render** list with paging; on selection, lazy‑fetch details (`LotteryDetails`).

**Backends supported by design:**

- A) Direct Qortal node API (preferred for v1.0).
- B) Optional helper/indexer with equivalent contract.
- C) Optional QDN snapshot feed (cold path; good for History).

---

## 7) Data Flow (Enter)

1. **Load details** to compute canonical entry amount and window bounds.
2. **Pre‑check** eligibility; construct `EnterAction` with `canEnter` calc.
3. **Invoke Hub** with a QORT payment request to the AT address for the exact amount.
4. **Acknowledge** and guide the user; optional passive verification.

---

## 8) Testing Strategy (tool‑agnostic)

### Unit

- **Data bytes**: field ranges (min/max/out‑of‑range), big‑endian correctness, constants (sentinels, segment length).
- **Create parser**: text/plain vs JSON; malformed payloads; network errors.
- **Bridge wrapper**: shapes of `DEPLOY_AT` and payment actions; error propagation.
- **Adapters**: list/normalize/status‑derive with deterministic fixtures.

### Integration (mock boundaries)

- **Create → Deploy** happy path with mocked `/at/create` and `qortalRequest`.
- **Discover**: adapter returns fixtures; UI shows Active/History with sorting and empty states.
- **Enter**: flow to Hub invocation; guards on closed window or wrong amount.

### Contract/Golden

- Save anonymized samples of real `/at/create` responses and AT metadata; assert parsers stay backward compatible.

### Manual Smoke

- One end‑to‑end: Create → Deploy → Discover → Enter in Hub Dev with safe defaults.

**Quality Gates**

- All tests green; no flaky tests.
- Negative tests exist for each critical guard (ranges, parser fallbacks, blocked enter).

---

## 9) Error Handling & UX Copy

- **Create errors**: “Couldn’t build creation bytes. Your node may return text/plain or JSON — both are supported. Check endpoint and try again.”
- **Deploy errors**: “Hub declined or invalid payload. Verify `type: LOTTERY` and funding amount.”
- **Listing errors**: “Unable to fetch lotteries. Try refresh or check node connection.”
- **Enter errors**: “Entry window closed” / “Amount must be exactly X QORT” with inline help.

All errors map to `ErrorModel` and present actionable next steps.

---

## 10) Security & Privacy

- No key handling; all signing via Hub.
- Defensive parsing; reject unexpected shapes.
- No PII; optional diagnostics are local and disabled by default in production.

---

## 11) Performance & Accessibility

- Paginate or window large History lists.
- Avoid heavy recomputation; memoize normalization per page.
- Ensure keyboard operability and visible focus; don’t rely on color alone.

---

## 12) Release & Ops

- **Config**: `.env.local` supports:
  - `VITE_AT_CREATE_URL` (defaults to `/at/create`)
  - `VITE_LOTTERY_CODE_BYTES_BASE64` (optional override)
- **Provenance**: Keep a SHA‑256 comment near fallback code bytes; record source of compiled bytes in docs.
- **Versioning**: Semantic version bump to `1.0.0` on release.
- **Smoke checklist** before tagging:
  - Create returns `creationBytes` under both response types.
  - Deploy shows Hub modal and succeeds at **0.20 QORT**.
  - Discover lists Active & History.
  - Enter triggers payment with exact amount.

---

## 13) Risks & Mitigations

- **Endpoint variability** → Dual parser + clear errors; adapters to isolate differences.
- **AT state inference errors** → Prefer explicit state; fall back to height‑based, with conservative blocking on ambiguity.
- **User mis‑send** → Strong copy and confirm step; exact amount enforced client‑side.
- **Missing code bytes** → Banner & disabled Deploy until configured.

---

## 14) Milestone Checklists

### M0 — Harden

- [ ] Env‑first code bytes; visible warning if missing.
- [ ] Enforce `type: "LOTTERY"`; dynamic name/tags/description.
- [ ] Post‑deploy success with AT address + copy/share.
- [ ] Unit tests: data bytes, create parse, bridge deploy.

### M1 — Discover

- [ ] Chain Data Service adapter interface defined.
- [ ] Primary adapter (direct node) implemented.
- [ ] Active/History tabs with sorting + empty states.
- [ ] Details panel with “How to enter”.

### M2 — Enter

- [ ] Pre‑checks for window and amount.
- [ ] Hub payment invocation with exact amount.
- [ ] Success acknowledgement; optional passive verify.

### M3 — Polish & Release

- [ ] A11y basics; unified error messages.
- [ ] Pagination/windowing for History lists.
- [ ] Docs updated; feature flags off; logs quiet.
- [ ] Version bump and tag after smoke pass.

---

**End of document.**
