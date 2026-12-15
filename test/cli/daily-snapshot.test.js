/**
 * CLI dailySnapshotCommand: writes one PIT snapshot per run.
 * Covers the happy path (writes file to history/snapshots/<date>/), the missing
 * latest.json graceful skip, and the CRI_OUT_DIR env fallback.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dailySnapshotCommand } from '../../src/main.js';

const SNAPSHOT = {
  discovery: {
    rows: [{
      key: 'cg:test-token',
      market: { price: 1, marketCap: 100, volume24h: 50 },
      onchain: { holders: 10 },
      derivatives: { oiUsd: 20, fundingPct8h: 0.01 },
    }],
  },
};

test('writes snapshot when latest.json exists', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-ds-'));
  try {
    await writeFile(join(dir, 'latest.json'), JSON.stringify(SNAPSHOT));
    assert.equal(await dailySnapshotCommand({ out: dir }), 0);
    const days = await readdir(join(dir, 'history', 'snapshots'));
    assert.equal(days.length, 1, 'one day directory written');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('missing latest.json skips cleanly', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-ds-'));
  try {
    assert.equal(await dailySnapshotCommand({ out: dir }), 0);
    let snaps = [];
    try { snaps = await readdir(join(dir, 'history', 'snapshots')); } catch { /* dir may not exist */ }
    assert.equal(snaps.length, 0, 'no snapshot directory written');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('CRI_OUT_DIR env used as fallback', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-ds-'));
  const prev = process.env.CRI_OUT_DIR;
  try {
    process.env.CRI_OUT_DIR = dir;
    await writeFile(join(dir, 'latest.json'), JSON.stringify(SNAPSHOT));
    assert.equal(await dailySnapshotCommand({}), 0);
    const days = await readdir(join(dir, 'history', 'snapshots'));
    assert.equal(days.length, 1);
  } finally {
    if (prev === undefined) delete process.env.CRI_OUT_DIR;
    else process.env.CRI_OUT_DIR = prev;
    await rm(dir, { recursive: true, force: true });
  }
});
