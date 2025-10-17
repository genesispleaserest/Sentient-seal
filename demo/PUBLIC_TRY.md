Public “Try It” Options

Goal: let others try Sentient Seal with minimal setup. Below are low‑friction paths you can share.

Option A — Offline Pack (no installs besides Node 18+)
- Create the zip locally:
  - PowerShell: `./scripts/package-offline.ps1`
  - This generates `demo/offline-pack.zip` containing the offline runner and required files.
- Share the zip (e.g., GitHub Release, Drive). Ask users to:
  - Extract it
  - Run: `node scripts/offline-demo.js`
  - Expected output: PASS, FAIL (expected), Metrics

Option B — Clone and run (offline)
- Share repo URL and these commands:
  - `pnpm i` (or `npm i` if pnpm not available; only needed for types, not for the offline pack)
  - `pnpm --filter scripts run offline:js`

Option C — Video/Screenshots
- Publish the video recorded with the provided script: `demo/VIDEO_SCRIPT_OFFLINE.md`
- Include screenshots taken with `scripts/capture-screenshot.ps1`

Notes
- The agent wrapper now uses dynamic imports so the offline runner does not load the prover (snarkjs) when `ZK_SKIP_PROOF=1`, keeping the pack small.
- For a public on‑chain demo, deploy contracts to a public testnet (e.g., Sepolia), publish the addresses, and add a simple script that sets `RPC_URL` and `REGISTRY_ADDR`. Users will still need Node and an RPC provider.

