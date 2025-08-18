# Roadmap (near-term → post-MVP)

## Near-term (MVP polish)
- [ ] **Enter action:** one‑click Hub payment of *exact* min QORT to AT address.
- [ ] **Discover UI:** show min (up to 8 dp), window minutes, **Ends at** (UTC & local), and status mapping (**Open/Paying/Closed/Failed**).
- [ ] **Hide Failed by default** with “Show Failed (#)” toggle preserved.
- [ ] **Auto‑rebuild** creation bytes whenever inputs change; disable Deploy until fresh.
- [ ] **Responsive polish**: mobile spacing, readable card layout.
- [ ] **Error clarity**: plain language for create/deploy/payment failures.

## Validation
- [ ] Deploy “test set” (e.g., 60m/0.1; 24h/2.5; 7d/5.2) — confirm discovery & status transitions.
- [ ] Enter from 2+ distinct addresses; ensure uniqueness & refund behavior matches spec.
- [ ] Confirm GA2 **/at/byfunction** returns fresh deploy within a few blocks.

## Post‑MVP
- [ ] **Presets** (24h/2.5; 7d/5.2), **seed pot** toggle.
- [ ] **Internationalization** (strings and numeric formats).
- [ ] **Historical alt‑hash support** (optional read‑only view).
