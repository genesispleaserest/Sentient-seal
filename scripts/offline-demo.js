// Offline demo using compiled JS (no ts-node)
// Force demo mode: skip ZK proof, do JS policy check
process.env.ZK_SKIP_PROOF = process.env.ZK_SKIP_PROOF || "1";
import { withZkAttest, getMetrics } from "../agent/dist/wrapper.js";
import { placeSpotOrder } from "../agent/dist/tools.js";

async function run() {
  const policy = { maxAmount: 1_000_000n, maxSlippageBps: 50 };
  const wrapped = withZkAttest(async (p) => placeSpotOrder(p), policy);

  try {
    const pass = await wrapped({
      symbol: "ETH/USDC",
      amount: 950_000n,
      price: 100_300n,
      quotePrice: 100_000n,
      execPrice: 100_300n
    });
    console.log("PASS (offline, attestation skipped):", pass);
  } catch (e) {
    console.error("Unexpected failure on compliant trade:", e);
  }

  try {
    await wrapped({
      symbol: "ETH/USDC",
      amount: 1_500_000n,
      price: 100_300n,
      quotePrice: 100_000n,
      execPrice: 100_300n
    });
    console.error("Expected non-compliant trade to fail");
  } catch (e) {
    console.log("FAIL (expected, offline):", e?.message ?? e);
  }

  console.log("Metrics:", getMetrics());
}

run().catch((e) => { console.error(e); process.exit(1); });
