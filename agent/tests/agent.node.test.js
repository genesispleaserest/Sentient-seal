import test from 'node:test';
import assert from 'node:assert/strict';

// Use compiled output to avoid TS transform/Vite/Vitest toolchain
import { AgentRunner } from '../dist/index.js';
import { z } from 'zod';

test('AgentRunner registers and executes a tool (node test)', async () => {
  const agent = new AgentRunner({ rpcUrl: 'http://localhost:8545' });
  agent.registerTool({
    name: 'echo',
    schema: z.object({ message: z.string() }),
    handler: async (input) => `echo:${input.message}`
  });

  const result = await agent.executeTool('echo', { message: 'hello' });
  assert.equal(result, 'echo:hello');
});

