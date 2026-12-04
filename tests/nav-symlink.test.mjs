import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readlink, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
test('navigation setup preserves real directories and links only to an available mount', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ipam-nav-test-'));
  try {
    await mkdir(join(root, 'scripts'), { recursive: true });
    await mkdir(join(root, 'templates/_includes/nav'), { recursive: true });
    const script = join(root, 'scripts/setup-nav-symlink.sh');
    const nav = join(root, 'templates/_includes/nav');
    const mount = join(root, 'mounted-nav');

    // Use a private mount path so the check works on any host.
    const source = await readFile(new URL('../scripts/setup-nav-symlink.sh', import.meta.url), 'utf8');
    await writeFile(script, source.replace('NAV_TARGET="/mnt/drupal/nav"', 'NAV_TARGET="$THEME_DIR/mounted-nav"'));

    // A real directory with local content must survive setup.
    const sentinel = join(root, 'templates/_includes/nav/keep');
    await writeFile(sentinel, 'preserve');
    assert.notEqual(spawnSync('sh', [script]).status, 0);
    assert.equal(await readFile(sentinel, 'utf8'), 'preserve');
    await rm(nav, { recursive: true });

    // An old broken link is cleared when the real mount is absent.
    await symlink('old-navigation', nav);
    assert.equal(spawnSync('sh', [script]).status, 0);
    await assert.rejects(readlink(nav), { code: 'ENOENT' });

    // Run setup twice to verify it keeps the same link.
    await mkdir(mount);
    for (let i = 0; i < 2; i++) {
      assert.equal(spawnSync('sh', [script]).status, 0);
      assert.equal(await readlink(nav), mount);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
