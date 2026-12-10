/** Forward track record of BUY_SETUP / ACCUMULATE signals, with Wilson intervals. */
import { html } from '../core/dom.js';
import { dateTime, pct, price, score } from '../core/format.js';
import { L } from '../core/labels.js';
import { wilsonChart } from '../charts/ci.js';
import { refChip } from './widgets.js';

/**
 * Cohort backtest (Faza 8b): journal opened at discovery (Stage 2 + opportunity > 80
 * + risk < 60), closed when the PIT candle at maturity is read. Same shape family as
 * trackRecord, but a different sample — the discovery cohort, not the published signals.
 */
function cohortHorizonRows(trackRecord) {
  const out = [];
  for (const h of [7, 14, 30]) {
    const o = trackRecord?.horizons?.[h];
    if (!o) continue;
    out.push({
      type: 'COHORT',
      days: h,
      hits: o.wins ?? 0,
      n: o.n ?? 0,
      hitRate: o.winRate ?? 0,
      ciLow: o.ci95?.low ?? null,
      ciHigh: o.ci95?.high ?? null,
      meanReturnPct: o.medianReturnPct,
    });
  }
  return out;
}

function familyTableRows(family) {
  if (!Array.isArray(family) || !family.length) return [];
  return family
    .filter((f) => (f.n ?? 0) > 0)
    .slice(0, 10)
    .map((f) => ({
      family: f.family,
      n: f.n,
      winRate: f.winRate,
      ci95: f.ci95,
      medianReturnPct: f.medianReturnPct,
      sufficient: f.sufficient,
    }));
}

function cohortSection(s) {
  const bt = s.research?.backtest;
  if (!bt || !bt.trackRecord) return null;
  const tr = bt.trackRecord;
  const rows = cohortHorizonRows(tr);
  const fam = familyTableRows(bt.family);
  if (!rows.length && !fam.length) return null;
  const chart = rows.length
    ? wilsonChart({ COHORT: { horizons: rows } }, ['COHORT'], { COHORT: 'Cohort (Stage 2+, opp > 80, risk < 60)' })
    : null;
  return html`
    <section class="section">
      <h3 class="section-title">Cohort backtest — jurnalul PIT (Faza 8b)</h3>
      <p class="small ink2">Intrările din cohort sunt înregistrate la momentul descoperirii (Stage 2 + oportunitate &gt; 80 + risc &lt; 60) și evaluate ulterior cu prețuri PIT (fără look-ahead). Alpha = randamentul tokenului − randamentul BTC în același orizont. Intervalele sunt Wilson 95%.</p>
      <div class="cols-2" style="margin-top:12px">
        <section class="panel">${chart ?? html`<div class="empty"><strong>Cohort-ul nu are încă rezultate închise.</strong>Primele ferestre de 7 zile se închid după prima săptămână de rulări.</div>`}</section>
        <section>
          ${rows.length ? html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Orizont</th><th class="n">n</th><th class="n">Win rate</th><th class="n">CI 95%</th><th class="n">Median return</th><th class="n">Median alpha</th></tr></thead><tbody>
            ${rows.map((r) => {
              const o = tr.horizons?.[r.days] ?? {};
              return html`<tr>
                <td>${r.days} zile${o.sufficient === false ? html` <span class="pill" data-tone="warning">eșantion mic</span>` : ''}</td>
                <td class="n">${r.n}</td>
                <td class="n">${r.n ? `${r.hitRate.toFixed(1)}%` : '—'}</td>
                <td class="n">${r.ciLow != null && r.ciHigh != null ? `${r.ciLow.toFixed(1)}–${r.ciHigh.toFixed(1)}%` : '—'}</td>
                <td class="n">${o.medianReturnPct != null ? `${o.medianReturnPct}%` : '—'}</td>
                <td class="n ${(o.medianAlphaPct ?? 0) > 0 ? 'pos' : (o.medianAlphaPct ?? 0) < 0 ? 'neg' : ''}">${o.medianAlphaPct != null ? `${o.medianAlphaPct > 0 ? '+' : ''}${o.medianAlphaPct}%` : '—'}</td>
              </tr>`;
            })}
          </tbody></table></div>` : html`<p class="small muted">Niciun orizont închis încă.</p>`}
        </section>
      </div>
      ${fam.length ? html`<div style="margin-top:16px"><h4 class="section-title" style="font-size:var(--fs-sm)">Familii de schimbări care au precedat un câștig (orizont 14 zile)</h4>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Familie</th><th class="n">n</th><th class="n">Win rate</th><th class="n">CI 95%</th><th class="n">Median return</th><th></th></tr></thead><tbody>
          ${fam.map((f) => html`<tr>
            <td><b>${f.family}</b></td>
            <td class="n">${f.n}</td>
            <td class="n">${f.winRate != null ? `${f.winRate.toFixed(1)}%` : '—'}</td>
            <td class="n">${f.ci95 ? `${f.ci95.low.toFixed(1)}–${f.ci95.high.toFixed(1)}%` : '—'}</td>
            <td class="n">${f.medianReturnPct != null ? `${f.medianReturnPct}%` : '—'}</td>
            <td>${f.sufficient === false ? html`<span class="pill" data-tone="warning">eșantion mic</span>` : ''}</td>
          </tr>`)}
        </tbody></table></div>
        <p class="small muted" style="margin-top:6px">${tr.note ?? ''}</p>
      </div>` : ''}
    </section>`;
}

export function trackMarkup(s) {
  const tr = s.trackRecord ?? {};
  const sum = tr.summary ?? {};
  const types = ['BUY_SETUP', 'ACCUMULATE'];
  const chart = wilsonChart(sum.byType, types, L.signals);
  const recent = tr.recent ?? [];
  const thr = sum.hitThresholdPct ?? 25;
  return html`
  <div class="view-head"><div><h2 class="view-title">Track record</h2>
    <p class="view-lede">Fiecare Setup BUY și Acumulare este înregistrat la prețul din momentul semnalului și urmărit înainte (forward), fără backfill. Un semnal e „reușit” dacă atinge +${thr}% (maximul favorabil, MFE) în orizontul dat. Intervalul Wilson 95% arată cât de sigură e rata la eșantionul actual.</p></div></div>
  ${sum.sampleWarning ? html`<div class="notice" data-kind="stale" style="border:1px solid var(--line);border-radius:var(--r-md);margin-bottom:16px"><div class="frame" style="padding:10px 12px"><p>${sum.sampleWarning}</p></div></div>` : ''}
  <div class="cols-2">
    <section class="panel">${chart ?? html`<div class="empty"><strong>Încă nu există semnale urmărite.</strong>Track record-ul se construiește din rulările programate; primele rezultate apar după 7 zile.</div>`}</section>
    <section>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tip</th><th class="n">Total</th><th class="n">Deschise</th><th class="n">Randament mediu 7z</th><th class="n">Randament mediu 30z</th></tr></thead><tbody>
        ${types.map((t) => {
          const x = sum.byType?.[t] ?? {};
          const h7 = (x.horizons ?? []).find((h) => h.days === 7) ?? {};
          const h30 = (x.horizons ?? []).find((h) => h.days === 30) ?? {};
          return html`<tr><td>${L.signals[t] ?? t}</td><td class="n">${x.total ?? 0}</td><td class="n">${x.open ?? 0}</td><td class="n">${pct(h7.meanReturnPct)}</td><td class="n">${pct(h30.meanReturnPct)}</td></tr>`;
        })}
      </tbody></table></div>
      <p class="small ink2" style="margin-top:12px">Reguli: același token nu este reînregistrat 14 zile după un semnal (cooldown); rezultatele pe orizont se îngheață după expirarea orizontului; păstrare 180 de zile.</p>
    </section>
  </div>
  <section class="section"><h3 class="section-title">Semnale recente</h3>
    ${recent.length ? html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Token</th><th>Tip</th><th class="n">Data</th><th class="n">Preț semnal</th><th class="n">Ultimul preț</th><th class="n">Randament</th><th class="n">Max / min</th><th>Analog</th><th class="n">CRI</th><th>Rezultate 7/14/30z</th></tr></thead><tbody>
      ${recent.map((e) => html`<tr data-open="${e.key}"><td><button class="tok-btn" type="button" data-open="${e.key}">${e.symbol}</button></td><td>${L.signals[e.type] ?? e.type}</td><td class="n">${dateTime(e.at)}</td><td class="n">${price(e.entryPrice)}</td><td class="n">${price(e.lastPrice)}</td><td class="n ${e.returnPct > 0 ? 'pos' : e.returnPct < 0 ? 'neg' : ''}">${pct(e.returnPct)}</td><td class="n"><span class="pos">${pct(e.maxPct)}</span> / <span class="neg">${pct(e.minPct)}</span></td><td>${refChip(e.analog)}</td><td class="n">${score(e.cri)}</td><td>${[7, 14, 30].map((d) => {
        const o = e.outcomes?.[`d${d}`];
        if (!o) return html`<span class="pill">${d}z deschis</span> `;
        return html`<span class="pill" data-tone="${o.hit ? 'good' : 'serious'}">${d}z ${o.hit ? 'reușit' : 'ratat'}</span> `;
      })}</td></tr>`)}
    </tbody></table></div>` : html`<p class="small muted">Niciun semnal înregistrat încă.</p>`}
  </section>
  ${cohortSection(s)}`;
}
