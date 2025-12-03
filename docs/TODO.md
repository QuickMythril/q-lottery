# Q-Lottery TODO – active work items only

Use this as the working checklist. Completed items should be removed when done.

## Ongoing upkeep (always in effect)
- Keep README/CONCEPTUAL_ROADMAP/ROAD_TO_RELEASE/AUDIT/Known Issues aligned with code; note any intentional divergences.
- Update tests alongside changes; document configuration requirements (code bytes, node URL, Qortal Hub environment) when they change.
- Monitor React 19 / MUI 7 compatibility and adjust if upstream changes introduce regressions.

## Refactors / cleanup (major changes)
- Extract Active/History data loading into hooks/services; share meta/formatter helpers; add caches (names, deploy metadata, balances) and request deduping across views; wire `VITE_QORTAL_NODE_URL` into the adapter by default.
- Normalize deploy metadata helpers (name/tags/description/type) as a single source of truth.
- Add History pagination/infinite scroll (UI + adapter cursor/limit) to avoid large bursts.

## Bug fixes / correctness (highest priority)
- Enforce Create/Deploy validation bounds with inline errors.
- Handle missing code bytes gracefully (banner + disable Build/Deploy) or align docs/code if bundled-only.
- Throttle historical hydration (bounded concurrency instead of unbounded `Promise.all`) to avoid node overload.

## Testing improvements
- Unit tests: validation rules, missing-code guard, history hydration concurrency, enrichment edge cases (missing data bytes, no payout, min inference).
- RTL smoke tests: Deploy form states (disabled reasons), Active/History tooltips and partial-data indicators.

## UI/UX polish (later)
- Surface partial-data indicators and clearer error/warning copy on cards; add a post-deploy success cue.
- Finalize MUI theming/spacing; ensure mobile-friendly Enter affordances and non-Hub guidance.
- Add richer post-deploy success view/modal with lottery details and copy/share affordance.

## AT design checks
- Confirm allowable parameter ranges in the AT code (window mins/maxes, entry min including 0, funding/pot when 0) to ensure UI/docs limits match contract rules.

## Blocked / waiting
- None pending.
