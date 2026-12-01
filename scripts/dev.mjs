import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const viteBin = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const procs = [
  spawn(process.execPath, ['server.mjs'], { stdio: 'inherit' }),
  existsSync(viteBin)
    ? spawn(process.execPath, [viteBin], { stdio: 'inherit' })
    : spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite'], { stdio: 'inherit', shell: true }),
];

const stop = (code = 0) => {
  for (const p of procs) if (!p.killed) p.kill();
  process.exit(code);
};

for (const p of procs) {
  p.on('exit', (code) => {
    if (code && code !== 0) stop(code);
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
