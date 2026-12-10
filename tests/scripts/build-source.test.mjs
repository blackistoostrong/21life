import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import buildSource from '../../scripts/build-source.cjs';
const { resolveBuildCommit } = buildSource;
const actual = 'a'.repeat(40), stale = 'b'.repeat(40);

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'build-source-'));
  mkdirSync(join(root, '.git/refs/heads'), { recursive: true });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
test('Docker HEAD/refs override stale configured commit without Git config or objects', t => {
  const root = fixture(t);
  writeFileSync(join(root, '.git/HEAD'), 'ref: refs/heads/main\n');
  writeFileSync(join(root, '.git/refs/heads/main'), actual + '\n');
  assert.equal(resolveBuildCommit(root, { GIT_COMMIT_SHA: stale }), actual);
});
test('detached and packed refs identify the actual build', t => {
  const root = fixture(t);
  writeFileSync(join(root, '.git/HEAD'), actual);
  assert.equal(resolveBuildCommit(root, {}), actual);
  writeFileSync(join(root, '.git/HEAD'), 'ref: refs/heads/main\n');
  writeFileSync(join(root, '.git/packed-refs'), actual + ' refs/heads/main\n');
  assert.equal(resolveBuildCommit(root, {}), actual);
});
test('worktree uses its common refs; archive builds validate explicit provenance', t => {
  const root = fixture(t);
  mkdirSync(join(root, 'worktree'));
  writeFileSync(join(root, 'worktree/.git'), 'gitdir: ../.git\n');
  writeFileSync(join(root, '.git/HEAD'), actual);
  assert.equal(resolveBuildCommit(join(root, 'worktree'), { GIT_COMMIT_SHA: stale }), actual);
  assert.equal(resolveBuildCommit(join(root, 'archive'), { GIT_COMMIT_SHA: stale }), stale);
  assert.equal(resolveBuildCommit(join(root, 'archive'), { GIT_COMMIT_SHA: 'label' }), 'unknown');
});
