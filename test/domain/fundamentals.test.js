import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  priceToSales, priceToFees, tvlToMarketCap,
  buildValuationRow, aggregateValuation, buildFundamentals,
} from '../../src/domain/fundamentals/valuation.js';

// --- pure math ---

test('priceToSales: mcap / (dailyRevenue * 365)', () => {
  assert.equal(priceToSales(1_000_000, 1_000), 1_000_000 / 365_000);
});

test('priceToSales: null for missing / non-positive inputs', () => {
  assert.equal(priceToSales(1_000_000, 0), null);
  assert.equal(priceToSales(1_000_000, -5), null);
  assert.equal(priceToSales(1_000_000, null), null);
  assert.equal(priceToSales(null, 1_000), null);
  assert.equal(priceToSales(NaN, 1_000), null);
});

test('priceToFees: mcap / (dailyFees * 365)', () => {
  assert.equal(priceToFees(2_000_000, 2_000), 2_000_000 / 730_000);
});

test('tvlToMarketCap: tvl / mcap', () => {
  assert.equal(tvlToMarketCap(500_000, 1_000_000), 0.5);
});

test('tvlToMarketCap: null for mcap <= 0 or missing', () => {
  assert.equal(tvlToMarketCap(500_000, 0), null);
  assert.equal(tvlToMarketCap(null, 1_000_000), null);
  assert.equal(tvlToMarketCap(500_000, null), null);
});

// --- row builder ---

test('buildValuationRow: combines protocol+fees+revenue+dexs', () => {
  const row = buildValuationRow({
    protocol: { slug: 'uniswap', name: 'Uniswap', tvl: 3_000_000_000, mcap: 5_000_000_000 },
    fees: { total24h: 1_000_000 },
    revenue: { total24h: 300_000 },
    dexs: { total24h: 800_000_000 },
  });
  assert.equal(row.slug, 'uniswap');
  assert.equal(row.name, 'Uniswap');
  assert.equal(row.tvl, 3_000_000_000);
  assert.equal(row.marketCap, 5_000_000_000);
  assert.equal(row.dailyFees, 1_000_000);
  assert.equal(row.dailyRevenue, 300_000);
  assert.equal(row.dailyDexVolume, 800_000_000);
  assert.equal(row.ps, 5_000_000_000 / (300_000 * 365));
  assert.equal(row.pf, 5_000_000_000 / (1_000_000 * 365));
  assert.equal(row.tvlToMc, 3_000_000_000 / 5_000_000_000);
});

test('buildValuationRow: missing sections → null ratios, no throw', () => {
  const row = buildValuationRow({ protocol: { slug: 'x', name: 'X' } });
  assert.equal(row.ps, null);
  assert.equal(row.pf, null);
  assert.equal(row.tvlToMc, null);
});

// --- aggregate ---

test('aggregateValuation: computes medians and quartiles', () => {
  const rows = [
    { ps: 10, pf: 20, tvlToMc: 0.1, dailyDexVolume: 100 },
    { ps: 20, pf: 40, tvlToMc: 0.5, dailyDexVolume: 200 },
    { ps: 30, pf: 60, tvlToMc: 1.0, dailyDexVolume: 300 },
    { ps: 40, pf: 80, tvlToMc: 2.0, dailyDexVolume: 400 },
  ];
  const agg = aggregateValuation(rows);
  assert.equal(agg.count, 4);
  assert.equal(agg.medianPs, 25);    // (20+30)/2
  assert.equal(agg.medianPf, 50);    // (40+60)/2
  assert.equal(agg.medianTvlMc, 0.75); // (0.5+1.0)/2
  assert.equal(agg.totalDex24h, 1000);
  assert.equal(agg.dexCoverage, 4);
  assert.equal(agg.psCoverage, 4);
});

test('aggregateValuation: handles nulls + empty arrays', () => {
  const agg = aggregateValuation([
    { ps: null, pf: null, tvlToMc: null, dailyDexVolume: null },
    { ps: 10, pf: 20, tvlToMc: 0.5, dailyDexVolume: 100 },
  ]);
  assert.equal(agg.count, 2);
  assert.equal(agg.psCoverage, 1);
  assert.equal(agg.medianPs, 10);

  const empty = aggregateValuation([]);
  assert.equal(empty.count, 0);
  assert.equal(empty.medianPs, null);
  assert.equal(empty.totalDex24h, null);
});

// --- orchestrator ---

test('buildFundamentals: matches by slug, filters dust, aggregates', () => {
  const protocols = [
    { slug: 'uniswap', name: 'Uniswap', tvl: 3_000_000_000, mcap: 5_000_000_000 },
    { slug: 'aave', name: 'Aave', tvl: 8_000_000_000, mcap: 2_000_000_000 },
    { slug: 'tiny', name: 'Tiny', tvl: 100_000, mcap: 50_000 }, // filtered out by minTvl
    { slug: 'nomcap', name: 'NoMcap', tvl: 5_000_000, mcap: null }, // filtered out by minMcap
    { slug: null, name: 'Broken', tvl: 5_000_000, mcap: 5_000_000 }, // filtered out by slug
  ];
  const fees = [
    { slug: 'uniswap', total24h: 1_000_000 },
    { slug: 'aave', total24h: 200_000 },
  ];
  const revenue = [
    { slug: 'uniswap', total24h: 300_000 },
    { slug: 'aave', total24h: 50_000 },
  ];
  const dexs = [
    { slug: 'uniswap', total24h: 800_000_000 },
  ];

  const result = buildFundamentals({ protocols, fees, revenue, dexs });

  assert.equal(result.count, 2, 'doar uniswap + aave trec filtrele');
  assert.equal(result.psCoverage, 2);
  assert.equal(result.pfCoverage, 2);
  assert.equal(result.tvlMcCoverage, 2);
  assert.equal(result.dexCoverage, 1, 'doar uniswap are dexs');
  assert.equal(result.totalDex24h, 800_000_000);
  assert.deepEqual(result.filters, { minTvl: 1_000_000, minMcap: 1_000_000 });
  assert.deepEqual(result.coverage, {
    protocolsIn: 5, protocolsOut: 2,
    feesIn: 2, revenueIn: 2, dexsIn: 1,
  });
});

test('buildFundamentals: empty input → zero counts, null medians', () => {
  const result = buildFundamentals({ protocols: [], fees: [], revenue: [], dexs: [] });
  assert.equal(result.count, 0);
  assert.equal(result.medianPs, null);
  assert.equal(result.medianPf, null);
  assert.equal(result.totalDex24h, null);
});

test('buildFundamentals: no fees/revenue for a protocol → ps/pf null but row kept', () => {
  const result = buildFundamentals({
    protocols: [{ slug: 'lonely', name: 'Lonely', tvl: 5_000_000, mcap: 10_000_000 }],
    fees: [],
    revenue: [],
    dexs: [],
  });
  assert.equal(result.count, 1);
  assert.equal(result.psCoverage, 0);
  assert.equal(result.pfCoverage, 0);
  assert.equal(result.medianPs, null);
});
