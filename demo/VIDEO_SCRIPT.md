Sentient Seal – Narrated Video Script (≈2–3 min)

Overview
- Goal: Show offline proof run and on‑chain attestation end‑to‑end.
- Style: Terminal‑first, concise narration, 1080p or 1440p capture.

Scene 1 – Title (0:00–0:05)
- Screen: Title card or terminal with repo root.
- Narration: “This is Sentient Seal, a practical demo of ZK‑attested tool calls. We’ll run an offline proof and a local on‑chain attestation.”

Scene 2 – Repo Tour (0:05–0:25)
- Screen actions:
  - Briefly open file tree and two files side‑by‑side.
  - Show `agent/src/wrapper.ts:166` (the `withZkAttest` wrapper) and `agent/src/policy.ts:1` (policy schema).
- Narration: “The agent wraps a tool with `withZkAttest` to prove compliance and optionally submit an on‑chain attestation. Policies are simple—here’s `maxAmount` and `maxSlippageBps`.”
- Screenshot cue: Code split view with highlighted lines.

Scene 3 – Offline Demo (0:25–0:55)
- Command: `pnpm --filter scripts run offline:js`
- Expected highlights on screen:
  - PASS (offline, attestation skipped): …
  - FAIL (expected, offline): policy non-compliant
  - Metrics: { tool_calls_total, tool_calls_attested, attest_failures }
- Narration: “Offline mode proves policy compliance and simulates the call. REGISTRY_ADDR is unset, so attestation is skipped by design.”
- Screenshot cue: Terminal output showing PASS/FAIL and Metrics.

Scene 4 – Deploy Contracts (0:55–1:20)
- Commands:
  - If needed: `pnpm circuits:build`
  - `pnpm contracts:deploy`
- Expected highlights on screen:
  - Foundry broadcast, Verifier/Registry addresses.
- Narration: “Now we deploy the Verifier and AttestationRegistry to a local Anvil chain.”
- Screenshot cue: Terminal with deployed addresses.

Scene 5 – End‑to‑End Attestation (1:20–1:55)
- Command: `pnpm e2e`
- Expected highlights on screen:
  - Verifier deployed at 0x…
  - Registry deployed at 0x…
  - Attestation submitted: 0x…
  - PASS: attested trade …
  - FAIL (expected): policy non-compliant
  - Metrics { … }
- Narration: “The wrapper generates a proof, posts an attestation, and runs the tool. Compliant trades pass; exceeding `maxAmount` fails as expected.”
- Screenshot cue: Terminal showing “Attestation submitted …” and Metrics.

Scene 6 – Code Close‑up (1:55–2:10)
- Screen actions:
  - Open `agent/src/wrapper.ts:166` and scroll down to `getMetrics` at `agent/src/wrapper.ts:212`.
  - Optionally show `scripts/offline-demo.ts:1`.
- Narration: “You can wrap any tool. Metrics help track attestation rates and failures over time.”

Scene 7 – Outro (2:10–2:20)
- Narration: “That’s Sentient Seal: practical, policy‑backed, and attestable. See DEMO.md for steps and scripts to reproduce.”

Appendix – Live Commands List
- Offline: `pnpm --filter scripts run offline:js`
- Circuits (if missing): `pnpm circuits:build`
- Deploy: `pnpm contracts:deploy`
- E2E: `pnpm e2e`

Appendix – Optional Guided Runner
- Use `./scripts/run-demo.ps1` to run the flow with pauses for screenshots.

