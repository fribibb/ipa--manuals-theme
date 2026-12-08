import { lstat, readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Scans a directory for possible cloud-sync conflict copies.
 *
 * Lists numbered entries with an unnumbered sibling using relative paths.
 * Includes ignored files and Git metadata without following directory symlinks.
 */
export async function findConflictCopies(root) {
  const conflicts = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      const match = /^(.*?) ([1-9]\d*)(\..*)?$/.exec(entry.name);
      if (match) {
        // A report named with a year may have no unnumbered counterpart.
        const original = join(directory, match[1] + (match[3] ?? ''));
        try {
          await lstat(original);
          conflicts.push(relative(root, path));
        } catch (error) {
          if (error.code !== 'ENOENT') {
            throw error;
          }
        }
      }

      // Do not follow mounted navigation, uploads or other symlink targets.
      if (entry.isDirectory()) {
        await visit(path);
      }
    }
  }
  await visit(root);
  return conflicts.sort();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url)));
  const conflicts = await findConflictCopies(root);
  if (conflicts.length) {
    console.error(
      `${conflicts.length} possible numbered cloud conflict copies found:\n${conflicts.slice(0, 20).join('\n')}\nReview these copies before continuing.`,
    );
    process.exitCode = 1;
  } else {
    console.log('No numbered conflict copies found.');
  }
}
