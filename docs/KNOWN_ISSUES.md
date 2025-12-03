# Known Issues / Notes

- Code bytes are bundled-only; no env override. If replaced in future, add a clear warning before Build/Deploy.
- Post-deploy feedback is minimal (toast + cleared “ready” flag); richer success view is planned.
- React 19 + MUI 7 are in use; monitor for upstream compatibility issues.
- Some historical lotteries used non-GA2 hashes; app standardizes on GA2 for MVP.
