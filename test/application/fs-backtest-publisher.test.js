/**
 * fs-backtest-publisher: writes data/backtest.json atomically with a small shape guard.
 * Tested with a real tmp directory — no fs mocking, so the atomic write path
 * (mkdir + tmp + rename) is exercised end to end.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFsBacktestPublisher } from '../../src/adapters/outbound/publishing/fs-backtest-publisher.js';

const NOW = '2026-12-10T00:00:00.000Z';

const backtest = (overrides = {}) => ({
  generatedAt: NOW,
  horizon: 14,
  entries: [],
  family: [],
  trackRecord: { total: 0, horizons: {} },
  ...overrides,
});

async function withTmp(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'backtest-pub-'));
  try { return await fn(dir); } finally { await rm(dir, { recursive: true, force: true }); }
}

test('publishBacktest writes a valid file atomically', async () => {
  await withTmp(async (dir) => {
    const pub = createFsBacktestPublisher({ outDir: dir });
    const doc = backtest();
    const r = await pub.publishBacktest(doc);

    assert.ok(r.path.endsWith('backtest.json'));
    assert.ok(r.bytes > 0);

    const onDisk = JSON.parse(await readFile(r.path, 'utf8'));
    assert.equal(onDisk.generatedAt, NOW);
    assert.equal(onDisk.horizon, 14);

    const s = await stat(r.path);
    assert.ok(s.isFile());
  });
});

test('publishBacktest rejects a document missing required fields', async () => {
  await withTmp(async (dir) => {
    const pub = createFsBacktestPublisher({ outDir: dir });
    await assert.rejects(
      () => pub.publishBacktest({ generatedAt: NOW, horizon: 14 }),
      /entries missing|family missing|trackRecord missing/,
    );
  });
});

test('publishBacktest rejects a non-array entries field', async () => {
  await withTmp(async (dir) => {
    const pub = createFsBacktestPublisher({ outDir: dir });
    await assert.rejects(
      () => pub.publishBacktest(backtest({ entries: 'nope' })),
      /entries is not an array/,
    );
  });
});

test('publishBacktest overwrites a previous file cleanly (no .tmp left)', async () => {
  await withTmp(async (dir) => {
    const pub = createFsBacktestPublisher({ outDir: dir });
    await pub.publishBacktest(backtest({ generatedAt: '2026-12-09T00:00:00.000Z' }));
    const r = await pub.publishBacktest(backtest({ generatedAt: '2026-12-10T00:00:00.000Z' }));
    const onDisk = JSON.parse(await readFile(r.path, 'utf8'));
    assert.equal(onDisk.generatedAt, '2026-12-10T00:00:00.000Z');
    // No leftover tmp file
    const { readdir } = await import('node:fs/promises');
    const files = await readdir(dir);
    assert.ok(!files.some((f) => f.includes('.tmp-')), 'no tmp file left behind');
  });
});
