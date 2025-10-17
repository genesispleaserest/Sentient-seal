Sentient Seal – Practical Demo Guide

This guide helps you record a short, practical demo video and take clear screenshots showing offline proof generation and an on‑chain attestation flow.

Prerequisites
- Node.js 18+ and `pnpm` installed
- Windows (PowerShell). macOS/Linux works with analogous shell commands
- For the on‑chain demo: Foundry (`anvil`, `forge`) installed and on PATH
- Circom/snarkjs not required at runtime here because circuit artifacts are already in `circuits/build`

Quick Tour (30–45 seconds in video)
- Show repo structure: `agent/` (wrapper, prover, tools), `circuits/` (TradeCompliance), `contracts/` (Verifier, AttestationRegistry), `scripts/` (offline and e2e demos)
- Open `agent/src/wrapper.ts:120` to point at `withZkAttest` and `getMetrics`
- Open `scripts/offline-demo.ts:1` to show simple offline usage

Part 1 — Offline Proof (no chain)
Commands (record terminal):
- `pnpm --filter scripts run offline:js`

Expected output highlights (capture screenshots):
- PASS (offline, attestation skipped): …
- FAIL (expected, offline): policy non-compliant
- Metrics: { tool_calls_total, tool_calls_attested, attest_failures }

Suggested screenshots
- Terminal showing PASS/FAIL and Metrics
- Code snippet `agent/src/policy.ts:1` with `TradePolicySchema`

Part 2 — On‑Chain Attestation (local Anvil)
Preparation (one time):
- Build circuits if missing: `pnpm circuits:build`
- Start local chain (optional, script auto‑starts): `anvil -p 8545`
- Compile + deploy contracts: `pnpm contracts:deploy`

Run the end‑to‑end demo:
- `pnpm e2e`

Expected output highlights (capture screenshots):
- Verifier deployed at 0x…
- Registry deployed at 0x…
- Attestation submitted: 0x… (tx hash)
- PASS: attested trade …
- FAIL (expected): policy non-compliant
- Metrics { … }

Shot List (use this as your recording script)
1) Intro: 2‑3 sentences on “why Sentient Seal” (ZK‑attested tool calls)
2) Offline run: show PASS/FAIL and metrics; mention REGISTRY_ADDR is unset so attestation is skipped
3) Contracts deploy: run `pnpm contracts:deploy` (shows Foundry output)
4) E2E run: `pnpm e2e` shows addresses, attestation tx, PASS/expected FAIL, metrics trend
5) Close on the code: point to `withZkAttest` wrapper and how policies are defined

Optional: PowerShell Helpers
- `scripts/run-demo.ps1` walks through the offline and e2e runs with pauses
- `scripts/capture-screenshot.ps1 -Path .\demo\shot-1.png` grabs a full‑screen screenshot on Windows

Tips for a smooth capture
- Set terminal font large and use dark theme
- Clear terminal (`Ctrl+L`) between sections
- Narrate before each command; pause briefly after key outputs for screenshots

