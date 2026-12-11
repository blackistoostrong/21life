import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

test('website CSP follows HTML script and attribute semantics', () => {
  const temporary = mkdtempSync(join(tmpdir(), '21life-site-csp-'));
  try {
    const fixture = join(temporary, 'website');
    cpSync(join(repository, 'website'), fixture, { recursive: true });
    const inline = 'window.__cspCaseProbe = "inline";';
    const spaced = '// CRLF normalization\r\nwindow.__cspSpaceProbe = true;\r\n';
    const commented = 'window.__cspComment = true;';
    const externalBody = 'window.__cspExternalBody = "must not be allowlisted";';
    const page = '<!doctype html><html><head><ScRiPt data-src="/not-external" data-probe="a>b">' + inline + '</sCrIpT><script>' + spaced + '</script ><SCRIPT SrC="/external.js">' + externalBody + '</SCRIPT><!-- <script>' + commented + '</script> --></head><body></body></html>';
    writeFileSync(join(fixture, 'dist/404.html'), page);
    execFileSync(process.execPath, [join(repository, 'website/build.mjs'), join(fixture, 'dist')], { cwd: temporary, stdio: 'pipe', windowsHide: true });
    const hash = value => "'sha256-" + createHash('sha256').update(value).digest('base64') + "'";
    for (const file of ['nginx.conf', 'dist/_headers']) {
      const policy = readFileSync(join(fixture, file), 'utf8');
      assert(policy.includes(hash(inline)), file + ' must permit the real inline script');
      assert(policy.includes(hash(spaced.replace(/\r\n/g, '\n'))), file + ' must handle closing whitespace and normalized newlines');
      assert(!policy.includes(hash(commented)), file + ' must ignore commented script markup');
      assert(!policy.includes(hash(externalBody)), file + ' must not permit an external script body');
    }
  } finally {
    const actual = realpathSync(temporary);
    assert.equal(dirname(actual), realpathSync(tmpdir()));
    assert(basename(actual).startsWith('21life-site-csp-'));
    rmSync(actual, { recursive: true, force: true });
  }
});
