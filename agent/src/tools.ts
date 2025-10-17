import { randomUUID } from "crypto";

export interface SpotOrderParams {
  symbol: string;
  amount: bigint;
  price: bigint;
  quotePrice?: bigint;
  execPrice?: bigint;
}

export interface SpotOrderResult {
  txId: string;
  executedAt: number;
}

export async function placeSpotOrder({
  symbol,
  amount,
  price
}: SpotOrderParams): Promise<SpotOrderResult> {
  if (!symbol) {
    throw new Error("symbol is required");
  }

  if (amount <= 0n) {
    throw new Error("amount must be positive");
  }

  if (price <= 0n) {
    throw new Error("price must be positive");
  }

  return {
    txId: randomUUID(),
    executedAt: Date.now()
  };
}
