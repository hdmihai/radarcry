import { test } from 'node:test';
import assert from 'node:assert/strict';
import { riskEngine, SEVERITY } from '../../src/domain/risk/risk-engine.js';
import { HOLDER_CLASSES } from '../../src/domain/onchain/labels.js';

// Minimal asset fixture - enough for riskEngine to run without extra invalidators
// beyond the one each test injects. market.volume24h is set high so LOW_VOLUME
// only fires when a test explicitly lowers it.
function baseAsset(overrides = {}) {
  return {
    key: 'cg:test',
    symbol: 'TEST',
    market: { marketCap: 25e6, price: 0.1, change: {}, volume24h: 1_000_000 },
    quality: { flags: [] },
    onchain: {},
    ...overrides,
  };
}

function callRisk({ asset, market, changed } = {}) {
  return riskEngine({
    asset: asset ?? baseAsset(),
    market: market ?? { regime: { state: 'NEUTRAL' } },
    changed: changed ?? { count: 0, familyCount: 0 },
  });
}

const keys = (r) => r.invalidators.map((i) => i.key);

// ---- 11 positive tests: each of the 10 previously-untested invalidators ----

test('UNLOCK_30D fires when supply has a scheduled unlock in 30 days', () => {
  const r = callRisk({ asset: baseAsset({ supply: { unlockWithin30d: true } }) });
  assert.ok(keys(r).includes('UNLOCK_30D'), `keys: ${keys(r).join(', ')}`);
});

test('FLAGGED_HOLDERS fires when flagged addresses hold > 0.5% of supply', () => {
  const r = callRisk({
    asset: baseAsset({ onchain: { classified: { flaggedSharePct: 1.0 } } }),
  });
  assert.ok(keys(r).includes('FLAGGED_HOLDERS'), `keys: ${keys(r).join(', ')}`);
});

test('THIN_LIQUIDITY fires HIGH when liquidity is 50k..150k', () => {
  const r = callRisk({ asset: baseAsset({ onchain: { liquidityUsd: 100_000 } }) });
  const inv = r.invalidators.find((i) => i.key === 'THIN_LIQUIDITY');
  assert.ok(inv, 'THIN_LIQUIDITY must fire');
  assert.equal(inv.severity, SEVERITY.HIGH);
});

test('THIN_LIQUIDITY fires CRITICAL when liquidity < 50k', () => {
  const r = callRisk({ asset: baseAsset({ onchain: { liquidityUsd: 30_000 } }) });
  const inv = r.invalidators.find((i) => i.key === 'THIN_LIQUIDITY');
  assert.ok(inv, 'THIN_LIQUIDITY must fire');
  assert.equal(inv.severity, SEVERITY.CRITICAL);
});

test('LOW_VOLUME fires when 24h volume < 500k', () => {
  const r = callRisk({
    asset: baseAsset({
      market: { marketCap: 25e6, price: 0.1, change: {}, volume24h: 100_000 },
    }),
  });
  assert.ok(keys(r).includes('LOW_VOLUME'), `keys: ${keys(r).join(', ')}`);
});

test('LP_SHARE_LOW fires when LP share < 1% and liquidity > 0', () => {
  const r = callRisk({
    asset: baseAsset({
      onchain: { liquidityUsd: 500_000, classified: { lpSharePct: 0.5 } },
    }),
  });
  assert.ok(keys(r).includes('LP_SHARE_LOW'), `keys: ${keys(r).join(', ')}`);
});

test('RISK_OFF fires when market regime state is RISK_OFF', () => {
  const r = callRisk({ market: { regime: { state: 'RISK_OFF' } } });
  assert.ok(keys(r).includes('RISK_OFF'), `keys: ${keys(r).join(', ')}`);
});

test('EUPHORIA fires when fearGreed >= 80', () => {
  const r = callRisk({ market: { regime: { state: 'NEUTRAL' }, fearGreed: { value: 85 } } });
  assert.ok(keys(r).includes('EUPHORIA'), `keys: ${keys(r).join(', ')}`);
});

test('MCAP_DISAGREEMENT fires when quality flag is set', () => {
  const r = callRisk({ asset: baseAsset({ quality: { flags: ['MCAP_DISAGREEMENT'] } }) });
  assert.ok(keys(r).includes('MCAP_DISAGREEMENT'), `keys: ${keys(r).join(', ')}`);
});

test('STALE_QUOTE fires when quality flag is set', () => {
  const r = callRisk({ asset: baseAsset({ quality: { flags: ['STALE_QUOTE'] } }) });
  assert.ok(keys(r).includes('STALE_QUOTE'), `keys: ${keys(r).join(', ')}`);
});

test('TREASURY_HEAVY fires when project addresses hold > 25% of supply', () => {
  const r = callRisk({
    asset: baseAsset({
      onchain: {
        classified: { byClass: { [HOLDER_CLASSES.PROJECT]: { share: 30 } } },
      },
    }),
  });
  assert.ok(keys(r).includes('TREASURY_HEAVY'), `keys: ${keys(r).join(', ')}`);
});

// ---- 3 negative tests on threshold invalidators ----

test('LOW_VOLUME does not fire when volume >= 500k', () => {
  const r = callRisk(); // baseAsset has volume24h: 1_000_000
  assert.ok(!keys(r).includes('LOW_VOLUME'));
});

test('RISK_OFF does not fire in NEUTRAL regime', () => {
  const r = callRisk();
  assert.ok(!keys(r).includes('RISK_OFF'));
});

test('EUPHORIA does not fire when fearGreed < 80', () => {
  const r = callRisk({ market: { regime: { state: 'NEUTRAL' }, fearGreed: { value: 50 } } });
  assert.ok(!keys(r).includes('EUPHORIA'));
});


// ---- 5 new positive tests: leverage, confidence, history ----

test('FUNDING_DANGER fires HIGH when funding rate >= 0.05%/8h', () => {
  const r = callRisk({
    asset: baseAsset({ derivatives: { fundingPct8h: 0.06 } }),
  });
  const inv = r.invalidators.find((i) => i.key === 'FUNDING_DANGER');
  assert.ok(inv, `keys: ${keys(r).join(', ')}`);
  assert.equal(inv.severity, SEVERITY.HIGH);
});

test('FUNDING_CROWDED fires MEDIUM when funding is 0.015..0.05 (not danger)', () => {
  const r = callRisk({
    asset: baseAsset({ derivatives: { fundingPct8h: 0.02 } }),
  });
  const inv = r.invalidators.find((i) => i.key === 'FUNDING_CROWDED');
  assert.ok(inv, `keys: ${keys(r).join(', ')}`);
  assert.equal(inv.severity, SEVERITY.MEDIUM);
  assert.ok(!keys(r).includes('FUNDING_DANGER'), 'must not fire danger below 0.05');
});

test('OI_CONCENTRATION fires when oiToMcap > 0.25', () => {
  const r = callRisk({
    asset: baseAsset({ derivatives: { oiToMcap: 0.30 } }),
  });
  assert.ok(keys(r).includes('OI_CONCENTRATION'), `keys: ${keys(r).join(', ')}`);
});

test('LOW_CONFIDENCE fires when verdict.confidence < 55', () => {
  const r = callRisk({
    asset: baseAsset({ verdict: { confidence: 40 } }),
  });
  assert.ok(keys(r).includes('LOW_CONFIDENCE'), `keys: ${keys(r).join(', ')}`);
});

test('LOW_CONFIDENCE falls back to asset.pre.confidence', () => {
  const r = callRisk({
    asset: baseAsset({ pre: { confidence: 30 } }),
  });
  assert.ok(keys(r).includes('LOW_CONFIDENCE'), `keys: ${keys(r).join(', ')}`);
});

test('SHORT_HISTORY fires when baseline.points < 4', () => {
  const r = callRisk({
    asset: baseAsset({ baseline: { points: 2 } }),
  });
  assert.ok(keys(r).includes('SHORT_HISTORY'), `keys: ${keys(r).join(', ')}`);
});

// ---- 1 negative: FUNDING_CROWDED must not fire at high threshold (danger wins) ----

test('FUNDING_CROWDED does not fire when funding is >= 0.05 (danger branch)', () => {
  const r = callRisk({
    asset: baseAsset({ derivatives: { fundingPct8h: 0.06 } }),
  });
  assert.ok(!keys(r).includes('FUNDING_CROWDED'),
    'else-if branch: danger replaces crowded');
});
