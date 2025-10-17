import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const thisDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(thisDir, '..');
const buildCommand = process.env.CONTRACTS_BUILD_CMD ?? 'forge build';

console.log(Running "" in );

const result = spawnSync(buildCommand, {
  cwd: projectRoot,
  shell: true,
  stdio: 'inherit'
});

if (result.error) {
  if ((result.error as NodeJS.ErrnoException).code === 'ENOENT') {
    throw new Error('No build tool found. Install Foundry (forge) or set CONTRACTS_BUILD_CMD to your preferred compiler command.');
  }
  throw result.error;
}

if (result.status !== 0) {
  throw new Error(Contract build command exited with code );
}

console.log('Contracts build finished.');
