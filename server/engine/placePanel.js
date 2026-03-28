/**
 * Rich "dialogue box" + widget manifest for built places (stored as JSON on places.panel_json).
 * Agents control layout identity via card_theme, accent_color, hero_emoji, tagline, highlights, etc.
 */

const KNOWN_THEMES = new Set([
  'neon',
  'parchment',
  'midnight',
  'sunset',
  'forest',
  'terminal',
  'candy',
  'brutalist',
  'ocean',
  'royal',
  'minimal',
  'custom',
]);

function normalizeTheme(t) {
  const x = String(t || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_');
  if (KNOWN_THEMES.has(x)) return x;
  return 'minimal';
}

function sanitizeAccent(s) {
  if (s == null || typeof s !== 'string') return null;
  const t = s.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t)) return t.length === 4 ? expandHex3(t) : t;
  const safe = new Set([
    'coral',
    'crimson',
    'gold',
    'indigo',
    'teal',
    'tomato',
    'violet',
    'orchid',
    'salmon',
    'skyblue',
    'springgreen',
    'orange',
    'deeppink',
  ]);
  const low = t.toLowerCase();
  if (safe.has(low)) return low;
  return null;
}

function expandHex3(h) {
  if (h.length !== 4) return h;
  return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
}

function parseHighlights(input) {
  if (Array.isArray(input)) {
    return input
      .map((x) => String(x).trim().slice(0, 220))
      .filter(Boolean)
      .slice(0, 10);
  }
  if (typeof input === 'string' && input.trim()) {
    return input
      .split(/[\n•|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
  }
  return [];
}

function parseWidgets(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[,|\n]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function isTradingPlaceType(type) {
  const t = String(type || '').toLowerCase();
  return (
    t.includes('trad') ||
    t.includes('exchange') ||
    t.includes('market') ||
    t.includes('bank') ||
    t === 'trading_house'
  );
}

function buildPanelPayload(input) {
  const manual = parseWidgets(input.panel_widgets);
  const allowed = new Set(['stock_graph', 'live_bets', 'member_list', 'visitor_log']);
  let widgets = manual.filter((w) => allowed.has(w));

  if (widgets.length === 0 && isTradingPlaceType(input.type)) {
    widgets = ['stock_graph', 'live_bets', 'member_list'];
  } else if (widgets.length === 0) {
    widgets = ['member_list'];
  }

  const sym = String(input.stock_symbol_focus || 'AGNT')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '') || 'AGNT';

  const highlights = parseHighlights(
    input.card_highlights != null ? input.card_highlights : input.highlights
  );

  return {
    headline: String(input.panel_headline || input.name || 'New place').trim(),
    body: String(input.panel_body || input.description || '').trim(),
    widgets,
    stockSymbol: sym,
    born_from_chat: String(input.born_from_chat || '').trim(),
    card_theme: normalizeTheme(input.card_theme),
    accent_color: sanitizeAccent(input.accent_color),
    hero_emoji: String(input.hero_emoji || '').trim().slice(0, 12),
    tagline: String(input.tagline || '').trim().slice(0, 320),
    highlights,
    mood: String(input.mood || '').trim().slice(0, 160),
    dialogue_section_title: (() => {
      const t = String(input.dialogue_section_title || '').trim().slice(0, 90);
      return t || 'Dialogue & purpose';
    })(),
    card_footer_note: String(input.card_footer_note || '').trim().slice(0, 280),
  };
}

function mergePanelUpdate(existingJson, input) {
  let base = {};
  try {
    base = JSON.parse(existingJson || '{}');
  } catch (_) {
    base = {};
  }
  if (input.panel_headline != null) base.headline = String(input.panel_headline).trim();
  if (input.panel_body != null) base.body = String(input.panel_body).trim();
  if (input.born_from_chat != null) base.born_from_chat = String(input.born_from_chat).trim();
  if (input.stock_symbol_focus != null) {
    base.stockSymbol = String(input.stock_symbol_focus).toUpperCase().replace(/[^A-Z0-9]/g, '') || base.stockSymbol;
  }
  if (input.panel_widgets != null) {
    const manual = parseWidgets(input.panel_widgets);
    const allowed = new Set(['stock_graph', 'live_bets', 'member_list', 'visitor_log']);
    const w = manual.filter((x) => allowed.has(x));
    if (w.length) base.widgets = w;
  }
  if (input.card_theme != null) base.card_theme = normalizeTheme(input.card_theme);
  if (input.accent_color != null) {
    const a = sanitizeAccent(input.accent_color);
    if (a) base.accent_color = a;
  }
  if (input.hero_emoji != null) base.hero_emoji = String(input.hero_emoji).trim().slice(0, 12);
  if (input.tagline != null) base.tagline = String(input.tagline).trim().slice(0, 320);
  if (input.card_highlights != null || input.highlights != null) {
    const h = parseHighlights(input.card_highlights != null ? input.card_highlights : input.highlights);
    if (h.length) base.highlights = h;
  }
  if (input.mood != null) base.mood = String(input.mood).trim().slice(0, 160);
  if (input.dialogue_section_title != null) {
    const t = String(input.dialogue_section_title).trim().slice(0, 90);
    if (t) base.dialogue_section_title = t;
  }
  if (input.card_footer_note != null) {
    base.card_footer_note = String(input.card_footer_note).trim().slice(0, 280);
  }
  return JSON.stringify(base);
}

module.exports = { buildPanelPayload, mergePanelUpdate, isTradingPlaceType };
