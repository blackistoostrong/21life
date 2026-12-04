import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runNodeCommand, runProcessCommand } from '../../scripts/qa-command.mjs';
import { createServer } from 'node:http';

for (const code of [0, 7]) {
  test(`QA child command preserves exit code ${code}`, async () => {
    assert.equal(await runNodeCommand(['-e', `process.exit(${code})`], { stdio: 'ignore' }), code);
  });
}
test('QA child wait keeps parent timers and I/O event processing responsive', async () => {
  let parentTimerFired = false;
  const timer = setTimeout(() => { parentTimerFired = true; }, 10);
  try {
    assert.equal(await runNodeCommand(['-e', 'setTimeout(() => process.exit(0), 200)'], { stdio: 'ignore' }), 0);
    assert.equal(parentTimerFired, true);
  } finally { clearTimeout(timer); }
});
test('QA child spawn errors reject rather than reporting a successful command', async () => {
  await assert.rejects(runNodeCommand(['-e', 'process.exit(0)'], {
    cwd: join(tmpdir(), '21life-nonexistent-' + randomUUID()), stdio: 'ignore',
  }), { code: 'ENOENT' });
});

test('external tool waiting allows the parent to answer real HTTP socket traffic', async () => {
  let answered = false;
  const server = createServer((_request, response) => { answered = true; response.end('ready'); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    const worker = `const r=require('node:http').get('http://127.0.0.1:${port}',s=>{s.resume();s.on('end',()=>process.exit(7))});r.on('error',()=>process.exit(8));r.setTimeout(2000,()=>{r.destroy();process.exit(8)});`;
    assert.equal(await runProcessCommand(process.execPath, ['-e', worker], { stdio: 'ignore' }), 7);
    assert.equal(answered, true);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
