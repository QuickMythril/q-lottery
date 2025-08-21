# Decision Record — Pot via GET_BALANCE & SEND_COIN alignment (2025‑08‑18)

**Context.** We’re surfacing pot/payout and wiring the “Enter” flow via Hub.

**Decisions.**

1. **Pot (while open):** Prefer `qortalRequest({ action: "GET_BALANCE", address })` as the displayed pot. If unavailable or inconclusive, fall back to summing qualifying `PAYMENT` tx amounts (>= minimum) since creation.
2. **Enter action:** Use `SEND_COIN` with `coin: "QORT"`, `destinationAddress`, and `amount` (exact min). Memo optional.

**Impacts.**

- Update payments wrapper to `SEND_COIN` (removes legacy `SEND_QORT/assetId`).
- UI copy: “Send exactly <min> QORT — multiple payments don’t increase odds.”
- Adapter enrichment will compute `potQort` from balance; `payoutQort` from final payout tx after finish.

**Verification.**

- Unit tests assert `SEND_COIN` payload shape.
- Later adapter tests will validate pot/payout derivation against fixtures.
