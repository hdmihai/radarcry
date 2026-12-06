import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HORIZONS,
  maturityPrice,
  openEntry,
  qualifiesForCohort,
  scoreEntries,
  trackRecord,
} from '../../src/domain/backtest/journal.js';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-06-15T00:00:00.000Z');

const asset = {
  key: 'k1',
  symbol: 'AAA',
  name: 'Alpha',
  market: { price: 1, marketCap: 10_000_000 },
};

const verdict = { stage: 2, opportunity: 88, risk: 30, confidence: 80 };
const changed = {
  earliness: 80,
  changes: [{ key: 'VOLUME_EXPANSION' }],
  families: ['FLOW', 'HOLDERS'],
};
const risk = { score: 30, top: [{ key: 'LOW_FLOAT' }] };

test('maturityPrice returns the last closed candle at or before maturity', () => {
  const candles = [
    { t: T0, c: 1, closed: true },
    { t: T0 + 6 * DAY, c: 1.2, closed: true },
    { t: T0 + 8 * DAY, c: 2, closed: true },
  ];

  assert.equal(maturityPrice(candles, T0 + 7 * DAY), 1.2);
  assert.equal(maturityPrice(candles, T0), 1);
  assert.equal(maturityPrice(candles, T0 - DAY), null);
  assert.equal(maturityPrice(null, T0), null);
});

test('scoreEntries scores the 7-day horizon from PIT OHLC and aligned BTC alpha', () => {
  const entry = openEntry({
    asset,
    verdict,
    changed,
    risk,
    nowMs: T0,
  });

  const assetCandles = [
    { t: T0, o: 1, h: 1, l: 1, c: 1, v: 1, closed: true },
    { t: T0 + 7 * DAY, o: 1, h: 2, l: 1, c: 1.4, v: 1, closed: true },
  ];
  const btcCandles = [
    { t: T0, o: 100, h: 100, l: 100, c: 100, v: 1, closed: true },
    { t: T0 + 7 * DAY, o: 100, h: 110, l: 100, c: 110, v: 1, closed: true },
  ];

  const scored = scoreEntries({
    entries: [entry],
    candlesByKey: new Map([['k1', assetCandles]]),
    btcCandles,
    nowMs: T0 + 7 * DAY,
  });

  const outcome = scored[0].outcomes[7];
  assert.equal(outcome.priceAt, 1.4);
  assert.equal(outcome.returnPct, 40);
  assert.equal(outcome.benchmarkPct, 10);
  assert.equal(outcome.alphaPct, 30);
  assert.equal(outcome.win, true);
  assert.equal(scored[0].closed, false);
});

test('scoreEntries does not use a future candle before maturity', () => {
  const entry = openEntry({
    asset,
    verdict,
    changed,
    risk,
    nowMs: T0,
  });

  const candles = [
    { t: T0, c: 1, closed: true },
    { t: T0 + 8 * DAY, c: 5, closed: true },
  ];

  const scored = scoreEntries({
    entries: [entry],
    candlesByKey: new Map([['k1', candles]]),
    nowMs: T0 + 7 * DAY,
  });

  assert.equal(scored[0].outcomes[7].priceAt, 1);
  assert.equal(scored[0].outcomes[7].returnPct, 0);
  assert.equal(scored[0].outcomes[7].win, false);
});

test('a missing maturity price is not counted as a loss', () => {
  const entry = openEntry({
    asset,
    verdict,
    changed,
    risk,
    nowMs: T0,
  });

  const scored = scoreEntries({
    entries: [entry],
    candlesByKey: new Map(),
    priceByKey: new Map(),
    nowMs: T0 + 7 * DAY,
  });

  assert.equal(scored[0].outcomes[7].returnPct, null);
  assert.equal(scored[0].outcomes[7].win, null);
});

test('trackRecord keeps small samples insufficient and exposes Wilson intervals', () => {
  const base = {
    key: 'k',
    symbol: 'A',
    openedAtMs: T0 - 40 * DAY,
    entryPrice: 1,
    families: ['FLOW'],
    outcomes: {},
  };

  const entries = [
    { ...base, key: 'a', outcomes: { 7: { returnPct: 30, win: true } } },
    { ...base, key: 'b', outcomes: { 7: { returnPct: -5, win: false } } },
    { ...base, key: 'c', outcomes: { 7: { returnPct: 15, win: true } } },
  ];

  const record = trackRecord(entries, { nowMs: T0 });
  const h7 = record.horizons[7];

  assert.deepEqual(Object.keys(record.horizons).map(Number), HORIZONS);
  assert.equal(h7.n, 3);
  assert.equal(h7.wins, 2);
  assert.ok(h7.ci95.low < h7.winRate && h7.winRate < h7.ci95.high);
  assert.equal(h7.sufficient, false);
});

test('the cohort rule remains strict', () => {
  assert.equal(qualifiesForCohort({ stage: 2, opportunity: 85, risk: 40 }), true);
  assert.equal(qualifiesForCohort({ stage: 2, opportunity: 80, risk: 40 }), false);
  assert.equal(qualifiesForCohort({ stage: 2, opportunity: 85, risk: 60 }), false);
  assert.equal(qualifiesForCohort({ stage: 3, opportunity: 95, risk: 10 }), false);
  assert.equal(qualifiesForCohort(null), false);
});
