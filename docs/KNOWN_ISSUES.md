# Known Issues / Notes

- Validation bounds (10–43,200 minutes; 0.01–1000 QORT) are not enforced in the UI yet; please stay within bounds.
- History hydration fetches `/at/{addr}` without throttling; large histories can cause many parallel requests (pagination/throttling pending).
- Node URL override: `VITE_QORTAL_NODE_URL` is not auto-read by the adapter; overriding requires manual wiring.
- Code bytes are bundled-only; no env override. If replaced in future, add a clear warning before Build/Deploy.
- Post-deploy feedback is minimal (toast + cleared “ready” flag); richer success view is planned.
- React 19 + MUI 7 are in use; monitor for upstream compatibility issues.
- Some historical lotteries used non-GA2 hashes; app standardizes on GA2 for MVP.
