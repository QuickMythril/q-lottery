# Performance Notes

- **Avoid flicker/loops**: keep fetch bindings stable (memoized) so hooks don’t re-fire endlessly.
- **Sequential enrichment**: prevents heavy `Promise.all` storms against Core; gives immediate UI feedback.
- **Pagination**: consider server-side paging for History to avoid loading hundreds on first paint.
- **Node variance**: use multi-shape `/transactions/search` queries and merge results; some nodes differ on param support.
- **Name lookups**: batch or cache to reduce chatter.
