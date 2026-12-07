import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectHistory, historyKeySafe, upsertCandles } from '../../src/application/use-cases/collect-history.js';
import { createFsHistoryStore } from '../../src/adapters/outbound/history/fs-history-store.js';

const DAY = 24 * 60 * 60 * 1000;
const T0 = 1_700_000_000_000;

const candle = (t, c) => ({
  t,
  o: c,
  h: c,
  l: c,
  c,
  v: 1,
  closed: true,
});

test('upsertCandles keeps older candles and replaces only the same timestamp', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'upsert-candles-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  const relativePath = 'ohlc/benchmark_btc/1d.json';

  try {
    await upsertCandles({
      historyStore,
      relativePath,
      candles: [candle(T0, 100), candle(T0 + DAY, 110)],
    });

    const merged = await upsertCandles({
      historyStore,
      relativePath,
      candles: [candle(T0 + DAY, 120), candle(T0 + 2 * DAY, 130)],
    });

    assert.deepEqual(merged, [
      candle(T0, 100),
      candle(T0 + DAY, 120),
      candle(T0 + 2 * DAY, 130),
    ]);

    const stored = JSON.parse(
      await readFile(join(dir, 'history', relativePath), 'utf8'),
    );

    assert.equal(stored.length, 3);
    assert.equal(stored[1].c, 120);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('collectHistory preserves history when the provider returns a shorter window', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'collect-history-merge-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  const key = 'cg:test-token';
  const relativePath = `ohlc/${historyKeySafe(key)}/1d.json`;
  const deepData = new Map([[key, { d1: [candle(T0 + 30 * DAY, 2)] }]]);
  const nowMs = T0 + 31 * DAY;

  try {
    await upsertCandles({
      historyStore,
      relativePath,
      candles: [candle(T0, 1)],
    });

    await utimes(
      join(dir, 'history', relativePath),
      new Date(nowMs - DAY - 1),
      new Date(nowMs - DAY - 1),
    );

    const result = await collectHistory({
      deepData,
      targets: [{ key }],
      historyStore,
      nowMs,
    });

    assert.equal(result.written, 1);
    assert.equal(result.skipped, 0);
    assert.equal(result.missing, 0);

    const stored = JSON.parse(
      await readFile(join(dir, 'history', relativePath), 'utf8'),
    );

    assert.deepEqual(stored, [
      candle(T0, 1),
      candle(T0 + 30 * DAY, 2),
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
