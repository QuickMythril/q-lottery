# 2025-08-18 — Enrichment, Names, Entry Counting

**Decisions**

- Count entries as **unique senders with payment ≥ min** within the window.
- Winner is the **recipient of the last AT** payout; payout is the amount.
- Creator comes from the **DEPLOY_AT.creatorAddress**.
- Pot for active is **address balance**; payout for closed is last AT amount.
- UI **sends exact min** with SEND_COIN for entry.
- Use **sequential enrichment** and **newest-first** ordering.
- Resolve names via `GET_ACCOUNT_NAMES` (primary = index 0).

**Notes**

- Legacy or unusual nodes may require multiple PAYMENT query shapes.
- If `min-entry` cannot be decoded, fallback to deploy text or common incoming amount.
