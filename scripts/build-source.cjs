const { readFileSync, realpathSync } = require('node:fs');
const { resolve } = require('node:path');

// Docker receives only HEAD and refs, never Git config, credentials or objects.
function readGitCommit(root) {
  try {
    let git = resolve(root, '.git');
    const pointer = (() => { try { return readFileSync(git, 'utf8'); } catch { return ''; } })();
    if (pointer.startsWith('gitdir: ')) git = realpathSync(resolve(root, pointer.slice(8).trim()));
    const head = readFileSync(resolve(git, 'HEAD'), 'utf8').trim();
    if (/^[a-f0-9]{40}$/.test(head)) return head;
    if (!/^ref: refs\/heads\/[a-zA-Z0-9_./-]+$/.test(head) || head.includes('..')) return null;
    const ref = head.slice(5);
    let common = git;
    try { common = resolve(git, readFileSync(resolve(git, 'commondir'), 'utf8').trim()); } catch {}
    try {
      const value = readFileSync(resolve(common, ref), 'utf8').trim();
      if (/^[a-f0-9]{40}$/.test(value)) return value;
    } catch {}
    const packed = readFileSync(resolve(common, 'packed-refs'), 'utf8').split(/\r?\n/);
    return packed.find(line => line.endsWith(' ' + ref) && /^[a-f0-9]{40} /.test(line))?.slice(0, 40) ?? null;
  } catch { return null; }
}

function resolveBuildCommit(root = resolve(__dirname, '..'), env = process.env) {
  const actual = readGitCommit(root);
  if (actual) return actual;
  // Source archives / CI may supply provenance explicitly; never accept an
  // arbitrary runtime value such as a short label or a malformed SHA.
  const supplied = env.GIT_COMMIT_SHA;
  return /^[a-f0-9]{40}$/.test(supplied ?? '') ? supplied : 'unknown';
}

module.exports = { readGitCommit, resolveBuildCommit };
