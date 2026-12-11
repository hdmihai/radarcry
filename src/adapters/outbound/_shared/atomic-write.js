/**
 * Atomic write: write to a temp file next to the target, then rename.
 * A reader never sees a half-written file, and the rename is atomic on
 * POSIX so concurrent writers cannot interleave.
 *
 * Shared by fs-snapshot-publisher, fs-backtest-publisher, fs-history-store.
 * The three copies were identical; extracting removes the risk that a fix
 * (fsync, different tmp prefix, retry on EEXIST) lands in one and not the
 * others.
 */
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function writeAtomic(path, body) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, path);
}
