import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createMigrationManifest } from './build-migration-manifest.mjs';

export function assertNativeCiSource(root, expectedSha) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const sha = git('rev-parse', 'HEAD').trim();
  if (!expectedSha || sha !== expectedSha) throw Error('Native CI source SHA mismatch');
  // The normal web build regenerates this artifact from exact checkout bytes.
  // Git can normalize SQL line endings, so the tracked manifest is not portable.
  git('diff', 'HEAD', '--exit-code', '--', '.', ':(exclude)lib/migration-manifest.json');
  const directory = resolve(root, 'supabase/migrations');
  const files = readdirSync(directory).filter(name => /^\d{14}_.+\.sql$/i.test(name))
    .map(name => ({ name, bytes: readFileSync(resolve(directory, name)) }));
  if (!files.length) throw Error('Native CI migration source is empty');
  const expected = `${JSON.stringify(createMigrationManifest(files), null, 2)}\n`;
  if (readFileSync(resolve(root, 'lib/migration-manifest.json'), 'utf8') !== expected) {
    throw Error('Native CI generated migration manifest mismatch');
  }
  return sha;
}
