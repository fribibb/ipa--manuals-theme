import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { findConflictCopies } from '../scripts/check-conflict-copies.mjs';

test('conflict guard checks ignored dependencies and Git metadata without following symlinks', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'ipa-conflict-guard-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  // Include ignored dependencies and Git internals to exercise the full scan.
  for (const directory of ['.git', 'vendor', 'node_modules', 'folder', 'folder 2']) {
    await mkdir(join(root, directory));
  }
  for (const file of [
    '.git/index',
    '.git/index 2',
    'vendor/help.php',
    'vendor/help 2.php',
    'node_modules/core.libraries.yml',
    'node_modules/core 12.libraries.yml',
    'Report 2026.pdf',
  ]) {
    await writeFile(join(root, file), 'fixture');
  }

  // A symlink loop and numbered symlink must stay outside the scan.
  await symlink(root, join(root, 'loop'));
  await symlink('vendor/help.php', join(root, 'link'));
  await symlink('vendor/help.php', join(root, 'link 2'));
  assert.deepEqual(await findConflictCopies(root), [
    '.git/index 2',
    'folder 2',
    'link 2',
    'node_modules/core 12.libraries.yml',
    'vendor/help 2.php',
  ]);
  const script = fileURLToPath(new URL('../scripts/check-conflict-copies.mjs', import.meta.url));
  const failed = spawnSync(process.execPath, [script, root], {
    encoding: 'utf8',
  });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /5 possible numbered cloud conflict copies/);

  // Remove the copies and check that the command now succeeds.
  for (const copy of await findConflictCopies(root)) {
    await rm(join(root, copy), { recursive: true });
  }
  assert.deepEqual(await findConflictCopies(root), []);
  const passed = spawnSync(process.execPath, [script, root], {
    encoding: 'utf8',
  });
  assert.equal(passed.status, 0);
});
