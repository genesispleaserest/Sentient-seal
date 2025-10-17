import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AgentRunner } from '../src/index.js';

vi.mock('snarkjs', () => ({
  groth16: {
    fullProve: vi.fn(async () => ({
      proof: { pi_a: [], pi_b: [], pi_c: [] } as unknown,
      publicSignals: ['1', '2']
    }))
  }
}));

vi.mock('circomlibjs', () => ({
  buildPoseidon: vi.fn(async () => {
    const poseidon = (values: bigint[]) => values.reduce((acc, value) => acc + value, 0n);
    (poseidon as unknown as { F: { toString(value: bigint): string } }).F = {
      toString(value: bigint) {
        return value.toString();
      }
    };
    return poseidon;
  })
}));

vi.mock('ethers', () => ({
  JsonRpcProvider: class MockProvider {
    url: string;
    constructor(url: string) {
      this.url = url;
    }
  }
}));

describe('AgentRunner', () => {
  it('registers and executes a tool', async () => {
    const agent = new AgentRunner({ rpcUrl: 'http://localhost:8545' });
    agent.registerTool({
      name: 'echo',
      schema: z.object({ message: z.string() }),
      handler: async (input) => `echo:${input.message}`
    });

    const result = await agent.executeTool('echo', { message: 'hello' });
    expect(result).toBe('echo:hello');
  });

  it('generates a proof and hashes public signals', async () => {
    const agent = new AgentRunner({ rpcUrl: 'http://localhost:8545' });
    const proof = await agent.generateProof({
      circuitInput: { a: 1, b: 2 },
      wasmPath: './artifacts/example.wasm',
      zkeyPath: './artifacts/example.zkey'
    });

    expect(proof.publicSignals).toEqual(['1', '2']);
    expect(proof.commitment).toBe('3');
  });
});
