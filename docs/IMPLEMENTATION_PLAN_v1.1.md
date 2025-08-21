# Implementation Plan v1.1 (updated with Slice 5b)

## Slice 5b — Node enricher wiring

- `createLotteryEnricher({ fetchJson, getBalance })` that loads `/at/{addr}`, pulls data bytes, and delegates to `enrichLottery` with core search deps.
- Flexible data-bytes extraction supports `dataBytesBase64`, `dataBytesHex`, and `dataBytes` (b64 or hex).

**Acceptance**

- Unit test with fake fetch/balance derives entries, pot, winner, and userEntered.
