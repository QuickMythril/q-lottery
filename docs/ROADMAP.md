# Roadmap (near-term → post-MVP)

## Near-term (MVP polish)

- [x] **Validation guardrails:** enforce 10–43,200 minute window and 0.01–1000 QORT min entry in the form.
- [ ] **Enter action:** one‑click Hub payment of _exact_ min QORT to AT address.
- [ ] **Discover UI:** show min (up to 8 dp), window minutes, **Ends at** (UTC & local), and status mapping (**Open/Paying/Closed/Failed**).
- [ ] **Hide Failed by default** with “Show Failed (#)” toggle preserved.
- [ ] **Auto‑rebuild** creation bytes whenever inputs change; disable Deploy until fresh.
- [ ] **Responsive polish**: mobile spacing, readable card layout.
- [ ] **Error clarity**: plain language for create/deploy/payment failures.
- [x] **History load discipline:** add pagination/throttling for `/at/{addr}` hydration to avoid burst traffic.

## Validation

- [ ] Deploy “test set” (e.g., 60m/0.1; 24h/2.5; 7d/5.2) — confirm discovery & status transitions.
- [ ] Enter from 2+ distinct addresses; ensure uniqueness & refund behavior matches spec.
- [ ] Confirm GA2 **/at/byfunction** returns fresh deploy within a few blocks.

## Post‑MVP

- [ ] **Presets** (24h/2.5; 7d/5.2), **seed pot** toggle.
- [ ] **Internationalization** (strings and numeric formats).
- [ ] **Historical alt‑hash support** (optional read‑only view).
- [ ] **Announcement helper** to copy/share a newly deployed lottery.
- [ ] **All-time stats** per address (entries/spent/won) — backlog idea.
- [ ] **My Entries dashboard** to surface lotteries the user entered.
- [ ] **Indexer/QDN-backed adapter** option for Discover at scale.

## Creator/Entries/Pot/Winner (v1.1)

- Show **creator** (deployer) on Active & History.
- Show **entries count** from AT data (index 18).
- Show **current pot** while open; **final payout** and **winner** when closed.
- Add **You’re in** badge for authenticated users who have entered; disable duplicate entry UI.
