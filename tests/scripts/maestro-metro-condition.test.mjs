import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('the shared live flow keeps its two-player default for manual runners',()=>{
  const yaml=readFileSync('expo/e2e/authenticated-live-game.yaml','utf8');
  const expression=yaml.match(/\(Number of players\|Numero di giocatori\): \$\{([^}\r\n]+)\}/)?.[1];
  assert.ok(expression);
  assert.equal(runInNewContext(expression,{}),'2');
  assert.equal(runInNewContext(expression,{MAESTRO_PLAYER_COUNT:'2'}),'2');
  assert.equal(runInNewContext(expression,{MAESTRO_PLAYER_COUNT:'4'}),'4');
});

for (const flow of ['authenticated-live-game', 'authenticated-archive']) {
  test(`${flow} opens Metro only for an explicitly populated shell parameter`, () => {
    const yaml = readFileSync(`expo/e2e/${flow}.yaml`, 'utf8');
    const expression = yaml.match(/when:\r?\n\s+true: \$\{([^\r\n]+)\}/)?.[1];
    assert.ok(expression, 'The actual Metro branch must expose a JavaScript condition');
    // Maestro can retain an unevaluated inline alias while evaluating the guard.
    const aliases = { METRO_URL: '${MAESTRO_METRO_URL}' };
    for (const value of ['', undefined, null]) {
      const context = value === undefined ? aliases : { ...aliases, MAESTRO_METRO_URL: value };
      assert.equal(runInNewContext(expression, context), false);
    }
    assert.equal(runInNewContext(expression, {
      ...aliases, MAESTRO_METRO_URL: 'exp://127.0.0.1:8083',
    }), true);
  });
}
