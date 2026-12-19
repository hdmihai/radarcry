/**
 * NEWS adapter — crypto RSS feeds, free, keyless.
 *
 * Why RSS: X (no free tier), Reddit (registration closed Nov 2025),
 * CryptoPanic (needs auth). See social.js docstring for the same pattern.
 *
 * Uses fetchImpl directly (not http-client): RSS is pull-only XML with no
 * rate limits — no 429s, no quota accounting. Timeout via AbortSignal.
 *
 * Sources (free, keyless): CoinDesk, Cointelegraph, The Block, Decrypt.
 *
 * Output: { items: [{source, title, link, publishedAt, description}],
 *           fetchedAt, sourceCount, itemCount, errors? }
 *
 * Symbol filtering + sentiment happen in Python research layer
 * (services/analyst-python/research/social.py). Node stays fetch+parse.
 */

export const NEWS_SOURCES = [
  { name: 'coindesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { name: 'cointelegraph', url: 'https://cointelegraph.com/rss' },
  { name: 'theblock', url: 'https://www.theblock.co/rss.xml' },
  { name: 'decrypt', url: 'https://decrypt.co/feed' },
];

const FETCH_TIMEOUT_MS = 15_000;

function stripCdata(s) {
  return String(s ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

function stripHtml(s) {
  return String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function htmlUnescape(s) {
  return String(s ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

function extractTag(body, name) {
  const re = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i');
  const m = body.match(re);
  return m ? m[1] : null;
}

function extractLink(body) {
  const rss = body.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
  if (rss && rss[1].trim()) return rss[1].trim();
  const atom = body.match(/<link\b[^>]*href=["']([^"']+)["']/i);
  return atom ? atom[1] : null;
}

function parseDate(raw) {
  if (!raw) return null;
  const t = Date.parse(String(raw).trim());
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}


function parseItem(body) {
  const clean = stripCdata(body);
  const title = extractTag(clean, 'title');
  if (!title) return null;
  return {
    title: htmlUnescape(stripHtml(title)),
    link: htmlUnescape(extractLink(clean) ?? '') || null,
    publishedAt: parseDate(extractTag(clean, 'pubDate')),
    description: htmlUnescape(stripHtml(extractTag(clean, 'description') ?? '')),
  };
}

function parseAtomEntry(body) {
  const clean = stripCdata(body);
  const title = extractTag(clean, 'title');
  if (!title) return null;
  const dateRaw = extractTag(clean, 'updated') ?? extractTag(clean, 'published');
  return {
    title: htmlUnescape(stripHtml(title)),
    link: htmlUnescape(extractLink(clean) ?? '') || null,
    publishedAt: parseDate(dateRaw),
    description: htmlUnescape(stripHtml(
      extractTag(clean, 'summary') ?? extractTag(clean, 'content') ?? ''
    )),
  };
}

export function parseRss(xml) {
  const text = String(xml ?? '');
  const items = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = itemRe.exec(text))) {
    const it = parseItem(m[1]);
    if (it) items.push(it);
  }
  if (!items.length) {
    const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/g;
    while ((m = entryRe.exec(text))) {
      const it = parseAtomEntry(m[1]);
      if (it) items.push(it);
    }
  }
  return items;
}

async function fetchOne(fetchImpl, source) {
  try {
    const res = await fetchImpl(source.url, {
      method: 'GET',
      headers: {
        'user-agent': 'CRI-Radar/4.0 (+research-only; https://github.com/)',
        accept: 'application/rss+xml, application/xml, application/atom+xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { source: source.name, error: `HTTP ${res.status}`, items: [] };
    const xml = await res.text();
    return { source: source.name, items: parseRss(xml) };
  } catch (err) {
    return { source: source.name, error: err?.message ?? String(err), items: [] };
  }
}

export function createNews({ fetchImpl = globalThis.fetch, sources = NEWS_SOURCES } = {}) {
  return {
    async fetchAll() {
      const results = await Promise.all(sources.map((s) => fetchOne(fetchImpl, s)));
      const items = [];
      const errors = [];
      for (const r of results) {
        if (r.error) errors.push({ source: r.source, error: r.error });
        for (const it of r.items) items.push({ source: r.source, ...it });
      }
      return {
        items,
        fetchedAt: new Date().toISOString(),
        sourceCount: sources.length,
        itemCount: items.length,
        ...(errors.length ? { errors } : {}),
      };
    },
  };
}
