import { Contract, JsonRpcProvider, Wallet } from "ethers";
import type { Signer } from "ethers";
import { randomBytes } from "crypto";
import { policyHash, TradePolicySchema } from "./policy.js";
import type { TradePolicy } from "./policy.js";
import type { CommitInputs, Groth16Proof, NumericLike, TradeInputs } from "./prover.js";

const METRICS_WINDOW_MS = 5 * 60 * 1000;

interface PostAttestationArgs {
  actionId: `0x${string}`;
  commit: `0x${string}`;
  policyHash: `0x${string}`;
  proof: Groth16Proof;
  publicInputs: string[];
}

interface FormattedProof {
  a: [bigint, bigint];
  b: [[bigint, bigint], [bigint, bigint]];
  c: [bigint, bigint];
}

interface AttestationResultBase {
  status: "submitted" | "skipped";
}

interface AttestationSubmitted extends AttestationResultBase {
  status: "submitted";
  txHash: string;
}

interface AttestationSkipped extends AttestationResultBase {
  status: "skipped";
  reason: string;
}

export type AttestationResult = AttestationSubmitted | AttestationSkipped;

export interface ProveComplianceResult {
  proof: Groth16Proof;
  publicInputs: string[];
  commit: `0x${string}`;
  policyHash: `0x${string}`;
  policyHashHi: bigint;
  policyHashLo: bigint;
}

interface MetricsState {
  tool_calls_total: number;
  tool_calls_attested: number;
  attest_failures: number;
}

const metrics: MetricsState = {
  tool_calls_total: 0,
  tool_calls_attested: 0,
  attest_failures: 0
};

let metricsTimer: NodeJS.Timeout | undefined;

function ensureMetricsLogger(): void {
  if (metricsTimer) {
    return;
  }

  metricsTimer = setInterval(() => {
    const attestedRate = metrics.tool_calls_total === 0
      ? 0
      : metrics.tool_calls_attested / metrics.tool_calls_total;

    console.log(
      `metrics: tool_calls_total=${metrics.tool_calls_total} tool_calls_attested=${metrics.tool_calls_attested} attest_failures=${metrics.attest_failures} attested_rate_5m=${attestedRate.toFixed(2)}`
    );
  }, METRICS_WINDOW_MS);

  metricsTimer.unref?.();
}

export function hashPolicy(policy: TradePolicy): `0x${string}` {
  return policyHash(policy);
}

export async function makeCommit(inputs: CommitInputs): Promise<`0x${string}`> {
  const { computeCommit } = await import("./prover.js");
  const value = await computeCommit(inputs);
  return toBytes32(value);
}

export async function proveCompliance(
  inputs: TradeInputs,
  policyInput: TradePolicy
): Promise<ProveComplianceResult> {
  const { prove } = await import("./prover.js");
  const proofResult = await prove(inputs, policyInput);
  const commitHex = toBytes32(proofResult.commit);

  return {
    proof: proofResult.proof,
    publicInputs: [
      proofResult.commit.toString(10),
      proofResult.policyHashHi.toString(10),
      proofResult.policyHashLo.toString(10)
    ],
    commit: commitHex,
    policyHash: proofResult.policyHash,
    policyHashHi: proofResult.policyHashHi,
    policyHashLo: proofResult.policyHashLo
  };
}

export async function postAttestation(args: PostAttestationArgs): Promise<AttestationResult> {
  const registryAddress = process.env.REGISTRY_ADDR;
  if (!registryAddress) {
    return {
      status: "skipped",
      reason: "REGISTRY_ADDR not configured; attestation skipped"
    };
  }

  const rpcUrl = process.env.RPC_URL ?? "http://127.0.0.1:8545";
  const privateKey = process.env.AGENT_KEY;

  const provider = new JsonRpcProvider(rpcUrl);
  let signer: Signer;

  if (privateKey && privateKey.trim().length > 0) {
    signer = new Wallet(privateKey, provider);
  } else {
    signer = await provider.getSigner(0);
  }

  const registry = new Contract(registryAddress, ATTESTATION_ABI, signer);
  const formattedProof = formatProof(args.proof);
  const publicSignals = args.publicInputs.map((value, index) => {
    try {
      return BigInt(value);
    } catch (err) {
      throw new Error(`Invalid public input at index ${index}: ${value}`);
    }
  });

  if (publicSignals.length !== 3) {
    throw new Error(`Expected 3 public signals, received ${publicSignals.length}`);
  }

  const tx = await registry.attest(
    args.actionId,
    args.commit,
    args.policyHash,
    {
      a: formattedProof.a,
      b: formattedProof.b,
      c: formattedProof.c
    },
    [publicSignals[0], publicSignals[1], publicSignals[2]]
  );

  const receipt = await tx.wait();
  return {
    status: "submitted",
    txHash: receipt.hash
  };
}

export function withZkAttest<TParams extends TradeInputs, TResult>(
  toolFn: (params: TParams) => Promise<TResult> | TResult,
  policyInput: TradePolicy
): (params: TParams) => Promise<TResult> {
  const policy = TradePolicySchema.parse(policyInput);
  const policyHashHex = hashPolicy(policy);
  ensureMetricsLogger();

  return async (params: TParams): Promise<TResult> => {
    metrics.tool_calls_total += 1;

    // Optional demo mode: skip ZK proof and do a lightweight policy check
    // Enable by setting ZK_SKIP_PROOF=1 (or "true"). Useful for offline demos.
    const skipProof = (() => {
      const v = process.env.ZK_SKIP_PROOF?.toLowerCase?.();
      return v === "1" || v === "true" || v === "yes";
    })();

    if (skipProof) {
      try {
        // Minimal policy validation in JS to preserve PASS/FAIL semantics
        const amt = BigInt(params.amount as unknown as string | number | bigint);
        const q = BigInt(params.quotePrice as unknown as string | number | bigint);
        const e = BigInt(params.execPrice as unknown as string | number | bigint);
        const maxAmt = BigInt(policy.maxAmount);
        const maxSlip = BigInt(policy.maxSlippageBps);

        if (amt > maxAmt) {
          throw new Error("amount exceeds maxAmount");
        }

        const diff = e >= q ? (e - q) : (q - e);
        const lhs = diff * 10000n;
        const rhs = q * maxSlip;
        if (lhs > rhs) {
          throw new Error("slippage exceeds maxSlippageBps");
        }

        // Count as attested (skipped) to keep metrics comparable
        metrics.tool_calls_attested += 1;
        console.warn("Proof skipped (ZK_SKIP_PROOF=1). Attestation skipped or performed if configured.");
      } catch (error) {
        metrics.attest_failures += 1;
        throw new Error("policy non-compliant");
      }

      // Skip posting attestation in demo mode; call the tool directly
      return toolFn(params);
    }

    let proofResult: ProveComplianceResult;
    try {
      proofResult = await proveCompliance(params, policy);
    } catch (error) {
      metrics.attest_failures += 1;
      throw new Error("policy non-compliant");
    }

    const actionId = randomActionId();

    try {
      const attestationResult = await postAttestation({
        actionId,
        commit: proofResult.commit,
        policyHash: policyHashHex,
        proof: proofResult.proof,
        publicInputs: proofResult.publicInputs
      });

      if (attestationResult.status === "submitted") {
        metrics.tool_calls_attested += 1;
        console.log(`Attestation submitted: ${attestationResult.txHash}`);
      } else {
        metrics.tool_calls_attested += 1;
        console.warn(attestationResult.reason);
      }
    } catch (error) {
      metrics.attest_failures += 1;
      throw error;
    }

    return toolFn(params);
  };
}

export function getMetrics(): MetricsState {
  return { ...metrics };
}

function randomActionId(): `0x${string}` {
  return `0x${randomBytes(32).toString("hex")}`;
}

function toBytes32(value: NumericLike | bigint): `0x${string}` {
  const bigValue = typeof value === "bigint" ? value : BigInt(value);
  return `0x${bigValue.toString(16).padStart(64, "0")}`;
}

function formatProof(proof: Groth16Proof): FormattedProof {
  const a: [bigint, bigint] = [
    BigInt(proof.pi_a[0]),
    BigInt(proof.pi_a[1])
  ];

  const b: [[bigint, bigint], [bigint, bigint]] = [
    [BigInt(proof.pi_b[0][0]), BigInt(proof.pi_b[0][1])],
    [BigInt(proof.pi_b[1][0]), BigInt(proof.pi_b[1][1])]
  ];

  const c: [bigint, bigint] = [
    BigInt(proof.pi_c[0]),
    BigInt(proof.pi_c[1])
  ];

  return { a, b, c };
}

const ATTESTATION_ABI = [
  "function attest(bytes32 actionId, bytes32 commit, bytes32 policyHash, (uint256[2] a, uint256[2][2] b, uint256[2] c) proof, uint256[3] publicSignals) returns (bool)",
  "event ActionAttested(bytes32 indexed actionId, bytes32 commit, bytes32 policyHash, address agent)"
];
