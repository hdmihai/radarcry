import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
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
        market: { price: 1, marketCap: 141454364, volume24h: 75061004 },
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

test('writeDailySnapshot persists price, market, onchain and derivatives per run', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const historyDir = join(dir, 'history');
    const result = await writeDailySnapshot({ snapshot, historyStore, nowMs });

    assert.equal(result.ok, true);
    assert.equal(result.written, 2);
    assert.equal(result.error, null);

    const path = join(historyDir, 'snapshots', '2026-12-05', '20261205T000000.json');
    const stored = JSON.parse(await readFile(path, 'utf8'));

    assert.equal(stored.date, '2026-12-05');
    assert.equal(stored.runId, '20261205T000000');
    assert.deepEqual(stored.assets['cg:test-token'], {
      price: 1,
      mc: 141454364,
      oi: 52334210,
      vol24h: 75061004,
      funding: -0.03799,
      holders: 334870,
    });
    assert.deepEqual(stored.assets['cg:partial-token'], {
      price: null,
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

test('two runs on the same day write two separate PIT files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const run1Ms = Date.parse('2026-12-05T08:00:00.000Z');
    const run2Ms = Date.parse('2026-12-05T20:00:00.000Z');
    const snap1 = { ...snapshot, meta: { runId: 'run-a' } };
    const snap2 = { ...snapshot, meta: { runId: 'run-b' } };

    const r1 = await writeDailySnapshot({ snapshot: snap1, historyStore, nowMs: run1Ms });
    const r2 = await writeDailySnapshot({ snapshot: snap2, historyStore, nowMs: run2Ms });

    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);

    const runs = await readdir(join(dir, 'history', 'snapshots', '2026-12-05'));
    assert.deepEqual(runs.sort(), ['run-a.json', 'run-b.json']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('writeDailySnapshot removes both legacy flat files and per-run directories older than 365 days', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-snapshot-'));
  const historyStore = createFsHistoryStore({ root: join(dir, 'history') });
  try {
    const snapshotsDir = join(dir, 'history', 'snapshots');
    await mkdir(snapshotsDir, { recursive: true });

    // Legacy flat format (pre-upgrade), old → must be removed.
    await writeFile(join(snapshotsDir, '2025-12-04.json'), '{}', 'utf8');
    // Legacy flat format, recent → must be kept.
    await writeFile(join(snapshotsDir, '2025-12-05.json'), '{}', 'utf8');
    // New per-run format, old → must be removed.
    await mkdir(join(snapshotsDir, '2025-12-04'), { recursive: true });
    await writeFile(join(snapshotsDir, '2025-12-04', 'old-run.json'), '{}', 'utf8');

    const result = await writeDailySnapshot({ snapshot, historyStore, nowMs });

    assert.equal(result.ok, true);
    assert.equal(result.removed, 2, 'one legacy flat file + one directory entry');

    const legacyOld = join(snapshotsDir, '2025-12-04.json');
    const legacyRecent = join(snapshotsDir, '2025-12-05.json');
    const dirOldFile = join(snapshotsDir, '2025-12-04', 'old-run.json');
    const newFile = join(snapshotsDir, '2026-12-05', '20261205T000000.json');

    await assert.rejects(stat(legacyOld), /ENOENT/);
    await assert.rejects(stat(dirOldFile), /ENOENT/);
    assert.ok((await stat(legacyRecent)).isFile());
    assert.ok((await stat(newFile)).isFile());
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
