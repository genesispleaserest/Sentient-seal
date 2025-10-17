Sentient Seal – Recording Pre‑Flight Checklist

Environment
- Node.js 18+ → `node -v`
- pnpm → `pnpm -v`
- Foundry for on‑chain demo → `anvil --version`, `forge --version`
- PATH includes `anvil` and `forge`

Repo Setup
- Install deps: `pnpm i`
- Verify scripts: `pnpm -w run build` (optional; `scripts/offline:js` works with `agent/dist` already present)
- Circuits present: check `circuits/build/TradeCompliance.wasm` and `.zkey`
  - If missing: `pnpm circuits:build`

Dry Runs (before recording)
- Offline: `pnpm --filter scripts run offline:js`
  - Expect PASS (skipped attestation), FAIL (expected), and Metrics
- Deploy: `pnpm contracts:deploy`
  - Expect Foundry broadcast and contract addresses
- E2E: `pnpm e2e`
  - Expect “Attestation submitted …”, PASS, FAIL (expected), and Metrics

Recording Setup
- Terminal font: 16–18pt, dark theme, high contrast
- Window layout: editor left, terminal right (for repo tour)
- OBS or recorder: 1080p/60fps (or 1440p/30fps), 192kbps+ audio
- Mute notifications; close unrelated apps

Screenshots
- Use helper: `./scripts/capture-screenshot.ps1 -Path .\demo\shot-1.png`
- Capture at these moments:
  1) Repo tour with `withZkAttest` and `TradePolicySchema`
  2) Offline PASS/FAIL + Metrics
  3) Deploy addresses
  4) E2E Attestation submitted + Metrics

Notes
- If `pnpm e2e` errors about missing artifacts under `contracts/out`, run `pnpm contracts:deploy` first.
- If `anvil` is already running on 8545, `e2e` will reuse it.

