import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeDailySnapshot } from '../../src/application/use-cases/daily-snapshot.js';
import { createFsHistoryStore } from '../../src/adapters/outbound/history/fs-history-store.js';

const nowMs = Date.parse('2026-12-05T00:00:00.000Z');

const snapshot = {
  discovery: {
    rows: [
      {
        key: 'cg:test-token',
        market: { marketCap: 141454364, volume24h: 75061004 },
        onchain: { holders: 334870 },
        derivatives: { oiUsd: 52334210, fundingPct8h: -0.03799 },
      },
      {
        key: 'cg:partial-token',
        market: {},
        onchain: {},
        derivatives: {},
      },
    ],
  },
};

test('writeDailySnapshot persists nested market, onchain and derivatives values', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const historyDir = join(dir, 'history');
    const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
    const result = await writeDailySnapshot({ snapshot, historyStore, nowMs });

    assert.equal(result.ok, true);
    assert.equal(result.written, 2);
    assert.equal(result.error, null);

    const path = join(historyDir, 'snapshots', '2026-12-05.json');
    const stored = JSON.parse(await readFile(path, 'utf8'));

    assert.equal(stored.date, '2026-12-05');
    assert.deepEqual(stored.assets['cg:test-token'], {
      mc: 141454364,
      oi: 52334210,
      vol24h: 75061004,
      funding: -0.03799,
      holders: 334870,
    });
    assert.deepEqual(stored.assets['cg:partial-token'], {
      mc: null,
      oi: null,
      vol24h: null,
      funding: null,
      holders: null,
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('writeDailySnapshot removes snapshots older than 365 days', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const snapshotsDir = join(dir, 'history', 'snapshots');
    await mkdir(snapshotsDir, { recursive: true });
    await writeFile(join(snapshotsDir, '2025-12-04.json'), '{}', 'utf8');
    await writeFile(join(snapshotsDir, '2025-12-05.json'), '{}', 'utf8');

    const result = await writeDailySnapshot({ snapshot, historyStore, nowMs });

    assert.equal(result.ok, true);
    assert.equal(result.removed, 1);

    const files = await readdir(snapshotsDir);
    assert.deepEqual(files.sort(), ['2025-12-05.json', '2026-12-05.json']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('writeDailySnapshot fails safely when discovery rows are missing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const result = await writeDailySnapshot({
      snapshot: {},
      historyStore,
      nowMs,
    });

    assert.equal(result.ok, false);
    assert.equal(result.written, 0);
    assert.equal(result.error, 'snapshot.discovery.rows is not an array');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
