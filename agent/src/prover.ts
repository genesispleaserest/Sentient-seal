import { groth16 } from "snarkjs";
import { buildPoseidon } from "circomlibjs";
import path from "path";
import { fileURLToPath } from "url";
import { policyHash, TradePolicySchema } from "./policy.js";
import type { TradePolicy } from "./policy.js";

export type NumericLike = string | number | bigint;

export interface TradeInputs {
  amount: NumericLike;
  quotePrice: NumericLike;
  execPrice: NumericLike;
}

export interface Groth16Proof {
  pi_a: [string, string, string];
  pi_b: [[string, string], [string, string]];
  pi_c: [string, string, string];
  protocol?: string;
  curve?: string;
  [key: string]: unknown;
}

export interface ProveResult {
  proof: Groth16Proof;
  publicSignals: string[];
  commit: bigint;
  policyHash: `0x${string}`;
  policyHashHi: bigint;
  policyHashLo: bigint;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const circuitsBuildDir = path.resolve(__dirname, "..", "..", "circuits", "build");
const wasmPath = path.join(circuitsBuildDir, "TradeCompliance.wasm");
const zkeyPath = path.join(circuitsBuildDir, "TradeCompliance.zkey");
const POSEIDON_INPUT_COUNT = 5;
const MASK_128 = (1n << 128n) - 1n;

let poseidonInstancePromise: ReturnType<typeof buildPoseidon> | undefined;

export interface CommitInputs {
  amount: NumericLike;
  quotePrice: NumericLike;
  execPrice: NumericLike;
  maxAmount: NumericLike;
  maxSlippageBps: NumericLike;
}

function getPoseidon() {
  poseidonInstancePromise ??= buildPoseidon();
  return poseidonInstancePromise;
}

function normalizeBigInt(value: NumericLike, label: string): bigint {
  if (typeof value === "bigint") {
    if (value < 0n) {
      throw new Error(`${label} must be non-negative`);
    }
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error(`${label} must be a finite integer`);
    }
    if (value < 0) {
      throw new Error(`${label} must be non-negative`);
    }
    return BigInt(value);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} cannot be empty`);
  }
  return BigInt(trimmed);
}

function toDecimalString(value: NumericLike, label: string): string {
  return normalizeBigInt(value, label).toString(10);
}

export async function computeCommit(inputs: CommitInputs): Promise<bigint> {
  const poseidon = await getPoseidon();
  const values: bigint[] = [
    normalizeBigInt(inputs.amount, "amount"),
    normalizeBigInt(inputs.quotePrice, "quotePrice"),
    normalizeBigInt(inputs.execPrice, "execPrice"),
    normalizeBigInt(inputs.maxAmount, "maxAmount"),
    normalizeBigInt(inputs.maxSlippageBps, "maxSlippageBps")
  ];

  if (values.length !== POSEIDON_INPUT_COUNT) {
    throw new Error(`Poseidon input mismatch, expected ${POSEIDON_INPUT_COUNT}`);
  }

  const hash = poseidon(values);
  return BigInt(poseidon.F.toString(hash));
}

export async function prove(inputs: TradeInputs, policyInput: TradePolicy): Promise<ProveResult> {
  const policy = TradePolicySchema.parse(policyInput);
  const commit = await computeCommit({
    amount: inputs.amount,
    quotePrice: inputs.quotePrice,
    execPrice: inputs.execPrice,
    maxAmount: policy.maxAmount,
    maxSlippageBps: policy.maxSlippageBps
  });

  const policyHashHex = policyHash(policy);
  const policyHashBigInt = BigInt(policyHashHex);
  const policyHashLo = policyHashBigInt & MASK_128;
  const policyHashHi = policyHashBigInt >> 128n;

  const witness = {
    amount: toDecimalString(inputs.amount, "amount"),
    quotePrice: toDecimalString(inputs.quotePrice, "quotePrice"),
    execPrice: toDecimalString(inputs.execPrice, "execPrice"),
    maxAmount: policy.maxAmount.toString(10),
    maxSlippageBps: policy.maxSlippageBps.toString(10),
    commit: commit.toString(10),
    policyHashHi: policyHashHi.toString(10),
    policyHashLo: policyHashLo.toString(10)
  };

  const { proof, publicSignals } = await groth16.fullProve(witness, wasmPath, zkeyPath);

  return {
    proof: proof as Groth16Proof,
    publicSignals,
    commit,
    policyHash: policyHashHex,
    policyHashHi,
    policyHashLo
  };
}
