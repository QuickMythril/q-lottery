# Decision Record — 2025‑08‑18 — Surface Creator/Entries/Pot/Winner & Enter Guard

**Context**

- Users want to know who created a lottery, how many entries exist, the current/final pot, and the winner for historical lotteries.
- We must prevent duplicate entries by the same user increasing odds (they don’t), and discourage overpaying.

**Decision**

- Enrich discovery details with `creator`, `entries`, `winner`, `pot/payout`.
- Add an **Already entered** guard: when authenticated, disable Enter if a prior qualifying PAYMENT exists.
- Align payments with Hub’s `SEND_COIN` shape (QORT).

**Implications**

- Minor network fan‑out per AT: one `/transactions/search` for deployer, plus optional PAYMENT scans.
- Model & tests expand; UI gets clearer labels and tooltips.
- Backward compatible; no changes to the AT code bytes.

**How to verify**

- Unit tests: fixture adapter shows fields; payments wrapper test expects `SEND_COIN`.
- Manual: pick a known historical AT; verify winner & payout match final PAYMENT out of AT.
