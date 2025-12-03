# Q‑Lottery — Road to Release (Continuation)

**File:** `docs/ROAD_TO_RELEASE_v1.1.md`  
**Date:** 2025-08-20  
**Context:** Follow‑up to `ROAD_TO_RELEASE_v1.md`. Captures what we shipped in the first polish pass, the major **slow‑loading** fix, and the remaining work to reach a crisp v1.

---

## 0) TL;DR (state of the union)

- ✅ **Performance:** Removed blocking hydration of Active list; reduced per‑AT calls by moving `minQort/endsAt/name/desc/tags` into the enricher and dropping redundant fetches.
- ✅ **UX polish (partial):** MUI surfaces on Discover, global Toaster, tidy time/amount formatters, inline “missing details” hint, improved “Enter” affordances (still room to refine tooltip behavior & reuse).
- ⚠️ **Still to do:** Decouple History load from Active; unify Deploy page under MUI; standardize “Enter” tooltip for mobile; delete dead code / imports; optional fetch de‑dup; basic tests for new utilities; a pass on copy & casing consistency.
- ⚠️ **Note:** History hydration still uses unthrottled `/at/{addr}` calls; pagination/throttling remain pending.

---

## 1) What we changed (since initial review)

### 1.1 Active list _first paint_ (main perf win)

**Before:** `listActiveLotteries()` fetched `/at/byfunction` **then** fanned out `Promise.all(/at/{addr})` before returning results — UI blocked until every AT detail completed.  
**After:** Adapter returns summaries **immediately**; we enrich under a 4‑wide semaphore. First cards show as soon as `/at/byfunction` completes.

### 1.2 Per‑AT requests _(cut redundant calls)_

- Enricher now decodes `dataBytes` to compute **`minQort`** and **`endsAt`** (from `sleepMinutes + creation/start`).
- Enricher extracts **`name/description/tags`** from the first **`DEPLOY_AT`** on the AT address.
- Discover views simply merge `derived` fields — **no extra `/at/{addr}/data`** and no extra `?address={addr}` “meta‑only” search.

### 1.3 Presenters & formatters

- Uses `formatAbsolute/Relative/tzHint` and `formatQortList/Full` across cards.

### 1.4 Error/State surfacing

- Global `Snackbar` Toaster for systemic failures; inline info (“some details missing”) per card for partial enrich gaps.

### 1.5 Concurrency + TTL caching

- Concurrency capped at 4 for enrichers; TTL caches for names and deploy metadata to avoid repeat hits.

---

## 2) Slow loading — root cause & solution

### 2.1 Root cause (measured in code)

- **Blocking hydration:** Active list waited for **N×** `/at/{addr}` before first render.
- **Redundant per‑AT calls:** After render, each card also fetched `/at/{addr}/data` and ran a second `?address={addr}` search solely to parse `name/desc/tags` — both were avoidable.

### 2.2 Fix (implemented)

- **Return summaries immediately** from `/at/byfunction`.
- **Enrich under cap (4)** and **return** `minQort`, `endsAt`, and `name/desc/tags` from the enricher.
- **Drop** the extra `/at/{addr}/data` and “meta‑only” address searches in the lists.

### 2.3 Impact (expected)

- **Time to first card:** now ~time of `/at/byfunction` (no pre‑render fan‑out).
- **Per‑AT call count:** drops from ~6–7 to ~2–3 (+ name lookup) in Active view.
- **Node load:** smoothed via concurrency & TTL cache; fewer duplicate calls.

---

## 3) What remains (prioritized)

1. ~~Decouple History load~~ — Done
   - History now renders unconditionally in `Discover`, loads independently of Active.
2. ~~Deploy page → MUI~~ — Done
   - Converted `DeployLottery` to MUI components; consistent spacing/focus.
3. ~~Enter button tooltip (mobile‑friendly)~~ — Done
   - Disabled `Enter` wrapped with MUI `Tooltip` + `span` shim.
4. **Dead code & imports cleanup** _(P2)_
   - Removed unused non‑MUI skeleton and `CopyField`.
   - Removed unused `deployCacheRef` in `ActiveList`.
5. ~~Fetcher request de‑dup~~ _(P2)_ — Done
   - In‑flight identical GETs collapse via `getBoundFetch(..., { dedup: true })`.
6. **Tests (new utilities)** _(P2)_
   - Add light unit tests for `semaphore`, `ttlCache`, `format/time`, `format/amount`, and a shallow render test for decoupled loads.
7. **Copy/casing consistency pass** _(P3)_
   - Deploy tags fixed to `lottery,<min>`; keep default name en‑dash and sentence‑case description.

---

## 4) Implementation plan (next patch set)

### 4.1 Decouple History load

**Files:**

- `src/features/discover/index.tsx` (ensure History starts on mount / when section is visible, not after Active)
- `src/features/discover/HistoryList.tsx` (own loading/error state + skeletons)

**Changes:**

- Render `HistoryList` unconditionally (or on panel open), fire its data hook immediately.
- Show `LotteryCardSkeleton` rows while loading; display its own retry/error UI.

**Acceptance:** Opening Discover shows Active **and** History skeletons without waiting on the other; errors do not block the other section.

### 4.2 Deploy page → MUI

**Files:**

- `src/features/lottery/DeployLottery.tsx`
- `src/styles/theme/*` (ensure consistent theme scales)

**Changes:**

- Convert inputs/buttons/alerts to MUI; use `Grid/Stack` for layout; inline helper text for validation; success banner consistent with Toaster.

**Acceptance:** No Tailwind classes or raw buttons on Deploy page; keyboard/focus rings match Discover.

### 4.3 Enter tooltip (mobile)

**Files:**

- `src/features/discover/ActiveList.tsx` (or extract to `EnterButton.tsx`)

**Changes:**

- Wrap disabled `Button` in `<Tooltip><span><Button disabled .../></span></Tooltip>`.
- Tooltip strings: “Window closed”, “Already entered”, “Minimum unknown”, “Authentication required”, etc.

**Acceptance:** Tooltip is visible on hover and accessible on tap/long‑press; reason is clear without console logs.

### 4.4 Dead code & imports

**Files:**

- `src/components/LotteryCardSkeleton.tsx` (adopt or delete)
- Sweep for unused imports (CI lint rule)

**Acceptance:** No unused imports/warnings; skeletons come from a single source of truth.

### 4.5 Fetch de‑dup (optional)

**Files:**

- `src/services/http/fetcher.ts`

**Changes:**

- Add a `dedupKey?: string` argument; keep a Map<key, Promise> of in‑flight requests; resolve all waiters; evict on settle.
- Use for address‑search and `/at/{addr}` lookups that can collide between Active/History.

**Acceptance:** Under throttled network, overlapping identical requests collapse to one.

### 4.6 Tests

**Files:**

- `src/lib/format/__tests__/time.test.ts`
- `src/lib/format/__tests__/amount.test.ts`
- `src/services/async/__tests__/semaphore.test.ts`
- `src/services/cache/__tests__/ttlCache.test.ts`
- `src/features/discover/__tests__/discover-loads.test.tsx` (decoupled loads sanity using RTL)

**Acceptance:** Green test run; CI catches regressions on formatters and concurrency helpers.

---

## 5) Current call flow (for reference)

### 5.1 Initial lists

- **Active:** `/at/byfunction/<codehash>` → immediate render (summaries) → enrich per AT (cap 4) → UI merges `derived`.
- **History:** `listHistoricalLotteries({ limit })` returns ended/failed (hydrated or summarized per adapter) → enrich per AT (cap 4).

### 5.2 Enrichment (per AT)

- `/at/{addr}` (once) → try embedded `dataBytes`; fallback decode only when needed.
- `transactions/search` minimal set: **incoming payments** for entries; small look‑ahead for deploy metadata; add AT‑payouts when relevant (history).
- Name lookups via Hub (TTL cached).

---

## 6) Instrumentation (quick checks to keep us honest)

- Add a **fetch counter** around `getBoundFetch` (dev‑only):
  - log **time to first card**, **total per‑AT calls**, and **peak concurrency**.
- Simple `console.table` of per‑AT timings in dev to spot outliers.
- Keep logs disabled in production; rely on toasts for UX.

---

## 7) Risks & mitigations

- **Node variance / rate limits:** concurrency cap + backoff; TTL caches to reduce pressure.
- **Tooltip discoverability on mobile:** keep a compact inline hint when disabled if tooltips aren’t triggered.
- **Theming regressions:** confine styling to MUI theme; avoid global CSS overrides.

---

## 8) Done vs To‑Do (quick matrix)

| Area                        | Status          | Notes                                            |
| --------------------------- | --------------- | ------------------------------------------------ |
| Non‑blocking Active list    | ✅ Done         | Summaries render first; enrich later             |
| Drop duplicate per‑AT calls | ✅ Done         | No extra `/at/{addr}/data` or second meta search |
| Concurrency + TTL cache     | ✅ Done         | Limit=4; names cached                            |
| Time/amount formatting      | ✅ Done         | Absolute + relative + TZ; list vs full precision |
| Toaster + inline gap hint   | ✅ Done         | Systemic vs per‑card errors separated            |
| Decoupled History load      | ✅ Done         | Independent load; its own skeletons/errors       |
| Deploy page → MUI           | ✅ Done         | MUI `TextField/Button/Alert` + layout            |
| Enter tooltip (mobile)      | ✅ Done         | MUI `Tooltip` wraps disabled `Button`            |
| Dead code/imports cleanup   | ✅ Done         | Removed old skeleton + `CopyField`; lint pass    |
| Fetch de‑dup                | ✅ Done         | Collapses identical in‑flight GETs               |
| Tests for new utils         | ✅ Done         | Semaphore, TTL cache, time/amount, fetch de‑dup  |
| Copy/casing consistency     | ✅ Done         | Straight quotes and tags normalized              |
| Copy/casing consistency     | ◻ Nice‑to‑have | Final copy sweep before tag                      |

---

## 9) Rollout

- Work in `release/v1-polish` branch.
- Land decoupled History + Deploy→MUI as the next atomic PRs.
- Add tests in the same PRs when feasible; otherwise track in a short follow‑up.
- Update `CHANGELOG.md` and tag v1 once these items pass QA.
