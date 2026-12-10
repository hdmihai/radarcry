/**
 * Backtest publisher (outbound adapter for BacktestPublisherPort): writes
 * data/backtest.json atomically. Same atomic-write pattern as fs-snapshot-publisher
 * — mkdir + tmp + rename — so a reader never sees a half-written file.
 *
 * Unlike the snapshot publisher, this one does not validate against a schema
 * (backtest.json has no published schema yet; the shape is owned by build-backtest.js).
 * If the document is missing required top-level fields, it throws, so a broken
 * journal cannot overwrite the last good file.
 */
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const REQUIRED_TOP_LEVEL = ['generatedAt', 'horizon', 'entries', 'family', 'trackRecord'];

export function createFsBacktestPublisher({ outDir, logger = null }) {
  async function writeAtomic(path, body) {
    await mkdir(dirname(path), { recursive: true });
    const tmp = `${path}.tmp-${process.pid}`;
    await writeFile(tmp, body, 'utf8');
    await rename(tmp, path);
  }

  function assertShape(backtest) {
    if (!backtest || typeof backtest !== 'object') throw new Error('backtest missing');
    for (const key of REQUIRED_TOP_LEVEL) {
      if (!(key in backtest)) throw new Error(`backtest.${key} missing`);
    }
    if (!Array.isArray(backtest.entries)) throw new Error('backtest.entries is not an array');
    if (!Array.isArray(backtest.family)) throw new Error('backtest.family is not an array');
  }

  return {
    async publishBacktest(backtest) {
      assertShape(backtest);
      const path = join(outDir, 'backtest.json');
      const body = JSON.stringify(backtest);
      await writeAtomic(path, body);
      logger?.info?.(`backtest published: ${backtest.entries.length} entries, ${backtest.family.length} families`);
      return { path, bytes: body.length };
    },
  };
}
