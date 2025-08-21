# Handoff for Next Session (2025-08-18)

## Where we are

- Active/History lists render & enrich, show creator/winner/pot/payout/min/entries.
- Name resolution integrated (creator & winner).
- Entries counted with ≥ min rule and window filtering.
- Performance improved with stable fetch + sequential enrichment.

## What to do next

1. **Enter button**: implement SEND_COIN (exact min) with post-send single-card refresh.
2. **Name caching**: memoize results, optional localStorage.
3. **Pagination**: History paging and lazy enrichment beyond initial viewport.
4. **Edge cases**: robust min parsing for oldest lotteries; more `/transactions/search` fallbacks if needed.
5. **(Optional later)**: all-time stats per user (entries, total spent/won), and chat announcement helper text.

## Commands

```bash
npm install
npm test
npm run build
```

Run inside Hub Dev for full `qortalRequest` bridge.

## Pointers

- See `docs/DATA_SOURCES.md` and `docs/ENTERING.md` for how fields are derived and how entering will work.
- Decisions consolidated under `docs/DECISIONS/`.
- UI behavior is defined in `docs/UX_BEHAVIOR.md`.
