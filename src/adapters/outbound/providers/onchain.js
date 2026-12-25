/**
 * On-chain adapters (free tiers):
 *  - DexScreener: DEX liquidity, volume, buys/sells, pair age, paid boosts (keyless)
 *  - GeckoTerminal: holder count + distribution, GT score, trending pools (keyless public API)
 *  - GoPlus: contract security (honeypot, taxes, owner privileges, holder concentration) (keyless)
 *  - Arkham: wallet / entity flows — OPTIONAL, only with ARKHAM_API_KEY (UNKNOWN otherwise)
 */
import { isNum, toNum } from '../../../domain/shared/math.js';
import { CHAINS, normAddress } from '../../../domain/shared/symbols.js';
import { flag01, disabled, mapResult, notConfigured, unsupported } from './common.js';

/** Pacing, budget and rate-limit behaviour come from the provider's block in config/default.json. */
const opt = (provider, cfg, endpoint, extra = {}) => ({
  provider, endpoint, timeoutMs: cfg.timeoutMs, retries: cfg.retries, minIntervalMs: cfg.minIntervalMs, maxCalls: cfg.maxCalls, breakerThreshold: 4,
  rateLimitCooldownMs: cfg.rateLimitCooldownMs, rateLimitStrikes: cfg.rateLimitStrikes, maxSlowMs: cfg.maxSlowMs,
  ...extra,
});

/* ----------------------------------------------------------------------------- DexScreener */
export function createDexScreener({ http, cfg }) {
  const boosts = async () => {
    if (!cfg.enabled) return disabled('dexscreener', '/token-boosts/top/v1');
    return mapResult(
      await http.getJson('https://api.dexscreener.com/token-boosts/top/v1', opt('dexscreener', cfg, '/token-boosts/top/v1', { validate: Array.isArray, minIntervalMs: Math.max(cfg.minIntervalMs, 1100) })),
      (rows) => rows.map((b) => ({ chainId: b.chainId, tokenAddress: b.tokenAddress, amount: toNum(b.amount), totalAmount: toNum(b.totalAmount) })),
    );
  };

  /** Up to 30 addresses per call on one chain; aggregates all pairs per token. */
  const tokens = async (chain, addresses) => {
    if (!cfg.enabled) return disabled('dexscreener', '/tokens/v1');
    const dsChain = CHAINS[chain]?.dexscreener;
    if (!dsChain) return unsupported('dexscreener', '/tokens/v1', `lanț nesuportat: ${chain}`);
    const out = {};
    let last = null;
    for (let i = 0; i < addresses.length; i += 30) {
      const batch = addresses.slice(i, i + 30);
      const r = await http.getJson(`https://api.dexscreener.com/tokens/v1/${dsChain}/${batch.join(',')}`, opt('dexscreener', cfg, '/tokens/v1/{chain}/{addresses}', { validate: Array.isArray }));
      last = r;
      if (!r.ok) continue;
      const wanted = new Set(batch.map((a) => normAddress(chain, a)));
      for (const pair of r.data) {
        /*
         * A token can sit on either side of a pool. DexScreener orders base/quote by its own rules
         * (on concentrated-liquidity DEXes it follows token0/token1), so a project's deepest pool can
         * list it as the *quote* token. Counting base-side pairs only dropped those pools entirely —
         * their liquidity, volume and trades. Pool liquidity and volume are pool-wide numbers either
         * way; trade direction flips on the quote side (a buy of the base is a sell of the quote).
         */
        const base = normAddress(chain, pair.baseToken?.address);
        const quote = normAddress(chain, pair.quoteToken?.address);
        const addr = wanted.has(base) ? base : wanted.has(quote) ? quote : null;
        if (!addr) continue;
        const asQuote = addr !== base;
        const agg = out[addr] ?? { pairs: 0, liquidityUsd: 0, volume24h: 0, buys24h: 0, sells24h: 0, buys6h: 0, sells6h: 0, oldestPairAt: null, topPair: null, websites: [], socials: [] };
        agg.pairs += 1;
        const liq = toNum(pair.liquidity?.usd) ?? 0;
        agg.liquidityUsd += liq;
        agg.volume24h += toNum(pair.volume?.h24) ?? 0;
        const buys24 = toNum(pair.txns?.h24?.buys) ?? 0;
        const sells24 = toNum(pair.txns?.h24?.sells) ?? 0;
        const buys6 = toNum(pair.txns?.h6?.buys) ?? 0;
        const sells6 = toNum(pair.txns?.h6?.sells) ?? 0;
        agg.buys24h += asQuote ? sells24 : buys24;
        agg.sells24h += asQuote ? buys24 : sells24;
        agg.buys6h += asQuote ? sells6 : buys6;
        agg.sells6h += asQuote ? buys6 : sells6;
        const created = toNum(pair.pairCreatedAt);
        if (created && (!agg.oldestPairAt || created < agg.oldestPairAt)) agg.oldestPairAt = created;
        // priceUsd is the *base* token's price; on the quote side our token's price is base/native.
        const basePrice = toNum(pair.priceUsd);
        const native = toNum(pair.priceNative);
        const priceUsd = asQuote ? (isNum(basePrice) && isNum(native) && native > 0 ? basePrice / native : null) : basePrice;
        if (!agg.topPair || liq > agg.topPair.liquidityUsd) agg.topPair = { url: pair.url, dexId: pair.dexId, pairAddress: pair.pairAddress, liquidityUsd: liq, priceUsd, side: asQuote ? 'quote' : 'base' };
        for (const w of pair.info?.websites ?? []) if (w?.url && !agg.websites.includes(w.url)) agg.websites.push(w.url);
        for (const s of pair.info?.socials ?? []) if (s?.url && !agg.socials.some((x) => x.url === s.url)) agg.socials.push({ type: s.type, url: s.url });
        out[addr] = agg;
      }
    }
    if (!last) return unsupported('dexscreener', '/tokens/v1', 'fără adrese');
    return { ...last, ok: Object.keys(out).length > 0 || last.ok, data: out };
  };
  return { id: 'dexscreener', boosts, tokens };
}

/* ----------------------------------------------------------------------------- GeckoTerminal */
export function createGeckoTerminal({ http, cfg }) {
  const headers = { accept: 'application/json;version=20230302' };
  const trendingPools = async () => {
    if (!cfg.enabled) return disabled('geckoterminal', '/networks/trending_pools');
    return mapResult(
      await http.getJson('https://api.geckoterminal.com/api/v2/networks/trending_pools?page=1', opt('geckoterminal', cfg, '/networks/trending_pools', { headers, validate: (d) => Array.isArray(d?.data) })),
      (d) => d.data.map((p) => {
        const id = p.relationships?.base_token?.data?.id ?? '';
        const cut = id.indexOf('_');
        return { network: cut > 0 ? id.slice(0, cut) : null, baseTokenAddress: cut > 0 ? id.slice(cut + 1) : null, name: p.attributes?.name ?? null };
      }).filter((x) => x.baseTokenAddress),
    );
  };

  const tokenInfo = async (chain, address) => {
    if (!cfg.enabled) return disabled('geckoterminal', '/tokens/{address}/info');
    const net = CHAINS[chain]?.geckoterminal;
    if (!net) return unsupported('geckoterminal', '/tokens/{address}/info', `lanț nesuportat: ${chain}`);
    return mapResult(
      await http.getJson(`https://api.geckoterminal.com/api/v2/networks/${net}/tokens/${address}/info`, opt('geckoterminal', cfg, '/networks/{net}/tokens/{address}/info', { headers, validate: (d) => d?.data?.attributes, retries: 1 })),
      (d) => {
        const a = d.data.attributes;
        const dist = a.holders?.distribution_percentage ?? {};
        return {
          holders: toNum(a.holders?.count),
          top10Pct: toNum(dist.top_10),
          distribution: dist,
          gtScore: toNum(a.gt_score),
          honeypot: a.is_honeypot === true ? true : a.is_honeypot === false ? false : null,
          mintAuthority: a.mint_authority ?? null,
          freezeAuthority: a.freeze_authority ?? null,
          categories: a.categories ?? [],
          twitter: a.twitter_handle ?? null,
          websites: a.websites ?? [],
        };
      },
    );
  };
  return { id: 'geckoterminal', trendingPools, tokenInfo };
}

/* ----------------------------------------------------------------------------- GoPlus */
const BURN = /^(0x0{40}|0x0{36}dead|0x000000000000000000000000000000000000dead)$/i;

/**
 * GoPlus answers HTTP 200 with its own envelope: {code, message, result}. Code 1 (complete) and 2
 * (partial) carry a result; anything else is a refusal whose code is the useful fact. In the first
 * live runs 18 of 44 calls came back that way and were reported only as "unexpected structure".
 * A rate-limit refusal is retried with backoff by the HTTP client; every other refusal keeps the
 * provider's code and message, so the health panel says what GoPlus actually said.
 */
export function classifyGoPlus(d) {
  if (!d || typeof d !== 'object') return { status: 'INVALID_PAYLOAD', message: 'GoPlus: răspuns gol' };
  const message = String(d.message ?? '').slice(0, 120);
  if (Number(d.code) === 4029 || /too many|rate limit|frequen/i.test(message)) {
    return { status: 'RATE_LIMITED', message: `GoPlus ${d.code ?? ''}: ${message || 'limită de rată'}`.trim() };
  }
  if (d.result && typeof d.result === 'object') return null;
  return { status: 'INVALID_PAYLOAD', message: `GoPlus cod ${d.code ?? '?'}: ${message || 'fără result'}` };
}

export function createGoPlus({ http, cfg }) {
  const security = async (chain, addresses) => {
    if (!cfg.enabled) return disabled('goplus', '/token_security');
    const id = CHAINS[chain]?.goplus;
    if (!id) return unsupported('goplus', '/token_security', `lanț nesuportat: ${chain}`);
    const out = {};
    let last = null;
    const batchSize = Math.max(1, cfg.batchSize ?? 1);
    for (let i = 0; i < addresses.length; i += batchSize) {
      const batch = addresses.slice(i, i + batchSize);
      const url = id === 'solana'
        ? `https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${batch.join(',')}`
        : `https://api.gopluslabs.io/api/v1/token_security/${id}?contract_addresses=${batch.join(',')}`;
      const r = await http.getJson(url, opt('goplus', cfg, id === 'solana' ? '/solana/token_security' : '/token_security/{chain}', { classify: classifyGoPlus }));
      last = r;
      if (!r.ok || !r.data.result) continue;
      for (const [addr, info] of Object.entries(r.data.result)) {
        out[normAddress(chain, addr)] = id === 'solana' ? normalizeSolana(info) : normalizeEvm(info);
      }
    }
    if (!last) return unsupported('goplus', '/token_security', 'fără adrese');
    return { ...last, ok: Object.keys(out).length > 0 || last.ok, data: out };
  };
  return { id: 'goplus', security };
}

function holderStats(holders, totalSupply) {
  if (!Array.isArray(holders) || !holders.length) return { top10Pct: null, top10EffectivePct: null };
  const parsed = holders.map((h) => ({
    pct: (toNum(h.percent) ?? (toNum(h.balance) && toNum(totalSupply) ? toNum(h.balance) / toNum(totalSupply) : 0)) * 100,
    address: String(h.address ?? h.account ?? ''),
    tag: String(h.tag ?? ''),
    locked: flag01(h.is_locked) === true,
    contract: flag01(h.is_contract) === true,
  }));
  const top = parsed.slice(0, 10);
  const top10Pct = top.reduce((s, h) => s + h.pct, 0);
  const NON_ENTITY = /\b(burn|dead|null|lock|locked|locker|pancake\w*|uniswap|raydium|orca|meteora|aerodrome|pool|lp|binance|okx|bybit|gate|mexc|bitget|kucoin|htx|exchange)\b/i;
  const effective = parsed.filter((h) => !h.locked && !BURN.test(h.address) && !NON_ENTITY.test(h.tag)).slice(0, 10);
  return { top10Pct: Math.min(100, top10Pct), top10EffectivePct: Math.min(100, effective.reduce((s, h) => s + h.pct, 0)) };
}

/**
 * Share of the main pool's LP tokens that cannot be pulled: locked in a locker contract, or burned.
 * GoPlus reports each LP holder's `percent` as a fraction of the LP supply. An absent list is
 * UNKNOWN (null), never 0 % — "we could not see the LP" is not "the LP is unlocked".
 */
export function lpLockedPct(lpHolders) {
  if (!Array.isArray(lpHolders) || !lpHolders.length) return null;
  let locked = 0;
  let seen = 0;
  for (const h of lpHolders) {
    const share = toNum(h?.percent);
    if (!isNum(share)) continue;
    seen += 1;
    if (flag01(h.is_locked) === true || BURN.test(String(h.address ?? ''))) locked += share;
  }
  if (!seen) return null;
  return Math.round(Math.min(1, Math.max(0, locked)) * 1000) / 10;
}

/**
 * GoPlus's top-holder list in the holder-list vocabulary the classifier reads (address, share in
 * percent of supply, provider tag, locked, contract). With no NodeReal key this is the only address
 * list a run has, and classifying it against the bundled label index is what separates an exchange
 * hot wallet or an LP pool from a real large holder.
 */
export function goplusTopHolders(holders, { lowercase = true } = {}) {
  if (!Array.isArray(holders)) return [];
  return holders.map((h) => ({
    address: lowercase ? String(h.address ?? '').toLowerCase() : String(h.address ?? ''),
    share: isNum(toNum(h.percent)) ? toNum(h.percent) * 100 : null,
    balance: toNum(h.balance),
    tag: h.tag ? String(h.tag) : null,
    locked: flag01(h.is_locked) === true,
    isContract: flag01(h.is_contract) === true,
  })).filter((h) => h.address);
}

export function normalizeEvm(x) {
  const owner = String(x.owner_address ?? '');
  const stats = holderStats(x.holders, x.total_supply);
  return {
    holders: toNum(x.holder_count),
    top10Pct: stats.top10Pct,
    top10EffectivePct: stats.top10EffectivePct,
    topHolders: goplusTopHolders(x.holders),
    // Who deployed and who controls the contract: the holder classifier tags both as PROJECT, so a
    // creator wallet holding 20 % of supply is reported as a team position rather than a "whale".
    creatorAddress: x.creator_address ? String(x.creator_address).toLowerCase() : null,
    ownerAddress: owner && !BURN.test(owner) ? owner.toLowerCase() : null,
    lpLockedPct: lpLockedPct(x.lp_holders),
    security: {
      honeypot: flag01(x.is_honeypot),
      cannotSell: flag01(x.cannot_sell_all),
      buyTax: toNum(x.buy_tax),
      sellTax: toNum(x.sell_tax),
      mintable: flag01(x.is_mintable),
      ownerRenounced: owner === '' || BURN.test(owner),
      hiddenOwner: flag01(x.hidden_owner),
      canTakeBackOwnership: flag01(x.can_take_back_ownership),
      transferPausable: flag01(x.transfer_pausable),
      blacklist: flag01(x.is_blacklisted),
      slippageModifiable: flag01(x.slippage_modifiable),
      proxy: flag01(x.is_proxy),
      openSource: flag01(x.is_open_source),
      trustList: flag01(x.trust_list),
      // Traps and identity signals the validity gate reads (docs: "Response Details", token security).
      cannotBuy: flag01(x.cannot_buy),
      ownerChangeBalance: flag01(x.owner_change_balance),
      selfdestruct: flag01(x.selfdestruct),
      externalCall: flag01(x.external_call),
      tradingCooldown: flag01(x.trading_cooldown),
      personalSlippageModifiable: flag01(x.personal_slippage_modifiable),
      honeypotSameCreator: flag01(x.honeypot_with_same_creator),
      airdropScam: flag01(x.is_airdrop_scam),
      // `fake_token` is omitted without evidence; present with value 1 when the token imitates another.
      fakeToken: x.fake_token ? flag01(x.fake_token.value) === true : null,
      // `is_in_cex` is omitted when no known exchange lists the token: absence is not "unlisted".
      cexList: flag01(x.is_in_cex?.listed) === true && Array.isArray(x.is_in_cex?.cex_list) ? x.is_in_cex.cex_list.map(String) : null,
      launchpad: flag01(x.launchpad_token?.is_launchpad_token) === true ? String(x.launchpad_token?.launchpad_name ?? 'launchpad') : null,
      ownerPercent: toNum(x.owner_percent),
      creatorPercent: toNum(x.creator_percent),
    },
  };
}

export function normalizeSolana(x) {
  const stats = holderStats(x.holders, x.total_supply);
  const status = (v) => flag01(v?.status ?? v);
  const creators = Array.isArray(x.creator) ? x.creator : Array.isArray(x.creators) ? x.creators : [];
  // Transfer fees are in parts per ten thousand ("200" = 2 %); the port speaks in fractions.
  const feeBps = toNum(x.transfer_fee?.current_fee_rate?.fee_rate ?? x.transfer_fee?.fee_rate);
  const defaultState = x.default_account_state === undefined || x.default_account_state === null ? null : String(x.default_account_state?.status ?? x.default_account_state);
  return {
    holders: toNum(x.holder_count),
    top10Pct: stats.top10Pct,
    top10EffectivePct: stats.top10EffectivePct,
    topHolders: goplusTopHolders(x.holders, { lowercase: false }),
    creatorAddress: creators[0]?.address ? String(creators[0].address) : null,
    ownerAddress: null,
    lpLockedPct: null, // Solana pools report LP burn per DEX program, not as a GoPlus LP holder list
    security: {
      honeypot: null,
      cannotSell: status(x.non_transferable),
      buyTax: null,
      sellTax: feeBps === null ? null : feeBps / 10_000,
      mintable: status(x.mintable),
      ownerRenounced: status(x.mintable) === false,
      hiddenOwner: null,
      canTakeBackOwnership: null,
      transferPausable: status(x.freezable),
      blacklist: null,
      slippageModifiable: status(x.transfer_fee_upgradable),
      proxy: null,
      openSource: null,
      trustList: flag01(x.trusted_token),
      // Solana token-program powers the validity gate reads.
      freezable: status(x.freezable),
      closable: status(x.closable),
      balanceMutable: status(x.balance_mutable_authority),
      nonTransferable: status(x.non_transferable),
      defaultFrozen: defaultState === null ? null : defaultState === '2',
      maliciousCreator: creators.length ? creators.some((c) => flag01(c?.malicious_address) === true) : null,
    },
  };
}

/* ----------------------------------------------------------------------------- Arkham (optional) */
/**
 * Arkham Intelligence — the wallet / entity intelligence layer of CRI (v0.5.4): net wallet flow,
 * accumulation vs distribution, exchange inflow/outflow bias, entity context. Persistence across
 * runs is computed from the radar's own history (application layer).
 *
 * Documented endpoint (docs.intel.arkm.com): GET {base}/token/top_flow/{pricingId}?timeLast=7d,
 * header `API-Key`, 1 request/second. Each row is an address intelligence object (with
 * `arkhamEntity` when labelled) plus the USD it received (`inUSD`) and sent (`outUSD`) in the window.
 * Without ARKHAM_API_KEY the provider reports NOT_CONFIGURED and the facts stay UNKNOWN (neutral).
 */
export const ARKHAM_BASE = 'https://api.arkm.com';
const PROTOCOL_TYPE = /(dex|amm|pool|bridge|lending|defi|yield|staking|derivative|perp|router|aggregator|mev|protocol)/;

/** Counterparty class: centralised exchange, DeFi protocol / pool (excluded from wallet bias), or wallet. */
export function arkhamClass(type) {
  const t = String(type ?? '').toLowerCase();
  if (!t) return 'wallet';
  if (t === 'cex' || t.includes('exchange')) return 'cex';
  if (PROTOCOL_TYPE.test(t)) return 'protocol';
  return 'wallet';
}

/**
 * Normalise top-flow rows into wallet-intelligence evidence.
 *  netflowRatio  (in − out) / (in + out) for non-exchange, non-protocol addresses: + = wallets accumulate
 *  exchangeBias  (withdrawals − deposits) / (withdrawals + deposits) on exchanges: + = coins leave exchanges
 */
export function normalizeTopFlows(rows, window = '7d') {
  const acc = { wallet: { in: 0, out: 0 }, cex: { in: 0, out: 0 }, protocol: { in: 0, out: 0 } };
  const entities = new Map();
  let total = 0;
  let labeled = 0;
  let addresses = 0;
  for (const r of rows ?? []) {
    const i = Math.max(0, toNum(r?.inUSD) ?? 0);
    const o = Math.max(0, toNum(r?.outUSD) ?? 0);
    if (!(i + o > 0)) continue;
    addresses += 1;
    const ent = r.address?.arkhamEntity ?? null;
    const label = ent?.name ?? r.address?.arkhamLabel?.name ?? null;
    const cls = arkhamClass(ent?.type);
    acc[cls].in += i;
    acc[cls].out += o;
    total += i + o;
    if (label) {
      labeled += i + o;
      const id = ent?.id ?? label;
      const e = entities.get(id) ?? { name: label, type: ent?.type ?? null, cls, inUsd: 0, outUsd: 0 };
      e.inUsd += i;
      e.outUsd += o;
      entities.set(id, e);
    }
  }
  const bias = (a, b) => (a + b > 0 ? (a - b) / (a + b) : null);
  const topEntities = [...entities.values()]
    .map((e) => ({ ...e, netUsd: e.inUsd - e.outUsd }))
    .sort((a, b) => Math.abs(b.netUsd) - Math.abs(a.netUsd))
    .slice(0, 6);
  return {
    window,
    addresses,
    walletInUsd: acc.wallet.in,
    walletOutUsd: acc.wallet.out,
    walletNetUsd: acc.wallet.in - acc.wallet.out,
    netflowRatio: bias(acc.wallet.in, acc.wallet.out),
    exchangeInUsd: acc.cex.in,
    exchangeOutUsd: acc.cex.out,
    exchangeNetUsd: acc.cex.in - acc.cex.out,
    exchangeBias: bias(acc.cex.out, acc.cex.in),
    protocolNetUsd: acc.protocol.in - acc.protocol.out,
    entityCount: entities.size,
    labeledShare: total > 0 ? labeled / total : null,
    topEntities,
  };
}

export function createArkham({ http, cfg, apiKey = null, baseUrl = ARKHAM_BASE }) {
  const window = cfg.window ?? '7d';
  const tokenFlows = async (pricingId) => {
    if (!apiKey) return notConfigured('arkham', '/token/top_flow/{id}', 'ARKHAM_API_KEY nesetat: fluxurile de portofele rămân necunoscute (neutru)');
    if (!cfg.enabled) return disabled('arkham', '/token/top_flow/{id}');
    const url = `${baseUrl.replace(/\/+$/, '')}/token/top_flow/${encodeURIComponent(pricingId)}?timeLast=${encodeURIComponent(window)}`;
    return mapResult(
      await http.getJson(url, opt('arkham', cfg, '/token/top_flow/{id}', {
        headers: { 'API-Key': apiKey },
        retries: 1,
        validate: (d) => Array.isArray(d) || Array.isArray(d?.flows) || Array.isArray(d?.data),
      })),
      (d) => normalizeTopFlows(Array.isArray(d) ? d : d.flows ?? d.data, window),
    );
  };
  /**
   * Address intelligence for holder labelling — the Level 2 slot of the platform model.
   * Documented: GET {base}/intelligence/address/{address}, header `API-Key`, 1 req/s. Each address
   * is one call, so the caller budgets: only the top holders of a deep-research asset are resolved,
   * and the result is merged into the classifier *above* the bundled eth-labels dataset.
   * Without a key this returns NOT_CONFIGURED and classification falls back to eth-labels, which is
   * why nothing in the project breaks when the trial expires.
   */
  const addresses = async (list, { max = 25 } = {}) => {
    const endpoint = '/intelligence/address/{address}';
    if (!apiKey) {
      return notConfigured('arkham', endpoint,
        'ARKHAM_API_KEY nesetat — etichetarea entităților se face din setul eth-labels inclus în repo; cheia Arkham (trial gratuit la cerere) adaugă tipul entității și numele');
    }
    if (!cfg.enabled) return disabled('arkham', endpoint);
    const base = baseUrl.replace(/\/+$/, '');
    const targets = [...new Set((list ?? []).filter(Boolean))].slice(0, max);
    if (!targets.length) return disabled('arkham', endpoint);
    const out = new Map();
    let okCount = 0;
    let last = null;
    for (const address of targets) {
      const r = await http.getJson(`${base}${endpoint.replace('{address}', encodeURIComponent(address))}`, opt('arkham', cfg, endpoint, {
        headers: { 'API-Key': apiKey },
        retries: 1,
        validate: (d) => d && typeof d === 'object',
      }));
      last = r;
      if (!r.ok) continue;
      okCount += 1;
      const d = r.data ?? {};
      const ent = d.arkhamEntity ?? d.entity ?? null;
      const lbl = d.arkhamLabel ?? d.label ?? null;
      if (!ent && !lbl) continue;
      out.set(String(address).toLowerCase(), {
        name: ent?.name ?? lbl?.name ?? null,
        entity: ent?.name ?? null,
        type: ent?.type ?? lbl?.type ?? null,
        id: ent?.id ?? null,
        cls: arkhamClass(ent?.type),
      });
    }
    if (!okCount) return last ?? notConfigured('arkham', endpoint, 'niciun răspuns valid');
    return {
      ok: true,
      status: 'OK',
      data: out,
      message: okCount < targets.length ? `parțial: ${okCount}/${targets.length} adrese rezolvate` : '',
      meta: { ...(last?.meta ?? {}), endpoint, records: out.size, requested: targets.length },
    };
  };

  return { id: 'arkham', keyed: Boolean(apiKey), tokenFlows, addresses };
}

/* ----------------------------------------------------------------------------- DefiLlama */
export function createDefiLlama({ http, cfg }) {
  const protocols = async () => {
    if (!cfg.enabled) return disabled('defillama', '/protocols');
    return mapResult(
      await http.getJson('https://api.llama.fi/protocols', opt('defillama', cfg, '/protocols', { validate: Array.isArray, timeoutMs: Math.max(cfg.timeoutMs, 40_000) })),
      (rows) => rows
        .filter((p) => p.gecko_id && isNum(toNum(p.tvl)))
        .map((p) => ({ id: String(p.id), name: p.name, slug: p.slug, geckoId: p.gecko_id, category: p.category, tvl: toNum(p.tvl), mcap: toNum(p.mcap), change1d: toNum(p.change_1d), change7d: toNum(p.change_7d), parentProtocol: p.parentProtocol ?? null })),
    );
  };
  const fees = async () => {
    if (!cfg.enabled) return disabled('defillama', '/overview/fees');
    return mapResult(
      await http.getJson('https://api.llama.fi/overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true', opt('defillama', cfg, '/overview/fees', { validate: (d) => Array.isArray(d?.protocols), timeoutMs: Math.max(cfg.timeoutMs, 40_000) })),
      (d) => d.protocols.map((p) => ({ defillamaId: p.defillamaId ? String(p.defillamaId) : null, parentProtocol: p.parentProtocol ?? null, slug: p.slug ?? null, name: p.name, total24h: toNum(p.total24h), total30d: toNum(p.total30d), change1m: toNum(p.change_1m) })),
    );
  };
  const dexs = async () => {
    if (!cfg.enabled) return disabled('defillama', '/overview/dexs');
    return mapResult(
      await http.getJson('https://api.llama.fi/overview/dexs?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true', opt('defillama', cfg, '/overview/dexs', { validate: (d) => Array.isArray(d?.protocols), timeoutMs: Math.max(cfg.timeoutMs, 40_000) })),
      (d) => d.protocols.map((p) => ({ defillamaId: p.defillamaId ? String(p.defillamaId) : null, parentProtocol: p.parentProtocol ?? null, slug: p.slug ?? null, name: p.name, total24h: toNum(p.total24h), total30d: toNum(p.total30d), change1m: toNum(p.change_1m) })),
    );
  };
  const revenue = async () => {
    if (!cfg.enabled) return disabled('defillama', '/overview/fees?dataType=dailyRevenue');
    return mapResult(
      await http.getJson('https://api.llama.fi/overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true&dataType=dailyRevenue', opt('defillama', cfg, '/overview/fees?dataType=dailyRevenue', { validate: (d) => Array.isArray(d?.protocols), timeoutMs: Math.max(cfg.timeoutMs, 40_000) })),
      (d) => d.protocols.map((p) => ({ defillamaId: p.defillamaId ? String(p.defillamaId) : null, parentProtocol: p.parentProtocol ?? null, slug: p.slug ?? null, name: p.name, total24h: toNum(p.total24h), total30d: toNum(p.total30d), change1m: toNum(p.change_1m) })),
    );
  };
  return { id: 'defillama', protocols, fees, dexs, revenue };
}
