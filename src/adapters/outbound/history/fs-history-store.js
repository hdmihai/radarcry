import { readdir, readFile, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { writeAtomic } from '../_shared/atomic-write.js';

export function createFsHistoryStore({ root }) {
  const path = (relativePath) => join(root, relativePath);

  return {
    async stat(relativePath) {
      try {
        return await stat(path(relativePath));
      } catch {
        return null;
      }
    },

    async read(relativePath) {
      try {
        return await readFile(path(relativePath), 'utf8');
      } catch {
        return null;
      }
    },

    async write(relativePath, body) {
      await writeAtomic(path(relativePath), body);
    },

    async list(relativeDir) {
      try {
        return await readdir(path(relativeDir));
      } catch {
        return [];
      }
    },

    async remove(relativePath) {
      await unlink(path(relativePath));
    },
  };
}
