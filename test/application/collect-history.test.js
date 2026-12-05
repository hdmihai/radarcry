import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectHistory, historyKeySafe } from '../../src/application/use-cases/collect-history.js';
import { createFsHistoryStore } from '../../src/adapters/outbound/history/fs-history-store.js';

const candles = [
  { t: 1698883200000, o: 1, h: 2, l: 0.5, c: 1.5, v: 100, closed: true },
  { t: 1698969600000, o: 1.5, h: 2.5, l: 1.25, c: 2, v: 150, closed: true },
];

test('collectHistory persists normalized daily candles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'collect-history-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const deepData = new Map([['cg:test-token', { d1: candles }]]);
    const result = await collectHistory({
      deepData,
      targets: [{ key: 'cg:test-token' }],
      historyStore,
      nowMs: 1_700_000_000_000,
    });

    assert.equal(result.written, 1);
    assert.equal(result.skipped, 0);
    assert.equal(result.missing, 0);

    const path = join(dir, 'history', 'ohlc', historyKeySafe('cg:test-token'), '1d.json');
    const stored = JSON.parse(await readFile(path, 'utf8'));
    assert.deepEqual(stored, candles);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('collectHistory skips a file generated less than 24 hours ago', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'collect-history-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const historyDir = join(dir, 'history');
    const deepData = new Map([['cg:test-token', { d1: candles }]]);
    const targets = [{ key: 'cg:test-token' }];
    const nowMs = 1_700_000_000_000;

    await collectHistory({ deepData, targets, historyStore, nowMs });
    const path = join(historyDir, 'ohlc', historyKeySafe('cg:test-token'), '1d.json');
    await utimes(path, new Date(nowMs), new Date(nowMs));

    const result = await collectHistory({ deepData, targets, historyStore, nowMs });
    assert.equal(result.written, 0);
    assert.equal(result.skipped, 1);
    assert.equal(result.missing, 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('collectHistory counts assets without daily candles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'collect-history-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const deepData = new Map([['cg:no-candles', {}]]);
    const result = await collectHistory({
      deepData,
      targets: [{ key: 'cg:no-candles' }],
      historyStore,
      nowMs: 1_700_000_000_000,
    });

    assert.equal(result.written, 0);
    assert.equal(result.skipped, 0);
    assert.equal(result.missing, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
