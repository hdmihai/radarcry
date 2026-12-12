/**
 * Frontend smoke test without a browser: the view modules are pure functions from the published
 * contract to markup, so every view and every research card can be rendered in Node.
 * Guards against crashes and against leaking "undefined" / "NaN" into the dashboard.
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { runFixtureDays } from '../fixture-run.js';
import { indexSnapshot } from '../../frontend/assets/js/core/store.js';
import { initLabels } from '../../frontend/assets/js/core/labels.js';
import { opportunitiesMarkup } from '../../frontend/assets/js/views/opportunities.js';
import { radarMarkup } from '../../frontend/assets/js/views/radar.js';
import { analogsMarkup } from '../../frontend/assets/js/views/analogs.js';
import { catalystsMarkup } from '../../frontend/assets/js/views/catalysts.js';
import { derivativesMarkup, narrativesMarkup } from '../../frontend/assets/js/views/markets.js';
import { trackMarkup } from '../../frontend/assets/js/views/track.js';
import { healthMarkup } from '../../frontend/assets/js/views/health.js';
import { sevenDayMoversMarkup } from '../../frontend/assets/js/views/seven-day-movers.js';
import { methodologyMarkup } from '../../frontend/assets/js/views/methodology.js';
import { marketStrip, noticeMarkup, notices, topMeta } from '../../frontend/assets/js/views/shell.js';
import { discoveryMarkup, discoveryState } from '../../frontend/assets/js/views/discovery.js';
import { futuresMarkup, futuresState } from '../../frontend/assets/js/views/futures.js';
import { researchMarkup, researchState } from '../../frontend/assets/js/views/research.js';
import { parityMarkup } from '../../frontend/assets/js/views/parity.js';
import { drawerMarkup } from '../../frontend/assets/js/views/drawer.js';
import { validityMarkup, validityState } from '../../frontend/assets/js/views/validity.js';
import { forecastMarkup } from '../../frontend/assets/js/views/forecast.js';
import { agentMarkup, agentState } from '../../frontend/assets/js/views/agent.js';
import { bannerMarkup, chatMarkup, chatState, headMarkup, sideMarkup, threadMarkup } from '../../frontend/assets/js/views/chat.js';
import { identificationEfficiency } from '../../agent/domain/identification.js';
import { createFixturePorts } from '../../agent/adapters/fixtures.js';
import { runAll } from '../../agent/application/monitor.js';
import { loadAgentConfig } from '../../agent/main.js';
import { ROOT } from '../fixture-run.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validityBadge } from '../../frontend/assets/js/views/widgets.js';
import { esc, html, tip } from '../../frontend/assets/js/core/dom.js';

let run;
let snap;
before(async () => {
  run = await runFixtureDays({ days: 3 });
  snap = indexSnapshot(JSON.parse(JSON.stringify(run.snapshots.at(-1))));
  initLabels(snap.methodology);
});
after(async () => run?.cleanup());

const clean = (name, markup) => {
  const s = String(markup);
  assert.ok(s.length > 200, `${name} rendered almost nothing`);
  for (const bad of ['undefined', 'NaN', '[object Object]']) assert.equal(s.includes(bad), false, `${name} leaks "${bad}"`);
  return s;
};

test('escaping: interpolated values are escaped, tooltips are escaped exactly once', () => {
  assert.equal(String(html`<b>${'<img onerror=x>'}</b>`), '<b>&lt;img onerror=x&gt;</b>');
  assert.equal(String(tip(html`<b>${'a&b'}</b>`)), esc('<b>a&amp;b</b>'));
  assert.equal(String(html`<i data-tip="${tip('x<y')}"></i>`), '<i data-tip="x&amp;lt;y"></i>');
});

test('every view renders from the contract', () => {
  for (const [name, fn] of Object.entries({ opportunitiesMarkup, discoveryMarkup, futuresMarkup, researchMarkup, parityMarkup, radarMarkup, analogsMarkup, catalystsMarkup, derivativesMarkup, narrativesMarkup, trackMarkup, healthMarkup, methodologyMarkup, validityMarkup, forecastMarkup, topMeta, marketStrip })) {
    clean(name, fn(snap));
  }
  const n = notices(snap);
  assert.ok(n.some((x) => x.kind === 'demo'), 'fixture snapshots announce DEMO mode');
  clean('notices', noticeMarkup(n));
});

test('every research card renders, on desktop and narrow layouts', () => {
  for (const c of snap.candidates) {
    const wide = clean(`drawer ${c.symbol}`, drawerMarkup(c, snap));
    if (c.depth === 'deep' && c.chart?.h4?.length) assert.ok(wide.includes('Structură 4H'), `${c.symbol} deep card shows the 4H chart`);
    if (!c.chart) assert.ok(wide.includes('Fără lumânări'), `${c.symbol} explains the missing candles`);
  }
  const deep = snap.candidates.find((c) => c.depth === 'deep');
  clean('drawer narrow', drawerMarkup(deep, snap, { narrow: true }));
});

test('research card shows Arkham wallet intelligence, or how to enable it', () => {
  const withFlows = snap.candidates.find((c) => c.onchain?.walletFlows);
  assert.ok(withFlows, 'demo snapshot carries Arkham flows');
  const card = clean('drawer arkham', drawerMarkup(withFlows, snap));
  assert.ok(card.includes('Fluxuri portofele și entități'));
  const noKey = { ...snap, health: { ...snap.health, providers: snap.health.providers.map((p) => (p.id === 'arkham' ? { ...p, status: 'NOT_CONFIGURED' } : p)) } };
  const bare = { ...withFlows, onchain: { ...withFlows.onchain, walletFlows: null } };
  assert.ok(String(drawerMarkup(bare, noKey)).includes('ARKHAM_API_KEY'));
});


/* ─────────────────────── the three primary sections, in every state they can reach ─────────── */

test('the Small-Cap Radar renders under every filter and never lands on a blank screen', () => {
  const before = discoveryState.filter;
  try {
    for (const f of [null, 'answer', 'early', 'simultaneous', 'all']) {
      discoveryState.filter = f;
      const markup = clean(`discovery[${f ?? 'auto'}]`, discoveryMarkup(snap));
      assert.ok(markup.includes('Small-Cap Radar'));
      // The question itself is on the screen, verbatim: it is what the section answers.
      assert.ok(markup.includes('mișcarea să devină evidentă'), 'the question is printed on the screen');
    }
    // With the default (auto) filter the screen shows rows whenever any bucket has them.
    discoveryState.filter = null;
    const auto = String(discoveryMarkup(snap));
    if ((snap.discovery?.rows ?? []).length) {
      assert.ok(auto.includes('dcard') || auto.includes('Niciun proiect'), 'either rows or an explained empty state');
      assert.ok(auto.includes('dcard'), 'the auto filter resolves to a bucket that has rows');
    }
  } finally {
    discoveryState.filter = before;
  }
});

test('a discovery card shows the three-part test, the thesis and the invalidators', () => {
  const rows = snap.discovery?.rows ?? [];
  assert.ok(rows.length > 0, 'the demo snapshot carries discovery rows');
  const before = discoveryState.filter;
  try {
    discoveryState.filter = 'all';
    const markup = String(discoveryMarkup(snap));
    assert.ok(markup.includes('Ce s-a schimbat'), 'what changed');
    assert.ok(markup.includes('Scor, factor cu factor'), 'the score is broken down');
    assert.ok(markup.includes('Ce ar invalida teza'), 'the risks that would falsify the thesis');
    assert.ok(markup.includes('Verifică manual'), 'the manual verification path per platform');
    // Every row states its stage, which is half of the candidate test.
    for (const r of rows.slice(0, 5)) assert.ok(markup.includes(`Stage ${r.verdict.stage}`), `${r.symbol} shows its stage`);
  } finally {
    discoveryState.filter = before;
  }
});

test('the Futures Radar renders graded and ungraded, and prints the hard filters it applied', () => {
  const before = futuresState.only;
  try {
    for (const only of [null, 'graded', 'all']) {
      futuresState.only = only;
      const markup = clean(`futures[${only ?? 'auto'}]`, futuresMarkup(snap));
      assert.ok(markup.includes('Futures Radar'));
      assert.ok(markup.includes('25') && markup.includes('30'), 'the block weights are visible');
    }
    futuresState.only = 'all';
    const all = String(futuresMarkup(snap));
    const capped = (snap.futures?.rows ?? []).filter((r) => r.grade.caps.length || r.grade.blocked.length);
    if (capped.length) assert.ok(all.includes('Filtru dur activ') || all.includes('Notă plafonată'), 'an applied hard filter is shown, not hidden');
    // Research-only is stated on the screen that could most easily be mistaken for a trading tool.
    assert.ok(all.includes('nu execută'), 'the screen states that nothing is executed');
  } finally {
    futuresState.only = before;
  }
});

test('the Deep Research dossier renders for every project that has a full file', () => {
  const rows = (snap.discovery?.rows ?? []).filter((r) => r.onchain?.holderTable || r.comparison);
  assert.ok(rows.length > 0, 'the demo snapshot carries at least one full dossier');
  const before = researchState.key;
  try {
    for (const r of rows.slice(0, 6)) {
      researchState.key = r.key;
      const markup = clean(`dossier ${r.symbol}`, researchMarkup(snap));
      assert.ok(markup.includes('Răspunsul la întrebarea proiectului'), `${r.symbol} answers the question explicitly`);
      assert.ok(markup.includes('Teza, în proză'), `${r.symbol} has a readable thesis`);
      assert.ok(markup.includes('Toți invalidatorii'), `${r.symbol} lists every invalidator`);
      assert.ok(markup.includes('Verificare manuală pe platforme'), `${r.symbol} offers the manual path`);
      if (r.onchain.holderTable) {
        assert.ok(markup.includes('clasificați în actori'), `${r.symbol} classifies its holders`);
        assert.ok(markup.includes('Top 10 efectiv'), `${r.symbol} shows effective concentration`);
      }
    }
    // An unknown key falls back to the first available dossier rather than rendering nothing.
    researchState.key = 'does-not-exist';
    clean('dossier fallback', researchMarkup(snap));
  } finally {
    researchState.key = before;
  }
});

test('the parity screen publishes the matrix, the gaps and the free-plan consumption', () => {
  const markup = clean('parity', parityMarkup(snap));
  assert.ok(markup.includes('permanent'), 'the permanent figure is labelled as such');
  assert.ok(markup.includes('cu cheile gratuite opționale'));
  assert.ok(markup.includes('atins în această rulare'));
  assert.ok(markup.includes('Matricea de capabilități'));
  assert.ok(markup.includes('Chei gratuite'), 'every optional key is listed with its signup step');
  for (const s of snap.methodology?.secrets ?? []) assert.ok(markup.includes(s.env), `${s.env} is documented on the screen`);
  if (snap.quota) assert.ok(markup.includes('Consumul planurilor gratuite'));
});

test('the dashboard states the free-only, research-only policy wherever it matters', () => {
  assert.equal(snap.meta.policy.unknownIsBearish, false);
  assert.equal(snap.meta.policy.subscriptionsUsed, false);
  assert.equal(snap.meta.policy.freeOnly, true);
  assert.equal(snap.meta.scope.tradeExecution, false);
  // Every provider in the health table declares the free plan it runs on.
  for (const p of snap.health.providers) assert.ok(p.plan && p.plan.length > 3, `${p.id} declares its plan`);
});

/* ─────────────────────── the whole horizon: list rows and the Univers screen ─────────────────── */

test('the Small-Cap Radar renders every level of evidence and pages the long list', () => {
  const rows = snap.discovery?.rows ?? [];
  const levels = new Set(rows.map((r) => r.detail));
  assert.ok(levels.has('full'), 'the top of the ranking carries the full file');
  const before = { ...discoveryState };
  try {
    discoveryState.filter = 'all';
    discoveryState.shown = 10_000;
    const all = clean('discovery[all levels]', discoveryMarkup(snap));
    if (levels.has('list')) assert.ok(all.includes('data-detail="list"'), 'list rows render as compact cards');
    discoveryState.shown = 30;
    const paged = String(discoveryMarkup(snap));
    if (rows.length > 30) assert.ok(paged.includes('data-dmore'), 'a long list is paged');
    const unpublished = (snap.discovery.analysed ?? 0) - rows.length;
    if (unpublished > 0) assert.ok(paged.includes('#/univers'), 'and points to the Univers screen for the rest of the horizon');
  } finally {
    Object.assign(discoveryState, before);
  }
});

test('the Univers screen renders while loading, once loaded, and when the table is missing', async () => {
  const { universeMarkup, universeState, decodeTable } = await import('../../frontend/assets/js/views/universe.js');
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const saved = { ...universeState };
  try {
    universeState.status = 'loading';
    assert.ok(String(universeMarkup(snap)).includes('Se încarcă'), 'a loading state, not a blank screen');

    const doc = JSON.parse(await readFile(join(run.outDir, 'universe.json'), 'utf8'));
    universeState.status = 'ready';
    universeState.data = { ...doc, assetRows: decodeTable(doc.assets), futuresRows: decodeTable(doc.futures) };
    for (const [k, v] of [['alpha', 'ALL'], ['alpha', 'ANY'], ['alpha', 'BOTH'], ['only', 'perps'], ['only', 'simultaneous'], ['sort', 'opportunity'], ['sort', 'mcap'], ['stage', '1']]) {
      universeState[k] = v;
      clean(`univers[${k}=${v}]`, universeMarkup(snap));
    }
    universeState.alpha = 'ALL';
    universeState.only = 'ALL';
    universeState.stage = 'ALL';
    universeState.sort = 'rank';
    universeState.valid = 'ALL';
    universeState.shown = 10_000;
    const table = String(universeMarkup(snap));
    assert.ok(table.includes('Gate Alpha'), 'the Alpha programmes are visible per row');
    universeState.shown = 100;
    assert.ok(String(universeMarkup(snap)).includes('data-umore') || doc.assets.rows.length <= 100, 'a long table is paged');
    universeState.tab = 'futures';
    assert.ok(clean('univers[futures]', universeMarkup(snap)).includes('Nivele de research'));

    universeState.status = 'error';
    universeState.error = 'HTTP 404';
    assert.ok(String(universeMarkup(snap)).includes('HTTP 404'));
    assert.ok(String(universeMarkup({ ...snap, meta: { ...snap.meta, universe: undefined } })).includes('nu are încă'), 'an older snapshot explains the missing table');
  } finally {
    Object.assign(universeState, saved);
  }
});

/* ─────────────────────── the validity gate on every screen that lists projects ─────────────── */

test('the Validare screen lists the rules, the counts and every project held back, with the reason', () => {
  const v = snap.validity;
  assert.ok(v, 'the demo snapshot carries the gate');
  const saved = { ...validityState };
  try {
    validityState.tab = 'rejected';
    validityState.q = '';
    const rejected = clean('validare[rejected]', validityMarkup(snap));
    assert.ok(rejected.includes('Validare'));
    for (const c of v.checks) assert.ok(rejected.includes(c.label), `the rule "${c.label}" is printed`);
    assert.ok(rejected.includes('„Necunoscut” nu înseamnă „respins”'), 'unknown is not bearish, on the screen');
    if (v.rejected.length) assert.ok(rejected.includes(v.rejected[0].symbol), 'the first rejected project is listed');
    validityState.tab = 'pending';
    const pending = clean('validare[pending]', validityMarkup(snap));
    if (v.pending.length) assert.ok(pending.includes(v.pending[0].symbol));
    validityState.q = 'zzzz-nothing';
    assert.ok(String(validityMarkup(snap)).includes('Șterge căutarea'), 'an empty search explains itself');
    assert.ok(String(validityMarkup({ ...snap, validity: undefined })).includes('nu are încă'), 'an older snapshot explains the missing gate');
  } finally {
    Object.assign(validityState, saved);
  }
});

test('every listed project carries its verdict: Small-Cap Radar, CRI radar, dossier, research card, methodology', () => {
  const rows = snap.discovery?.rows ?? [];
  assert.ok(rows.every((r) => r.validity?.status === 'VALID'), 'only verified projects on the Small-Cap Radar');
  const before = discoveryState.filter;
  try {
    discoveryState.filter = 'all';
    const disc = String(discoveryMarkup(snap));
    assert.ok(disc.includes('verificat'), 'the badge is on the cards');
    assert.ok(disc.includes('Verificare de validitate'), 'with the checks one click away');
    assert.ok(disc.includes('#/validare'), 'and the way to the projects held back');
  } finally {
    discoveryState.filter = before;
  }
  const radar = String(radarMarkup(snap));
  assert.ok(radar.includes('verificarea de validitate'), 'the radar says its rows passed the gate');
  assert.ok(radar.includes('vpill'), 'with a compact verdict per row');
  const dossier = rows.find((r) => r.onchain?.holderTable || r.comparison);
  if (dossier) {
    const savedKey = researchState.key;
    researchState.key = dossier.key;
    try {
      assert.ok(String(researchMarkup(snap)).includes('Verificarea de validitate'), 'the dossier shows the gate');
    } finally {
      researchState.key = savedKey;
    }
  }
  const card = String(drawerMarkup(snap.candidates[0], snap));
  assert.ok(card.includes('Verificare de validitate'), 'the research card shows the gate');
  assert.ok(card.includes('<dt>Spot</dt>'), 'and every spot market it is listed on');
  const method = String(methodologyMarkup(snap));
  assert.ok(method.includes('Poarta de validitate'), 'the methodology explains the gate');
  // Regression: since contract v4 the legacy weights moved under methodology.similarity and the
  // signal thresholds were no longer published, so this screen printed "CRI ≥ ," with no number.
  const sig = snap.methodology.thresholds.signals;
  assert.ok(sig?.buySetup?.minCri > 0, 'the signal thresholds are published');
  assert.ok(method.includes(`CRI ≥ ${sig.buySetup.minCri}`), 'and printed');
  assert.ok(!/≥ ,|≥ <|cu {2}puncte/.test(method), 'no threshold is left blank');
  assert.ok(method.includes('Similaritate LAB/BTW/AGT'), 'the domain weights are drawn');
  assert.ok(method.includes('Float circulant'), 'the fingerprint features are listed');
});

test('the validity badge: verified, verified with warnings, pending, rejected', () => {
  const checks = [{ key: 'scope', label: 'Capitalizare', status: 'PASS', detail: '50 mil $' }];
  assert.equal(String(validityBadge(null)), '');
  assert.match(String(validityBadge({ status: 'VALID', label: 'verificat', checks, warnings: [] })), /verificat<\/span>$/);
  assert.match(String(validityBadge({ status: 'VALID', label: 'verificat', checks, warnings: ['a', 'b'] })), /verificat · 2 atenționări/);
  assert.match(String(validityBadge({ status: 'REJECTED', label: 'respins', checks, warnings: [] })), /data-tone="serious"/);
  assert.match(String(validityBadge({ status: 'PENDING', label: 'în verificare', checks, warnings: [] }, { compact: true })), /în verificare/);
});

test('the Univers screen shows only verified projects by default, and every held-back one on request', async () => {
  const { universeMarkup, universeState, decodeTable } = await import('../../frontend/assets/js/views/universe.js');
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const saved = { ...universeState };
  try {
    const doc = JSON.parse(await readFile(join(run.outDir, 'universe.json'), 'utf8'));
    universeState.status = 'ready';
    universeState.data = { ...doc, assetRows: decodeTable(doc.assets), futuresRows: decodeTable(doc.futures) };
    universeState.tab = 'assets';
    universeState.shown = 10_000;
    universeState.valid = 'V';
    const rows = universeState.data.assetRows;
    const verified = clean('univers[V]', universeMarkup(snap));
    assert.ok(verified.includes('id="uvalid"'), 'the validity filter is offered');
    const rejected = rows.filter((r) => r.valid === 'R');
    if (rejected.length) assert.equal(verified.includes(`>${rejected[0].symbol}<`), rows.some((r) => r.valid === 'V' && r.symbol === rejected[0].symbol), 'a rejected project is not in the default view');
    universeState.valid = 'R';
    const held = clean('univers[R]', universeMarkup(snap));
    if (rejected.length) {
      assert.ok(held.includes('respins'), 'rejected rows say so');
      assert.ok(held.includes(`>${rejected[0].symbol}<`));
    }
    universeState.valid = 'P';
    clean('univers[P]', universeMarkup(snap));

    // A table published before the gate has no validity column: every row stays visible.
    const fields = doc.assets.fields.filter((f) => !['valid', 'validWhy', 'validWarn'].includes(f));
    const idx = fields.map((f) => doc.assets.fields.indexOf(f));
    const old = { ...doc, assets: { fields, rows: doc.assets.rows.map((r) => idx.map((i) => r[i])) } };
    universeState.data = { ...old, assetRows: decodeTable(old.assets), futuresRows: decodeTable(old.futures) };
    universeState.valid = 'V';
    const legacy = clean('univers[legacy]', universeMarkup(snap));
    assert.ok(!legacy.includes('id="uvalid"'), 'no filter without the column');
    assert.ok(legacy.includes(`${universeState.data.assetRows.length} proiecte`) || legacy.includes(`${universeState.data.assetRows.length.toLocaleString('ro-RO')} proiecte`), 'all rows shown');
  } finally {
    Object.assign(universeState, saved);
  }
});

test('the forecast is on every screen that lists a project, and its own screen shows the learning list', () => {
  const f = snap.forecast;
  assert.ok(f, 'the demo snapshot carries the forecast');
  const page = clean('prognoza', forecastMarkup(snap));
  assert.ok(page.includes('Lista de învățare'), 'the learning list is shown');
  for (const w of f.winners.filter((x) => x.status === 'CONFIRMED').slice(0, 3)) assert.ok(page.includes(`>${w.symbol}<`), `${w.symbol} listed`);
  assert.ok(page.includes('bază ≥100× de la prețul zilei'), 'the base rate is stated, for the event the forecast is about');
  assert.ok(page.includes('Validarea în afara eșantionului'), 'and its out-of-sample check');
  assert.ok(page.includes('nu este un sfat financiar'), 'and what the number is not');
  assert.ok(!/NaN|undefined/.test(page));
  assert.ok(String(forecastMarkup({ ...snap, forecast: undefined })).includes('nu are încă'), 'an older snapshot explains the missing forecast');

  const before = discoveryState.filter;
  try {
    discoveryState.filter = 'all';
    assert.ok(String(discoveryMarkup(snap)).includes('fcpill'), 'the Small-Cap Radar cards carry the forecast');
  } finally {
    discoveryState.filter = before;
  }
  const card = String(drawerMarkup(snap.candidates.find((c) => c.forecast), snap));
  assert.ok(card.includes('Prognoză ≥100×'), 'the research card has its forecast section');
  const dossierRow = (snap.discovery?.rows ?? []).find((r) => (r.onchain?.holderTable || r.comparison) && r.forecast);
  if (dossierRow) {
    const savedKey = researchState.key;
    researchState.key = dossierRow.key;
    try {
      assert.ok(String(researchMarkup(snap)).includes('Prognoză: ≥100× și ≥20×'), 'the dossier has its forecast panel');
    } finally {
      researchState.key = savedKey;
    }
  }
});

test('the Agent AI screen renders while loading, without a report, and with one — every gate, cadence, efficiency, learning, identification, rules, self-evaluation, chat', async () => {
  const saved = { ...agentState };
  const dir = await mkdtemp(join(tmpdir(), 'cri-agent-view-'));
  try {
    agentState.status = 'loading';
    assert.ok(String(agentMarkup()).includes('Se încarcă'));
    agentState.status = 'error';
    agentState.error = 'agentul nu a publicat încă un raport';
    assert.ok(String(agentMarkup()).includes('npm run agent:demo'), 'the missing report explains how it appears');

    const at = Date.parse(run.snapshots.at(-1).meta.generatedAt) + 3_600_000;
    const cfg = await loadAgentConfig(ROOT);
    cfg.mode = 'demo';
    const clock = { now: () => at };
    const ports = createFixturePorts({ anchorMs: at, clock, stateDir: run.stateDir, dataDir: run.outDir, memoryDir: join(dir, 'm'), reportDir: join(dir, 'r') });
    const { report } = await runAll({ ports, cfg, nowMs: at, limits: { scanMaxMinutes: 22, topN: 1000 }, logger: { info() {}, warn() {}, debug() {} } });
    agentState.status = 'ready';
    agentState.data = JSON.parse(JSON.stringify(report));
    const page = clean('agent', agentMarkup());
    for (const g of report.gates.slice(0, 5)) assert.ok(page.includes(g.title), `gate ${g.id} listed`);
    assert.ok(page.includes('Cadența reală față de cron'));
    assert.ok(page.includes('Eficiența față de soluțiile profesionale'));
    assert.ok(page.includes('Ce a învățat din istoric'));
    assert.ok(page.includes('permisiuni contents: write'), 'the fix learned from the history is shown');
    assert.ok(page.includes('Calibrarea prognozei'));
    assert.ok(page.includes('Rezumat'));
    assert.ok(page.includes('Eficiența identificării — radarul indică proiectele corecte?'));
    assert.ok(page.includes('Nicio observație cu orizontul încheiat încă'), 'three days of scans: no 72-hour horizon has passed yet');
    // With a history whose horizons have passed, the tier table appears.
    const T0 = Date.parse('2026-10-01T00:00:00Z');
    const series = new Map(Array.from({ length: 12 }, (_, a) => [`cg:x${a}`, Array.from({ length: 40 }, (_, i) => ({ t: T0 + i * 6 * 3_600_000, price: a < 4 ? 1.25 ** Math.floor(i / 12) : 1, v: { stage: a < 4 ? 2 : 1, opp: a < 4 ? 65 : 30, risk: 40, families: 2 } }))]));
    const withHistory = JSON.parse(JSON.stringify(report));
    withHistory.identification = { short: { ...identificationEfficiency(series, { nowMs: T0 + 40 * 6 * 3_600_000, horizonH: 72, threshold: 0.2 }), label: '+20% în 72 de ore' }, note: 'Notă.' };
    agentState.data = withHistory;
    const tiersPage = clean('agent-tiers', agentMarkup());
    assert.ok(tiersPage.includes('Bandă TIMPURIU (60–75)'), 'the tiers of the identification table');
    agentState.data = JSON.parse(JSON.stringify(report));
    assert.ok(page.includes('Reguli fundamentale de evaluare și monitorizare'));
    for (const id of ['P-1', 'ID-1', 'FC-4', 'MON-1']) assert.ok(page.includes(`<code>${id}</code>`), `rule ${id} listed`);
    assert.ok(page.includes('Auto-evaluarea capacității de învățare'));
    assert.ok(page.includes('Vorbește cu agentul — gratuit'));
    assert.ok(page.includes('În cuvintele tale, fără comenzi'), 'plain language first');
    assert.ok(page.includes('titlu începe cu „Agent”'), 'where to talk on GitHub');
    assert.ok(page.includes('/agent cod'), 'how to ask for code');
    // A report published before these sections existed still renders.
    const older = JSON.parse(JSON.stringify(report));
    delete older.identification;
    delete older.rules;
    delete older.selfEval;
    agentState.data = older;
    const olderPage = clean('agent-older', agentMarkup());
    assert.ok(olderPage.includes('Regulile fundamentale apar după prima rulare'));
  } finally {
    Object.assign(agentState, saved);
    await rm(dir, { recursive: true, force: true });
  }
});

test('chat: offline it says how to start the agent and keeps the draft; online it shows the history, the thread and the typing state', () => {
  Object.assign(chatState, { mode: 'local', reason: 'local', status: 'offline', base: null, tried: ['http://127.0.0.1:8787'], convs: [], activeId: null, title: '', messages: [], sending: false, error: null, draft: 'ce <b>șanse</b> are LAB?', filter: '', sideOpen: false, settings: false, token: '' });
  const off = String(chatMarkup(snap));
  clean('chat (offline)', off);
  assert.match(off, /npm run agent:serve/);
  assert.match(off, /Agentul local nu răspunde/);
  assert.ok(off.includes('ce &lt;b&gt;șanse&lt;/b&gt; are LAB?'), 'the draft is escaped');

  const now = new Date().toISOString();
  Object.assign(chatState, {
    status: 'online',
    convs: [{ id: 'aaaaaaaa-1', title: 'Starea <radarului>', pinned: true, count: 4, updatedAt: now, preview: 'cum stă radarul?' }, { id: 'bbbbbbbb-2', title: 'Prognoză LAB', pinned: false, count: 2, updatedAt: now, preview: 'de ce?' }],
    activeId: 'aaaaaaaa-1',
    title: 'Starea <radarului>',
    messages: [
      { id: 1, role: 'user', text: 'cum stă radarul?', at: now },
      { id: 2, role: 'agent', text: 'Radarul e în risk-off.\n\nNiciun setup confirmat.\n\n— Agentul AI al CRI Radar — răspuns din raportul meu. Cercetare, nu sfat financiar.', at: now },
    ],
    draft: '',
  });
  const on = String(chatMarkup(snap));
  clean('chat (online)', on);
  assert.ok(on.includes('Starea &lt;radarului&gt;'), 'titles are escaped');
  assert.match(on, /data-chat-pin="aaaaaaaa-1"/, 'the open conversation shows pin, rename, download and delete');
  assert.ok(!/data-chat-fb/.test(on), 'verdict buttons exist only for the hosted assistant');
  assert.match(on, /data-chat-delete/);
  assert.ok(!/data-chat-delete="bbbbbbbb-2"/.test(on), 'only the open conversation has actions');
  assert.match(on, /class="chat-sign"/, 'the signature line is apart from the text');
  assert.ok(!on.includes('cri-agent-chat'));

  chatState.sending = true;
  chatState.progress = 'Înțeleg întrebarea…';
  const busy = String(threadMarkup());
  assert.match(busy, /data-pending="1"/);
  assert.match(busy, /Înțeleg întrebarea…/);
  assert.match(String(chatMarkup(snap)), /id="chat-send"[^>]*disabled/);
  chatState.sending = false;

  chatState.filter = 'prognoz';
  const filtered = String(sideMarkup());
  assert.ok(filtered.includes('Prognoză LAB') && !filtered.includes('Starea'));
  chatState.filter = '';
  assert.match(String(headMarkup()), /conectat/);
  assert.equal(String(bannerMarkup()).trim(), '', 'no banner while connected');
});

test('seven-day-movers: renders without leaks and covers every mover', () => {
  const movers = snap.discovery?.sevenDayMovers ?? [];
  const markup = String(sevenDayMoversMarkup(snap));
  for (const bad of ['undefined', 'NaN', '[object Object]']) {
    assert.equal(markup.includes(bad), false, `seven-day-movers leaks "${bad}"`);
  }
  assert.ok(markup.includes('Top 7 zile — creșteri realizate'), 'includes header');
  for (const m of movers) {
    if (m.symbol) assert.ok(markup.includes(String(m.symbol)), `row for ${m.symbol} missing`);
  }
});

test('runners: potential runners render every candidate with factors, rules and risks', async () => {
  const { runnersState, runnersMarkup } = await import('../../frontend/assets/js/views/runners.js');
  const { SCREENS } = await import('../../frontend/assets/js/screens.js');
  assert.equal(typeof SCREENS['runners'].enter, 'function', 'screen loads data/runners.json on enter');
  runnersState.status = 'idle';
  assert.match(String(runnersMarkup()), /Se încarcă/);
  const doc = {
    generatedAt: '2026-11-18T08:00:00Z', horizonDays: 7,
    target: { fwdMaxReturn: 0.5, definition: 'runner = maximul din următoarele 7 zile ≥ +50%' },
    universe: { assets: 400, runnerEvents: 900 },
    metrics: { engine: 'LightGBM 4.7.0', auc: 0.78, prAuc: 0.21, baseRate: 0.06, precisionAt10: 0.24, liftTop1pct: 4.1, folds: [{}], validation: 'walk-forward' },
    factors: [{ key: 'vol_z30', label: 'Volum anormal', auc: 0.71, runnersText: '+2.1σ', othersText: '+0.1σ', significant: true, direction: 'mai mare', thresholdText: '+1.5σ', lift: 2.4, hint: 'x' }],
    rules: [{ id: 'R1', text: 'Volum anormal > +1.5σ ȘI Funding ≤ 0', conds: [], precision: 0.31, lift: 5.2, support: 80, recall: 0.1 }],
    references: [{ symbol: 'EVAA', resolved: true, date: '2026-11-12', gain: 2.9, factors: [{ label: 'OI 7z', text: '+155%', percentile: 99 }] }, { symbol: 'SAMD', resolved: false, note: 'nerezolvat' }],
    events: [{ key: 'cg:evaa-protocol', symbol: 'EVAA', date: '2026-11-12', gain: 2.9, factors: [{ label: 'OI 7z', text: '+155%', percentile: 99 }] }],
    candidates: [{
      key: 'cg:x', symbol: 'XRUN', name: 'X Runner', chain: 'bsc', marketCap: 4e7, volume24h: 9e6, asOf: '2026-11-18', partialDay: true,
      probability: 0.31, lift: 5.1, tier: 'A', stage: 'PRE', stageWhy: 'încă neaprins', rank: 1,
      drivers: [{ key: 'vol_z30', label: 'Volum anormal', family: 'volum', text: '+3.0σ', contribution: 0.8, runnersMedian: '+2.1σ', othersMedian: '+0.1σ' }],
      factors: [{ key: 'vol_z30', label: 'Volum anormal', family: 'volum', text: '+3.0σ', contribution: 0.8 }, { key: 'rsi_14', label: 'RSI 14', family: 'momentum', text: '55', contribution: -0.1 }],
      rulesMatched: ['R1'], similarTo: [{ symbol: 'IRYS', date: '2026-10-20', gain: 11, similarity: 0.7 }],
      references: [{ symbol: 'EVAA', date: '2026-11-12', gain: 2.9, similarity: 0.82 }],
      context: { spot: ['Gate', 'MEXC'], perps: 2, korean: true, alpha: 'B', catalysts: ['explozie de open interest'] },
      risks: [{ key: 'unlock', label: 'verifică deblocările', severity: 'info' }, { key: 'rsi', label: 'RSI 85', severity: 'medium' }],
    }],
    notes: ['Nu e recomandare de investiții.'],
  };
  runnersState.status = 'ready';
  runnersState.data = doc;
  const markup = String(runnersMarkup());
  for (const bad of ['undefined', 'NaN', '[object Object]']) assert.equal(markup.includes(bad), false, `runners leaks "${bad}"`);
  for (const want of ['XRUN', '31%', 'A ×5.1', 'pre-aprindere', 'Volum anormal', 'R1', 'EVAA', '82%', 'RSI 85', 'toți factorii (2)', 'SAMD', 'nerezolvat']) {
    assert.ok(markup.includes(want), `missing "${want}"`);
  }
  assert.equal(markup.includes('verifică deblocările</span>'), false, 'info risks stay out of the risk column');
  assert.equal(SCREENS['runners'].count(), 1);
  runnersState.status = 'error';
  runnersState.error = 'data/runners.json nu există încă';
  assert.match(String(runnersMarkup()), /nu există încă/);
});
