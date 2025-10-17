import { z } from "zod";
import { encodeAbiParameters, keccak256 } from "viem";

export const TradePolicySchema = z.object({
  maxAmount: z.bigint({
    required_error: "maxAmount is required"
  }),
  maxSlippageBps: z
    .number({ required_error: "maxSlippageBps is required" })
    .int()
    .min(0)
    .max(10000)
});

export type TradePolicy = z.infer<typeof TradePolicySchema>;

export function policyHash(policy: TradePolicy): `0x${string}` {
  const normalized = TradePolicySchema.parse(policy);
  const encoded = encodeAbiParameters(
    [
      { type: "uint256" },
      { type: "uint32" }
    ],
    [normalized.maxAmount, normalized.maxSlippageBps]
  );

  return keccak256(encoded);
}
