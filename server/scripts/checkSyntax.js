import { readdir, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';

async function listJavaScriptFiles(directory) {
  const entries = await readdir(directory);
  const files = [];

  for (const entry of entries) {
    if (entry === 'node_modules') continue;
    const fullPath = path.join(directory, entry);
    const details = await stat(fullPath);

    if (details.isDirectory()) {
      files.push(...await listJavaScriptFiles(fullPath));
    } else if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

const files = await listJavaScriptFiles(process.cwd());

await Promise.all(files.map((file) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['--check', file], {
    stdio: 'inherit',
  });
  child.on('error', reject);
  child.on('exit', (code) => {
    if (code === 0) resolve();
    else reject(new Error(`Syntax check failed: ${file}`));
  });
})));
