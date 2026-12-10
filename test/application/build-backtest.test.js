/**
 * build-backtest (Faza 8b): pure function that turns journal.entries into the
 * public backtest document. Same shape familyPerformance/trackRecord already
 * return, so the dashboard can render both with one vocabulary.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBacktest } from '../../src/application/use-cases/build-backtest.js';

const NOW = Date.parse('2026-12-10T00:00:00Z');

const entry = (overrides = {}) => ({
  id: 'cg:test@2026-12-01T00',
  key: 'cg:test',
  symbol: 'TEST',
  openedAtMs: Date.parse('2026-12-01T00:00:00Z'),
  entryPrice: 1,
  families: ['FLOW'],
  outcomes: {
    7: { returnPct: 5, alphaPct: 3, win: false, at: '2026-12-08T00:00:00Z' },
    14: { returnPct: 20, alphaPct: 15, win: true, at: '2026-12-15T00:00:00Z' },
  },
  closed: false,
  ...overrides,
});

test('buildBacktest with empty entries returns empty shape', () => {
  const r = buildBacktest({ entries: [], nowMs: NOW });
  assert.equal(r.generatedAt, new Date(NOW).toISOString());
  assert.equal(r.horizon, 14);
  assert.deepEqual(r.entries, []);
  assert.deepEqual(r.family, []);
  assert.equal(r.trackRecord.total, 0);
  assert.ok(r.trackRecord.horizons);
  assert.ok(r.trackRecord.horizons[14]);
});

test('buildBacktest with one entry populates family + trackRecord', () => {
  const r = buildBacktest({ entries: [entry()], nowMs: NOW });
  assert.equal(r.entries.length, 1);
  assert.equal(r.family.length, 1);
  assert.equal(r.family[0].family, 'FLOW');
  assert.equal(r.family[0].n, 1);
  assert.equal(r.trackRecord.total, 1);
  assert.equal(r.trackRecord.horizons[14].n, 1);
  assert.equal(r.trackRecord.horizons[14].wins, 1);
});

test('buildBacktest with btcCandles triggers backfill on missing alpha', () => {
  const noAlpha = entry({
    outcomes: {
      7: { returnPct: 5, alphaPct: null, win: false, at: '2026-12-08T00:00:00Z' },
    },
  });
  const btc = [
    { t: Date.parse('2026-12-01T00:00:00Z'), c: 100, closed: true },
    { t: Date.parse('2026-12-08T00:00:00Z'), c: 102, closed: true },
  ];
  const r = buildBacktest({ entries: [noAlpha], btcCandles: btc, nowMs: NOW });
  const o7 = r.entries[0].outcomes[7];
  assert.ok(Number.isFinite(o7.alphaPct), 'alphaPct should be backfilled');
  assert.equal(o7.alphaPct, 3); // 5 - 2
});

test('buildBacktest with btcCandles null does not crash', () => {
  const r = buildBacktest({ entries: [entry()], btcCandles: null, nowMs: NOW });
  assert.equal(r.entries.length, 1);
});

test('buildBacktest rejects non-array entries', () => {
  assert.throws(() => buildBacktest({ entries: 'oops', nowMs: NOW }), TypeError);
  assert.throws(() => buildBacktest({ entries: null, nowMs: NOW }), TypeError);
});

test('buildBacktest rejects invalid nowMs', () => {
  assert.throws(() => buildBacktest({ entries: [], nowMs: NaN }), TypeError);
  assert.throws(() => buildBacktest({ entries: [], nowMs: 'today' }), TypeError);
});

test('buildBacktest rejects unsupported horizon', () => {
  assert.throws(() => buildBacktest({ entries: [], nowMs: NOW, horizon: 99 }), TypeError);
});
