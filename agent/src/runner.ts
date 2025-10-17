import { JsonRpcProvider } from "ethers";
import { groth16 } from "snarkjs";
import { buildPoseidon } from "circomlibjs";
import { z } from "zod";

type ZodSchema<T> = z.ZodType<T>;

interface AgentRunnerOptions {
  rpcUrl: string;
}

interface ToolSpec<TInput, TOutput> {
  name: string;
  schema: ZodSchema<TInput>;
  handler: (input: TInput) => Promise<TOutput> | TOutput;
}

export class AgentRunner {
  private provider: JsonRpcProvider;
  private tools = new Map<string, ToolSpec<any, any>>();

  constructor(opts: AgentRunnerOptions) {
    this.provider = new JsonRpcProvider(opts.rpcUrl);
  }

  registerTool<TInput, TOutput>(tool: ToolSpec<TInput, TOutput>): void {
    this.tools.set(tool.name, tool);
  }

  async executeTool<TInput, TOutput>(name: string, input: TInput): Promise<TOutput> {
    const tool = this.tools.get(name) as ToolSpec<TInput, TOutput> | undefined;
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }
    const parsed = tool.schema.parse(input);
    return await tool.handler(parsed);
  }

  async generateProof(args: {
    circuitInput: Record<string, number | string | bigint>;
    wasmPath: string;
    zkeyPath: string;
  }): Promise<{ proof: unknown; publicSignals: string[]; commitment: string }> {
    const { circuitInput, wasmPath, zkeyPath } = args;

    const { proof, publicSignals } = await groth16.fullProve(
      circuitInput,
      wasmPath,
      zkeyPath
    );

    const poseidon = await buildPoseidon();
    const values = Object.values(circuitInput).map((v) => BigInt(v as number));
    const hash = (poseidon as unknown as (values: bigint[]) => bigint)(values);
    const commitment = (poseidon as unknown as { F: { toString(v: bigint): string } }).F.toString(hash);

    return { proof, publicSignals, commitment };
  }
}

