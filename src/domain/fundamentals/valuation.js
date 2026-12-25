/**
 * Fundamentals valuation — pure functions, no I/O, no clock, no random.
 *
 * Inputs come from DefiLlama provider (onchain.js: protocols/fees/dexs/revenue)
 * matched by `slug`. Outputs are derived ratios (P/S, P/F, TVL/MC) and robust
 * aggregates (medians, quartiles) across protocols that have valid mcap + revenue.
 *
 * Used by run-scan to build snapshot.fundamentals. Caller passes raw provider
 * arrays; this module never touches the network.
 */

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const numOrNull = (v) => (isNum(v) ? v : null);

/** Market-cap / annualised revenue. Null when inputs missing or denominator <= 0. */
export function priceToSales(marketCap, dailyRevenue) {
  const mc = numOrNull(marketCap);
  const rev = numOrNull(dailyRevenue);
  if (mc == null || rev == null || rev <= 0) return null;
  return mc / (rev * 365);
}

/** Market-cap / annualised fees. Null when inputs missing or denominator <= 0. */
export function priceToFees(marketCap, dailyFees) {
  const mc = numOrNull(marketCap);
  const f = numOrNull(dailyFees);
  if (mc == null || f == null || f <= 0) return null;
  return mc / (f * 365);
}

/** TVL / market-cap. Null when inputs missing or mcap <= 0. */
export function tvlToMarketCap(tvl, marketCap) {
  const t = numOrNull(tvl);
  const mc = numOrNull(marketCap);
  if (t == null || mc == null || mc <= 0) return null;
  return t / mc;
}

/** Percentile from sorted ascending array. `p` in [0, 1]. Returns null for empty. */
function percentile(sorted, p) {
  if (!sorted.length) return null;
  if (p <= 0) return sorted[0];
  if (p >= 1) return sorted[sorted.length - 1];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/**
 * Build one valuation row from matched DefiLlama entries.
 * `protocol` is the /protocols row (has tvl, mcap); `fees`/`revenue`/`dexs` are
 * optional matching rows (may be undefined when a protocol isn't covered).
 */
export function buildValuationRow({ protocol, fees, revenue, dexs }) {
  const slug = protocol?.slug ?? null;
  const name = protocol?.name ?? null;
  const tvl = numOrNull(protocol?.tvl);
  const marketCap = numOrNull(protocol?.mcap);
  const dailyFees = numOrNull(fees?.total24h);
  const dailyRevenue = numOrNull(revenue?.total24h);
  const dailyDexVolume = numOrNull(dexs?.total24h);

  return {
    slug,
    name,
    tvl,
    marketCap,
    dailyFees,
    dailyRevenue,
    dailyDexVolume,
    ps: priceToSales(marketCap, dailyRevenue),
    pf: priceToFees(marketCap, dailyFees),
    tvlToMc: tvlToMarketCap(tvl, marketCap),
  };
}

/**
 * Aggregate valuation metrics across rows. Medians are robust to outliers
 * (DeFi has a long tail of tiny protocols with wild ratios).
 * Quartiles (p25/p75) show distribution shape.
 */
export function aggregateValuation(rows) {
  const psValues = [];
  const pfValues = [];
  const tvlMcValues = [];
  let totalDex24h = 0;
  let dexCoverage = 0;

  for (const r of rows ?? []) {
    if (!r) continue;
    if (r.ps != null) psValues.push(r.ps);
    if (r.pf != null) pfValues.push(r.pf);
    if (r.tvlToMc != null) tvlMcValues.push(r.tvlToMc);
    if (r.dailyDexVolume != null) {
      totalDex24h += r.dailyDexVolume;
      dexCoverage += 1;
    }
  }

  psValues.sort((a, b) => a - b);
  pfValues.sort((a, b) => a - b);
  tvlMcValues.sort((a, b) => a - b);

  return {
    count: rows?.length ?? 0,
    psCoverage: psValues.length,
    pfCoverage: pfValues.length,
    tvlMcCoverage: tvlMcValues.length,
    medianPs: percentile(psValues, 0.5),
    medianPf: percentile(pfValues, 0.5),
    medianTvlMc: percentile(tvlMcValues, 0.5),
    p25Ps: percentile(psValues, 0.25),
    p75Ps: percentile(psValues, 0.75),
    p25Pf: percentile(pfValues, 0.25),
    p75Pf: percentile(pfValues, 0.75),
    p25TvlMc: percentile(tvlMcValues, 0.25),
    p75TvlMc: percentile(tvlMcValues, 0.75),
    totalDex24h: dexCoverage ? totalDex24h : null,
    dexCoverage,
  };
}

/**
 * Orchestrator: takes raw DefiLlama arrays, matches by slug, builds rows,
 * filters dust (tvl/mcap below thresholds), and aggregates.
 *
 * Returns the shape stored at snapshot.fundamentals.
 */
export function buildFundamentals({ protocols, fees, revenue, dexs, minTvl = 1_000_000, minMcap = 1_000_000 }) {
  const feesBySlug = new Map((fees ?? []).filter((x) => x?.slug).map((x) => [x.slug, x]));
  const revBySlug = new Map((revenue ?? []).filter((x) => x?.slug).map((x) => [x.slug, x]));
  const dexBySlug = new Map((dexs ?? []).filter((x) => x?.slug).map((x) => [x.slug, x]));

  const rows = (protocols ?? [])
    .filter((p) => p && p.slug)
    .filter((p) => {
      const tvl = numOrNull(p.tvl);
      const mcap = numOrNull(p.mcap);
      return tvl != null && mcap != null && tvl >= minTvl && mcap >= minMcap;
    })
    .map((p) => buildValuationRow({
      protocol: p,
      fees: feesBySlug.get(p.slug),
      revenue: revBySlug.get(p.slug),
      dexs: dexBySlug.get(p.slug),
    }));

  const agg = aggregateValuation(rows);

  return {
    ...agg,
    filters: { minTvl, minMcap },
    coverage: {
      protocolsIn: protocols?.length ?? 0,
      protocolsOut: rows.length,
      feesIn: fees?.length ?? 0,
      revenueIn: revenue?.length ?? 0,
      dexsIn: dexs?.length ?? 0,
    },
  };
}
