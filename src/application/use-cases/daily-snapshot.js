import { historyKeySafe } from './collect-history.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 365;

function optionalNumber(value) {
  return Number.isFinite(value) ? value : null;
}

function snapshotDate(nowMs) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function extractAsset(row) {
  const market = row?.market ?? {};
  const onchain = row?.onchain ?? {};
  const derivatives = row?.derivatives ?? {};

  return {
    price: optionalNumber(market.price),
    mc: optionalNumber(market.marketCap),
    oi: optionalNumber(derivatives.oiUsd),
    vol24h: optionalNumber(market.volume24h),
    funding: optionalNumber(derivatives.fundingPct8h),
    holders: optionalNumber(onchain.holders),
  };
}

/**
 * Persists one point-in-time market/derivatives snapshot per run per asset.
 * Layout: data/history/snapshots/<date>/<runId>.json — one file per run, so several runs
 * on the same day never overwrite each other, and every forecast can be scored against the
 * exact values that were visible when it was made.
 *
 * Legacy files (snapshots/<date>.json) are still removed by retention, so old data does not
 * accumulate after the upgrade. Missing values are stored as null; retention failures are
 * logged, but do not fail the scan.
 */
export async function writeDailySnapshot({
  snapshot,
  historyStore,
  nowMs,
  logger = null,
}) {
  if (!historyStore) throw new TypeError('historyStore missing');
  if (!snapshot || typeof snapshot !== 'object') {
    return { ok: false, written: 0, removed: 0, error: 'snapshot missing' };
  }
  if (!Number.isFinite(nowMs)) {
    return { ok: false, written: 0, removed: 0, error: 'nowMs must be a finite number' };
  }

  const rows = snapshot?.discovery?.rows;
  if (!Array.isArray(rows)) {
    return { ok: false, written: 0, removed: 0, error: 'snapshot.discovery.rows is not an array' };
  }

  const date = snapshotDate(nowMs);
  const runId = snapshot?.meta?.runId
    ?? new Date(nowMs).toISOString().replace(/[-:.]/g, '').slice(0, 15);
  const assets = {};

  for (const row of rows) {
    const key = row?.key;
    if (!key) continue;
    assets[key] = extractAsset(row);
  }

  const document = {
    date,
    runId,
    generatedAt: new Date(nowMs).toISOString(),
    assets,
  };

  try {
    await historyStore.write(
      `snapshots/${date}/${historyKeySafe(runId)}.json`,
      JSON.stringify(document),
    );
  } catch (error) {
    const message = error?.message ?? String(error);
    logger?.error?.(`daily-snapshot: scrierea a eșuat: ${message}`);
    return { ok: false, written: 0, removed: 0, error: message };
  }

  let removed = 0;
  try {
    const cutoff = nowMs - RETENTION_DAYS * DAY_MS;
    const entries = await historyStore.list('snapshots');

    for (const entry of entries) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(entry)) {
        const dateMs = Date.parse(`${entry}T00:00:00.000Z`);
        if (!Number.isFinite(dateMs) || dateMs >= cutoff) continue;

        const runs = await historyStore.list(`snapshots/${entry}`);
        for (const run of runs) {
          await historyStore.remove(`snapshots/${entry}/${run}`);
          removed += 1;
        }
        continue;
      }

      if (/^\d{4}-\d{2}-\d{2}\.json$/.test(entry)) {
        const dateMs = Date.parse(`${entry.slice(0, 10)}T00:00:00.000Z`);
        if (!Number.isFinite(dateMs) || dateMs >= cutoff) continue;
        await historyStore.remove(`snapshots/${entry}`);
        removed += 1;
      }
    }
  } catch (error) {
    const message = error?.message ?? String(error);
    logger?.warn?.(`daily-snapshot: retenția a eșuat, snapshot-ul zilnic rămâne salvat: ${message}`);
  }

  logger?.info?.(`daily-snapshot: ${date}/${runId} -> ${Object.keys(assets).length} active, ${removed} șterse`);
  return { ok: true, written: Object.keys(assets).length, removed, error: null };
}
