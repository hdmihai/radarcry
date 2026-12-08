import test from 'node:test';
import assert from 'node:assert/strict';

import {
  backfillBenchmarkOutcomes,
} from '../../src/domain/backtest/journal.js';

const btcCandles = [
  { t: 1_000, o: 100, h: 110, l: 90, c: 100, v: 1, closed: true },
  { t: 2_000, o: 100, h: 110, l: 90, c: 120, v: 1, closed: true },
  { t: 3_000, o: 120, h: 130, l: 110, c: 120, v: 1, closed: true },
  { t: 4_000, o: 120, h: 130, l: 110, c: 150, v: 1, closed: true },
];

const baseEntry = {
  id: 'test-entry',
  key: 'test-key',
  symbol: 'TEST',
  openedAtMs: 1_000,
  entryPrice: 100,
  outcomes: {
    14: {
      at: '2026-01-01T00:00:00.000Z',
      priceAt: 110,
      returnPct: 10,
      benchmarkPct: null,
      alphaPct: null,
      win: false,
      daysLate: 0,
    },
  },
  closed: false,
};

test('backfill populates only missing benchmark and alpha fields', () => {
  const [entry] = backfillBenchmarkOutcomes([structuredClone(baseEntry)], btcCandles);
  const outcome = entry.outcomes[14];

  assert.equal(outcome.benchmarkPct, 50);
  assert.equal(outcome.alphaPct, -40);
  assert.equal(outcome.returnPct, 10);
  assert.equal(outcome.win, false);
  assert.equal(outcome.priceAt, 110);
  assert.equal(entry.entryPrice, 100);
  assert.equal(entry.openedAtMs, 1_000);
  assert.equal(Object.keys(entry.outcomes).length, 1);
});

test('backfill leaves already populated alpha untouched', () => {
  const entry = structuredClone(baseEntry);
  entry.outcomes[14].benchmarkPct = 5;
  entry.outcomes[14].alphaPct = 5;

  const [result] = backfillBenchmarkOutcomes([entry], btcCandles);

  assert.equal(result.outcomes[14].benchmarkPct, 5);
  assert.equal(result.outcomes[14].alphaPct, 5);
});

test('backfill keeps alpha null when btc does not cover entry', () => {
  const entry = structuredClone(baseEntry);
  entry.openedAtMs = 500;

  const [result] = backfillBenchmarkOutcomes([entry], btcCandles);

  assert.equal(result.outcomes[14].benchmarkPct, null);
  assert.equal(result.outcomes[14].alphaPct, null);
});

test('backfill is idempotent', () => {
  const first = backfillBenchmarkOutcomes([structuredClone(baseEntry)], btcCandles);
  const second = backfillBenchmarkOutcomes(first, btcCandles);

  assert.deepEqual(second, first);
});

test('backfill does not create missing horizons', () => {
  const entry = structuredClone(baseEntry);
  delete entry.outcomes[14];

  const [result] = backfillBenchmarkOutcomes([entry], btcCandles);

  assert.equal(result.outcomes[14], undefined);
  assert.deepEqual(Object.keys(result.outcomes), []);
});
