# Known Issues / Notes

- Some historical lotteries used non‑GA2 hashes; we standardize on GA2 for MVP.
- Node endpoints can return `text/plain` for /at/create; bridge handles both.
- Vite bundle size warnings are harmless; we can code‑split later.
- Styling regressed to Tailwind minimal; MUI theme parked until core flow is stable.
