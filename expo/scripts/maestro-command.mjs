import { spawnSync } from 'node:child_process';
import { runProcessCommand } from '../../scripts/qa-command.mjs';

export function runMaestro(args, options = {}) {
  if (process.platform !== 'win32') return spawnSync('maestro', args, options);
  // Windows distributions ship maestro.bat. No credentials are arguments.
  if (args.some((arg) => /["%&|<>^!\r\n]/.test(arg))) throw new Error('Unsupported characters in Maestro command arguments.');
  return spawnSync(`maestro ${args.map((arg) => `"${arg}"`).join(' ')}`, { ...options, shell: true });
}

export async function runMaestroAsync(args, options = {}) {
  if (process.platform !== 'win32') return runProcessCommand('maestro', args, options);
  if (args.some((arg) => /["%&|<>^!\r\n]/.test(arg))) throw new Error('Unsupported characters in Maestro command arguments.');
  return runProcessCommand(`maestro ${args.map((arg) => `"${arg}"`).join(' ')}`, [], { ...options, shell: true });
}
