import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const thisDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(thisDir, '..');

for (const dir of ['out', 'cache', 'artifacts']) {
  const target = resolve(projectRoot, dir);
  rmSync(target, { recursive: true, force: true });
  console.log(Removed );
}
