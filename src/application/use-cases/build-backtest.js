/**
 * Build the public backtest document from the journal.
 *
 * Pure function: no I/O, no clock, no randomness. The caller passes the entries
 * (already scored + backfilled by run-scan), the PIT btcCandles (for benchmark),
 * and nowMs explicitly. Returns the shape that fs-backtest-publisher writes to
 * data/backtest.json.
 *
 * Field naming follows journal.js (trackRecord, familyPerformance) so the
 * dashboard's track-record section can render it with the same vocabulary.
 */
import { HORIZONS, familyPerformance, trackRecord, backfillBenchmarkOutcomes } from '../../domain/backtest/journal.js';

/**
 * @param {{
 *   entries: any[],
 *   btcCandles?: any[] | null,
 *   nowMs: number,
 *   horizon?: number
 * }} input
 * @returns {{
 *   generatedAt: string,
 *   horizon: number,
 *   entries: any[],
 *   family: any[],
 *   trackRecord: any
 * }}
 */
export function buildBacktest({ entries, btcCandles = null, nowMs, horizon = 14 }) {
  if (!Array.isArray(entries)) {
    throw new TypeError('buildBacktest: entries must be an array');
  }
  if (!Number.isFinite(nowMs)) {
    throw new TypeError('buildBacktest: nowMs must be a finite number');
  }
  if (!HORIZONS.includes(horizon)) {
    throw new TypeError(`buildBacktest: horizon must be one of ${HORIZONS.join(', ')}`);
  }

  // Backfill is a no-op when every entry is already complete; it only repairs the
  // benchmark/alpha fields that may be missing on entries scored before a719caf.
  const filled = Array.isArray(btcCandles) && btcCandles.length
    ? backfillBenchmarkOutcomes(entries, btcCandles)
    : entries;

  return {
    generatedAt: new Date(nowMs).toISOString(),
    horizon,
    entries: filled,
    family: familyPerformance(filled, horizon),
    trackRecord: trackRecord(filled, { nowMs }),
  };
}
