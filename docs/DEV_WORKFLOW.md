# Dev Workflow (Lessons & Practices)

- Work in **small slices**; each zip includes only changed files.
- Keep chat messages **concise**; avoid repeating instructions.
- Provide a single **unzip command** and then `npm test && npm run build`.
- Favor **deterministic tests** and small, focused unit tests for adapters/enrichers.
- For UI, prefer **sequential enrichment** for responsiveness.
- When adding new Core calls, add **fallback shapes** and tests.
