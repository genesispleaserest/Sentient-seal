Sentient Seal – Offline‑Only Video Script (≈60–90s)

Scene 1 – Title (0:00–0:05)
- On screen: terminal at repo root.
- Narration: “This is Sentient Seal — a practical offline demo showing policy‑checked tool calls.”

Scene 2 – Code Tour (0:05–0:25)
- Open `agent/src/policy.ts:1` and `agent/src/wrapper.ts:166` side‑by‑side.
- Narration: “Policies define max amount and slippage. The `withZkAttest` wrapper enforces policy; in offline mode it skips proving but preserves the same pass/fail logic.”

Scene 3 – Run Offline (0:25–0:55)
- Command: `pnpm --filter scripts run offline:js`
- Narration: “We run a compliant trade — it passes. Next, a trade exceeding the limit — it fails as expected. Metrics summarize calls, attested‑equivalent, and failures.”
- On screen: look for “Proof skipped (ZK_SKIP_PROOF=1)”, “PASS …”, “FAIL (expected) …”, and “Metrics …”.

Scene 4 – Wrap (0:55–1:15)
- Optional: open `scripts/offline-demo.ts:1` to show the trade inputs.
- Narration: “Any tool can be wrapped the same way. For a chain‑backed demo, enable proving and deploy the contracts.”

End Card (1:15–1:30)
- Narration: “That’s the offline Sentient Seal demo. See DEMO.md for steps.”

Recording Checklist
- Terminal font 16–18pt, dark theme.
- Clear terminal before running.
- Pause 2–3 seconds on PASS/FAIL and Metrics for readability.

