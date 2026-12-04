import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMigrationManifest } from '../../scripts/build-migration-manifest.mjs';
import { assertNativeCiSource } from '../../scripts/native-ci-source.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'native-ci-source-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  mkdirSync(join(root, 'supabase/migrations'), { recursive: true });
  mkdirSync(join(root, 'lib'));
  const name = '20260101000000_example.sql';
  const manifest = bytes => `${JSON.stringify(createMigrationManifest([{ name, bytes: Buffer.from(bytes) }]), null, 2)}\n`;
  writeFileSync(join(root, '.gitattributes'), '*.sql text eol=crlf\n');
  writeFileSync(join(root, 'supabase/migrations', name), 'SELECT 1;\r\n');
  writeFileSync(join(root, 'lib/migration-manifest.json'), manifest('SELECT 1;\n'));
  writeFileSync(join(root, 'source.js'), 'export const value = 1;\n');
  git('init', '--quiet');
  git('config', 'core.autocrlf', 'false');
  git('add', '.');
  git('-c', 'user.name=Native CI test', '-c', 'user.email=ci@example.com', 'commit', '--quiet', '-m', 'fixture');
  const sha = git('rev-parse', 'HEAD').trim();
  writeFileSync(join(root, 'lib/migration-manifest.json'), manifest('SELECT 1;\r\n'));
  return { root, sha, git, name };
}

test('accepts only the exact regenerated manifest for checkout bytes', t => {
  const { root, sha, git } = fixture(t);
  assert.match(git('diff', '--name-only'), /migration-manifest\.json/);
  assert.equal(assertNativeCiSource(root, sha), sha);
});

test('rejects manifest tampering and a different or missing source SHA', t => {
  const { root, sha } = fixture(t);
  assert.throws(() => assertNativeCiSource(root, '0'.repeat(40)), /SHA mismatch/);
  assert.throws(() => assertNativeCiSource(root, undefined), /SHA mismatch/);
  writeFileSync(join(root, 'lib/migration-manifest.json'), '{"migrations":[]}\n');
  assert.throws(() => assertNativeCiSource(root, sha), /manifest mismatch/);
});

test('rejects other tracked changes, including staged changes and changed SQL', t => {
  const { root, sha, git, name } = fixture(t);
  writeFileSync(join(root, 'source.js'), 'export const value = 2;\n');
  assert.throws(() => assertNativeCiSource(root, sha));
  git('add', 'source.js');
  assert.throws(() => assertNativeCiSource(root, sha));
  git('restore', '--source=HEAD', '--staged', '--worktree', 'source.js');
  writeFileSync(join(root, 'supabase/migrations', name), 'SELECT 2;\r\n');
  assert.throws(() => assertNativeCiSource(root, sha));
});
