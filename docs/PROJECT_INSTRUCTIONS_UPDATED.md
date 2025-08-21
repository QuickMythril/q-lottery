Q-Lottery — Project Instructions (≤8k chars)

Mission
Q-Lottery is a Q-App that lets any Qortal user deploy their own Lottery AT without CIYAM details. MVP goal: reliable Create→Deploy flow with defaults aligned to historical on-chain LOTTERY conventions.

High-level flow

- User inputs: entry window (minutes), minimum entry (QORT).
- Build data bytes: big-endian u64 layout (see Data layout).
- Create bytes: POST /at/create with:
  - ciyamAtVersion: 2
  - codeBytesBase64 (compiled LOTTERY code)
  - dataBytesBase64 (from step above)
  - numCallStackPages: 0, numUserStackPages: 0, minActivationAmount: 0
  - Response: creationBytes (text/plain or JSON {{creationBytes}})
- Deploy via Hub bridge (global qortalRequest):
  - action: "DEPLOY_AT"
  - creationBytes
  - name, description, tags
  - amount (funding; default 0.20 QORT)
  - assetId: 0
  - type: "LOTTERY" (upper case, canonical)

Key architectural decisions

- Bridge: always use global qortalRequest (Q-Fund style). Do NOT access window.parent/window.top.
- Fetch binding: our HTTP fetcher binds to the Hub’s window fetch to avoid “Illegal invocation” errors in iframes.
- Code bytes source: src/lib/lottery/codeSource.ts loads VITE_LOTTERY_CODE_BYTES_BASE64 first; else falls back to bundled bytes in src/lib/lottery/code.ts (these are extracted from historical LOTTERY deployments; SHA-256 comment included).
- Create endpoint client: src/lib/lottery/api.ts accepts both text/plain and JSON bodies from /at/create (matches Core behavior).
- Discovery: list active/history by querying Core directly:
  - /transactions/search?txType=DEPLOY_AT&confirmationStatus=CONFIRMED&limit=N&reverse=true → filter aTType === "LOTTERY"
  - For each aTAddress: /at/{addr} to determine status and failure:
    - isFinished: true → ended
    - hadFatalError: true → failed (treated distinctly from ended)
- UI components
  - Deploy form: one form, two buttons (Create, Deploy). Advanced settings collapsed by default.
  - Discover view: Active and History lists (with Refresh). History distinguishes ended vs failed.
  - Post-deploy: show aTAddress, allow copy.
- Data layout (u64 indices, big-endian):
  - 0: sleepMinutes
  - 1: minimumAmountAtoms (qort\*1e8)
  - 12: currentAddressByteLength (bytes) = 96
  - 16: paymentTxnType = 2 (PAYMENT)
  - 23..26: bestDistance = 0xFFFFFFFF_FFFFFFFF seeded across four u64
  - 32: dataSegmentByteLength = total bytes of the data segment
    (Other fields zero-initialized for LotteryAT; see docs/LOTTERY_AT_SPEC.md)

Defaults (observed on-chain)

- type: LOTTERY
- assetId: 0 (QORT)
- amount: 0.20 QORT (op funding)
- tags: "lottery,<minEntry>"
- name: "Qortal Lottery – 24h" (or similar)
- description MUST warn: “Send exactly X QORT… multiple payments don’t increase odds.”

Dev/Build/Deploy notes

- Hub Dev Mode: the Hub injects qortalRequest. No extra toggles needed.
- Env:
  - VITE_AT_CREATE_URL=/at/create (default; Core-compatible or helper)
  - VITE_LOTTERY_CODE_BYTES_BASE64=<base64> (optional; overrides bundled bytes)
- TypeScript:
  - src/global.d.ts declares qortalRequest.
  - src/lib/qortal/index.ts exposes deployAT, getUserAccount, getNodeInfo, waitForQortal, qortal.
- Testing (Vitest):
  - dataBytes.test.ts — field encoding & ranges
  - dataBytes.java-compat.test.ts — byte/word offsets + FFFF seed (uses BYTE offsets)
  - createApi.test.ts — robust /at/create parsing
  - deploy.test.ts — ensures qortalRequest is used
  - adapter tests — discovery & fetch binding
  - codebytes_from_history.test.ts — verifies bundled code equals historical chain code
- Manual integration:
  - Launch in Hub Dev; Create → see creationBytes; Deploy → Hub modal; result shows aTAddress

UX guidelines (MVP)

- Clear helper text (ranges, defaults).
- Advanced collapsible (name/tags/seed-pot).
- Post-deploy screen with aTAddress & copy/share.
- Errors in plain language (invalid create response, missing code bytes, etc.).

Security & correctness

- Never handle private keys; all actions go through Hub.
- Validate user inputs before Create.
- Only use global qortalRequest bridge.
- Keep code bytes hashed (SHA-256) in comments for auditability.

Roadmap (post-MVP)

- Seed pot toggle (e.g., minEntry\*10 + 0.01).
- Auto-fill name/tags from inputs.
- AT listing & details (phase 2).
- Templates (“24h / 2.5 QORT”, “7d / 5.2 QORT”).
- i18n (strings are i18n-ready).
- Optional analytics (privacy-first).
- QDN docs page for transparency.

Common pitfalls

- window.parent/window.top → cross-origin errors (don’t use).
- Assuming /at/create returns JSON only (text/plain is common).
- Shipping without real code bytes / wrong data layout.
- Overriding type away from LOTTERY (hurts discoverability).

Definition of Done (MVP)

- Real LOTTERY codeBytes configured (env or bundled).
- Create→Deploy works in Hub Dev; Hub modal shows; deploy succeeds.
- Post-deploy shows AT address & meta.
- Tests pass locally (dataBytes, createApi, deploy, adapters, code bytes check).
- Minimal docset present (LOTTERY_AT_SPEC.md, DEPLOY_FLOW.md, DISCOVERY.md, TESTING.md, CHANGELOG.md).
