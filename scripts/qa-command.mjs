import { spawn } from 'node:child_process';

/** Await Node tools without starving HTTP socket and cancellation events in the parent. */
export function runNodeCommand(args, options = {}) {
  return runProcessCommand(process.execPath, args, options);
}

/** External tools must also leave the parent's HTTP sockets and timers responsive. */
export function runProcessCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', windowsHide: true, ...options });
    child.once('error', reject);
    child.once('close', (code) => resolve(code ?? 1));
  });
}
