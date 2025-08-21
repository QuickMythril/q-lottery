Q‑Lottery Handoff (for next chat instance)

State

- MVP Create→Deploy works in Hub Dev using real historical LOTTERY code bytes (bundled), with env override support.
- Data segment layout is aligned to LotteryAT v1.0.0 (u64, big-endian). Critical inits:
  - paymentTxnType=2 at index 16
  - bestDistance seeded to 0xFF.. across indices 23..26
  - dataSegmentByteLength at index 32
- Discover view fetches active/history directly from Core; History marks `failed` when `hadFatalError` is true.
- Tests: all green after applying latest patch; coverage includes adapters, bytes layout, env-first code loader, and chain code parity.

Next Focus

1. **Finish Discover UI**: render active list items with min entry, window length (if derivable), and quick “Enter” action.
2. **Entry action**: send a QORT payment equal to `minimumQort` to the AT address via Hub (qortalRequest).
3. **Polish Deploy UX**: auto-fill name/tags based on inputs; guardrails (uppercase LOTTERY type); show live code-bytes source (env vs bundled).
4. **Docs to QDN**: publish LOTTERY_AT_SPEC.md + DEPLOY_FLOW.md + DISCOVERY.md in a QDN page for reference.
5. **Optional**: seed pot toggle; presets; internationalization pass.

Key Decisions to Preserve

- Use Core endpoints for discovery; bind fetch to Hub to avoid “Illegal invocation” in iframes.
- Keep env-first code bytes loader, but ship audited fallback bytes with SHA-256 in repo.
- Treat `hadFatalError` as **failed**, distinct from ended.
- Follow upper-case `type: "LOTTERY"` for discoverability.
- Don’t touch window.parent/top; Hub injects qortalRequest.

Useful Paths

- Data bytes: src/lib/lottery/dataBytes.ts
- Code loader: src/lib/lottery/codeSource.ts (default export and named helpers provided)
- Create API: src/lib/lottery/api.ts
- Hub bridge: src/lib/qortal/index.ts
- Discover adapter: src/services/chain/qortalNodeAdapter.ts
- Tests: src/lib/lottery/**tests**/_ and src/services/_/**tests**/\*

Build & Test

- `npm test` (Vitest, v8 coverage)
- `npm run dev` for Hub Dev
- `npm run build` (Vite)

If a live deploy fails with hadFatalError

- Double-check minimum amount (atoms), window minutes range, and that bundled code bytes weren’t overridden with placeholders.
- Verify /at/create returns expected creationBytes (lengthy Base58 string); check Core logs.
