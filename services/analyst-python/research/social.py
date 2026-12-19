"""Social sentiment research — VADER + crypto lexicon + per-symbol aggregation.

VADER's default lexicon is trained on general English; crypto jargon like
"rallies", "inflows", "dump", "rug" is missing. We extend it locally with
~30 common terms (see CRYPTO_LEXICON). Pure compute — no I/O, no network.

Session 2 wiring: reads data/raw/news.json + data/latest.json,
writes data/research/social.json (via __main__.py).
"""
from __future__ import annotations
import re
from datetime import datetime, timezone
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

CRYPTO_LEXICON = {
    # Positive
    'rally': 1.5, 'rallies': 1.5, 'rallying': 1.5, 'rallied': 1.5,
    'surge': 1.8, 'surges': 1.8, 'surging': 1.8, 'surged': 1.8,
    'soar': 2.0, 'soars': 2.0, 'soaring': 2.0, 'soared': 2.0,
    'pump': 2.0, 'pumps': 2.0, 'pumping': 2.0, 'pumped': 2.0,
    'moon': 2.5, 'moons': 2.5, 'mooning': 2.5,
    'bullish': 2.0, 'breakout': 1.5, 'breakouts': 1.5,
    'inflow': 1.5, 'inflows': 1.5, 'adoption': 1.5,
    # Negative
    'crash': -2.5, 'crashes': -2.5, 'crashing': -2.5, 'crashed': -2.5,
    'dump': -2.0, 'dumps': -2.0, 'dumping': -2.0, 'dumped': -2.0,
    'bearish': -2.0,
    'plunge': -2.0, 'plunges': -2.0, 'plunging': -2.0,
    'selloff': -2.0, 'selloffs': -2.0,
    'outflow': -1.5, 'outflows': -1.5,
    'liquidation': -2.0, 'liquidations': -2.0,
    'hack': -3.0, 'hacked': -3.0, 'exploit': -3.0, 'exploited': -3.0,
    'rugpull': -3.5,
}

_analyzer = SentimentIntensityAnalyzer()
_analyzer.lexicon.update(CRYPTO_LEXICON)
_DAY_MS = 86_400_000


def _parse_iso(ts):
    if not ts:
        return None
    try:
        return int(datetime.fromisoformat(ts.replace('Z', '+00:00')).timestamp() * 1000)
    except (ValueError, TypeError):
        return None


def _matcher(symbol, name=''):
    sym = (symbol or '').strip()
    nm = (name or '').strip()
    if not sym:
        return lambda t: False
    esc = re.escape(sym)
    cashtag = re.compile(rf'\${esc}\b', re.IGNORECASE)
    bare = re.compile(rf'\b{esc}\b') if len(sym) >= 3 else None
    name_re = re.compile(rf'\b{re.escape(nm)}\b', re.IGNORECASE) if len(nm) >= 4 and nm.lower() != sym.lower() else None

    def matcher(text):
        t = text or ''
        return bool(
            cashtag.search(t)
            or (bare and bare.search(t))
            or (name_re and name_re.search(t))
        )
    return matcher


def compute_social(items, symbols, now_ms=None):
    if now_ms is None:
        now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
    out = {}
    for entry in symbols or []:
        sym = entry.get('symbol', '')
        if not sym:
            continue
        match = _matcher(sym, entry.get('name', ''))
        hits = []
        for it in items or []:
            text = f"{it.get('title', '')} {it.get('description', '')}"
            if not match(text):
                continue
            ts = _parse_iso(it.get('publishedAt', ''))
            vs = _analyzer.polarity_scores(it.get('title', ''))
            hits.append({
                'title': it.get('title', ''),
                'source': it.get('source', ''),
                'at': it.get('publishedAt'),
                'atMs': ts,
                'compound': vs.get('compound', 0.0),
            })
        m7 = [h for h in hits if h['atMs'] and now_ms - h['atMs'] <= 7 * _DAY_MS]
        m30 = [h for h in hits if h['atMs'] and now_ms - h['atMs'] <= 30 * _DAY_MS]
        if not m7:
            sentiment_out, narrative = 0.0, 0.0
        else:
            sentiment_out = sum(h['compound'] for h in m7) / len(m7)
            volume = min(100.0, len(m7) * 20.0)
            sent_score = (sentiment_out + 1.0) * 50.0
            narrative = round(0.6 * volume + 0.4 * sent_score, 1)
        out[sym] = {
            'mentions7d': len(m7),
            'mentions30d': len(m30),
            'sentimentScore': round(sentiment_out, 3),
            'narrativeMomentumScore': narrative,
            'latest': sorted(hits, key=lambda h: h['atMs'] or 0, reverse=True)[:5],
        }
    return out
