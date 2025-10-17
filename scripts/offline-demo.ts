import { withZkAttest, getMetrics } from "../agent/src/wrapper.js";
import { placeSpotOrder } from "../agent/src/tools.js";
import type { TradePolicy } from "../agent/src/policy.js";

async function main(): Promise<void> {
  // Leave REGISTRY_ADDR undefined to exercise the "attestation skipped" path.
  // Circuit artifacts under circuits/build are used by the prover.

  const policy: TradePolicy = {
    maxAmount: 1_000_000n,
    maxSlippageBps: 50
  };

  const wrappedPlaceOrder = withZkAttest(async (params) => placeSpotOrder(params), policy);

  try {
    const passResult = await wrappedPlaceOrder({
      symbol: "ETH/USDC",
      amount: 950_000n,
      price: 100_300n,
      quotePrice: 100_000n,
      execPrice: 100_300n
    });
    console.log("PASS (offline, attestation skipped):", passResult);
  } catch (err) {
    console.error("Unexpected failure on compliant trade:", err);
  }

  try {
    await wrappedPlaceOrder({
      symbol: "ETH/USDC",
      amount: 1_500_000n, // exceeds maxAmount
      price: 100_300n,
      quotePrice: 100_000n,
      execPrice: 100_300n
    });
    console.error("Expected non-compliant trade to fail");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log("FAIL (expected, offline):", message);
  }

  console.log("Metrics:", getMetrics());
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
