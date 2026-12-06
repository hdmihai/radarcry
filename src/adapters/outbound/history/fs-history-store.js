import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

async function writeAtomic(path, body) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, path);
}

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
