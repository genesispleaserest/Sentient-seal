import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const thisDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(thisDir, '..');
const circuitPath = resolve(projectRoot, 'src', 'example.circom');
const artifactsDir = resolve(projectRoot, 'artifacts');

mkdirSync(artifactsDir, { recursive: true });

const result = spawnSync('circom', [
  circuitPath,
  '--wasm',
  '--r1cs',
  '--json',
  '--output',
  artifactsDir
], {
  stdio: 'inherit'
});

if (result.error) {
  if ((result.error as NodeJS.ErrnoException).code === 'ENOENT') {
    throw new Error('circom binary not found in PATH. Install circom or update the build script to point to your compiler.');
  }
  throw result.error;
}

if (result.status !== 0) {
  throw new Error(circom exited with code );
}

console.log('Circuit compiled successfully into', artifactsDir);
