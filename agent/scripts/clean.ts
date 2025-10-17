import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const thisDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(thisDir, '..');

rmSync(resolve(projectRoot, 'dist'), { recursive: true, force: true });
console.log('Removed dist directory');
