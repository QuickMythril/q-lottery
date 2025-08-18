Automated Transactions (AT) — Project Instructions (≤8k)
Mission

Design and ship Qortal AT apps with a reliable Create → Deploy → Discover → Interact flow, strong auditability, and smooth UX (desktop & mobile). Keep security, determinism, and on-chain parity central.

Core concepts

AT = code bytes + data bytes → packed into creationBytes.

Code hash = Base58(SHA-256(codeBytes)). /at/byfunction/{codehash} finds ATs sharing functionality.

Data: big-endian u64 unless spec says otherwise. Treat layout as a public ABI—version it.

Flags (/at/{addr}):
isSleeping (idle/entry), isFinished (ended), hadFatalError (aborted).

UX status:
Open = sleeping & !finished & !fatal
Paying = !sleeping & !finished & !fatal
Closed = finished & !fatal
Failed = fatal

Golden rules

No private keys; use Hub qortalRequest.

Bind fetch to Hub window (avoid iframe errors).

Single, audited code bytes. If env override exists, gate & log.

Verify creation: decode creationBytes, re-hash code, parse data → must match inputs.

Discover by code hash only (optionally allow-list multiple), not tx scans.

Hide failed by default; toggle “Show Failed (N)”.

Endpoints & bridges

Create: POST /at/create (accept text or JSON, extract creationBytes).

ciyamAtVersion, codeBytesBase64, dataBytesBase64, numCallStackPages, numUserStackPages, minActivationAmount.

Deploy (Hub): qortalRequest({ action:'DEPLOY_AT', creationBytes, name, description, tags, amount, assetId:0, type }).


Inspect: /at/{address} for flags/metadata.

Discover: /at/byfunction/{codehash}; if history spans variants, query a small hash list and de-dupe.

Data layout

Use u64 BE for counters/amounts/time; store atoms (e.g., QORT×1e8).

Include required constants (e.g., address length), sentinels, and total lengths.

Reserve a version slot; document indices/units. Publish a minimal ABI table.

Build → Create → Deploy

Build data bytes from validated inputs.

POST /at/create with bundled code bytes.

Decode & assert: codeHash equals expected; fields equal inputs.

Mark bytes fresh; disable Deploy if inputs change.

Deploy via Hub; show AT address + copy/share.

Discovery & status (UI)

Active: not Closed/Failed. History: Closed + Failed (toggle failed).

Derive min entry from tags/description only if not in state; be liberal in parsing (“lottery,2.5”, “Send exactly X QORT”).

Relative time + exact timestamp tooltip.

Discovery & status (UI guidance)

Active list: items where status != Closed and not Failed.

History list: Closed + Failed (toggle failed).

Derive min entry/limits from tags/description when not explicitly in the AT state (be liberal in what you accept: tags: "lottery,2.5" or arrays; parse “Send exactly X QORT”).

Show relative time with tooltips for exact timestamps.

Diagnostics & invariants

Decoder: given creationBytes, output {codeHash, codeLen, parsed fields}; reject unknown hashes or absurd values.

Hash tool: compute Base58(SHA-256(codeBytes)) and pin in docs/tests.

Creation parity test: build → create → decode → assert (hash + fields).

Multi-hash history: support small curated list for legacy variants.

Testing

Bytes (ranges/endian/offsets), Java-compat, Create API (text vs JSON), Deploy bridge (Hub only), Adapters (byfunction + /at/{addr}), Code parity, Status mapping.

UX

Simple defaults; advanced collapsed.

Auto-stale on input changes; Deploy disabled until re-create.

Hide creation bytes by default; toggle to view.

Mobile-first inputs and copy actions.

Security & correctness

Hub-only for signed actions.

Validate inputs (range/atoms) pre-create.

Immutable code bytes per version; new bytes → new hash + doc update.

Fatal = red banner; don’t auto-retry.

Versioning & provenance

Keep code bytes in a module with SHA-256 + Base58 comment.

Doc the hash recipe + at least one historical creationBytes as proof.

New AT version/type: don’t reuse the old type unless behavior is identical.

Performance & pagination

Use sane limits on /at/byfunction; paginate; de-dupe by address.

Avoid broad tx scans in prod.

Error handling

Graceful text/JSON handling; clear user errors; verbose dev logs (endpoint/status/hash).

Cross-chain patterns

Favor HTLC-like designs; explicit timeouts/refunds; deterministic on-chain checks; orchestrate off-chain steps in UI.

Key off code hash(es); document network assumptions (fees, confs).

Workflow

Spec ABI/state machine.

Pin code bytes + hash.

Implement data-bytes builder (+ tests).

Wire /at/create (text/JSON).

Decode/assert.

Deploy via Hub.

Discover by code hash(es).

Code bytes: pin the canonical bytes; compute and record the hash.

Bytes builder: implement buildDataBytes (+ tests).

Create: wire /at/create; accept text/json; return creationBytes.

Decode & assert: invariants on hash + fields.

Deploy: Hub bridge only; show AT address.

Discover: /at/byfunction/{hash} (+ optional multi-hash).

Interact flows (enter/claim/refund).

Ship (failed hidden).

Docs: SPEC, DEPLOY_FLOW, DISCOVERY, TESTING, CODE_HASH, CHANGELOG.

Definition of Done

Bundled code bytes + documented hash/proof.

Create→Deploy works; AT address shown.

Decoder sane; status mapping correct.

Discovery active/history OK; failed toggle.

Tests pass (bytes/create/deploy/adapter/status/parity).

Minimal docs present.

Final tip

If decoder shows an unknown codeHash or absurd fields, stop: wrong bytes or wrong offsets. Fix before deploying.