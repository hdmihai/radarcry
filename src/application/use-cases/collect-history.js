export function historyKeySafe(key) {
  return String(key).replaceAll(':', '_').replaceAll('/', '_');
}

export async function collectHistory({
  deepData,
  targets,
  historyStore,
  nowMs,
  logger = null,
  maxAgeMs = 24 * 60 * 60 * 1000,
}) {
  if (!historyStore) throw new TypeError('historyStore missing');
  if (!(deepData instanceof Map)) throw new TypeError('deepData must be a Map');
  if (!Array.isArray(targets)) throw new TypeError('targets must be an array');
  if (!Number.isFinite(nowMs)) throw new TypeError('nowMs must be a finite number');

  let written = 0;
  let skipped = 0;
  let missing = 0;

  for (const target of targets) {
    const key = target?.key;
    if (!key) continue;

    const deep = deepData.get(key);
    const candles = deep?.d1;
    if (!Array.isArray(candles) || candles.length === 0) {
      missing += 1;
      continue;
    }

    const relativePath = `ohlc/${historyKeySafe(key)}/1d.json`;
    const info = await historyStore.stat(relativePath);
    if (info && Number.isFinite(info.mtimeMs) && nowMs - info.mtimeMs < maxAgeMs) {
      skipped += 1;
      continue;
    }

    const normalized = candles
      .filter((candle) => candle && Number.isFinite(candle.t))
      .map((candle) => ({
        t: candle.t,
        o: candle.o,
        h: candle.h,
        l: candle.l,
        c: candle.c,
        v: candle.v,
        closed: candle.closed === true,
      }));

    if (normalized.length === 0) {
      missing += 1;
      continue;
    }

    await historyStore.write(relativePath, JSON.stringify(normalized));
    written += 1;
    logger?.debug?.(`collect-history: ${key} -> ${normalized.length} candles`);
  }

  logger?.info?.(`collect-history: ${written} scrise, ${skipped} proaspete, ${missing} fără d1`);
  return { written, skipped, missing };
}
