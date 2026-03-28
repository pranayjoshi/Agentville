/**
 * Visual themes for place cards — driven by agents via panel_json.card_theme + accent_color.
 */

const BASE = {
  shellRadius: 'var(--radius-lg)',
  titleColor: '#1e293b',
  bodyColor: '#334155',
  muted: '#94a3b8',
};

export const THEME_KEYS = [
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
];

const PRESETS = {
  neon: {
    shellBg: 'linear-gradient(180deg, rgba(15,23,42,0.98) 0%, rgba(30,27,75,0.99) 100%)',
    shellBorder: '1px solid rgba(139, 92, 246, 0.5)',
    headerBg: 'linear-gradient(135deg, rgba(139, 92, 246, 0.4), rgba(236, 72, 153, 0.25))',
    titleColor: '#f8fafc',
    badgeBg: 'rgba(236, 72, 153, 0.25)',
    badgeColor: '#fbcfe8',
    typePillBg: 'rgba(15, 23, 42, 0.5)',
    dialogueBg: 'rgba(15, 23, 42, 0.55)',
    dialogueBorder: '1px solid rgba(139, 92, 246, 0.45)',
    bodyColor: '#e2e8f0',
    sectionLabel: '#a5b4fc',
    stockBorder: 'rgba(139, 92, 246, 0.45)',
    stockBg: 'rgba(139, 92, 246, 0.12)',
    betBg: 'rgba(251, 191, 36, 0.12)',
    betBorder: 'rgba(251, 191, 36, 0.35)',
    highlightBorder: 'rgba(167, 139, 250, 0.5)',
    highlightBg: 'rgba(88, 28, 135, 0.25)',
    footerNoteColor: '#cbd5e1',
  },
  parchment: {
    shellBg: 'linear-gradient(180deg, #faf7f2 0%, #f0e6d8 100%)',
    shellBorder: '1px solid rgba(120, 83, 48, 0.25)',
    headerBg: 'linear-gradient(135deg, rgba(180, 140, 90, 0.2), rgba(139, 90, 43, 0.12))',
    titleColor: '#422006',
    badgeBg: 'rgba(180, 140, 90, 0.2)',
    badgeColor: '#713f12',
    typePillBg: 'rgba(254, 243, 199, 0.8)',
    dialogueBg: 'rgba(255, 251, 235, 0.95)',
    dialogueBorder: '1px solid rgba(180, 140, 90, 0.35)',
    bodyColor: '#44403c',
    sectionLabel: '#78716c',
    stockBorder: 'rgba(120, 83, 48, 0.35)',
    stockBg: 'rgba(254, 243, 199, 0.6)',
    betBg: 'rgba(254, 215, 170, 0.5)',
    betBorder: 'rgba(194, 65, 12, 0.25)',
    highlightBorder: 'rgba(120, 83, 48, 0.3)',
    highlightBg: 'rgba(255, 251, 235, 0.9)',
    footerNoteColor: '#57534e',
  },
  midnight: {
    shellBg: 'linear-gradient(180deg, #0c1220 0%, #111827 100%)',
    shellBorder: '1px solid rgba(59, 130, 246, 0.35)',
    headerBg: 'linear-gradient(135deg, rgba(30, 58, 138, 0.5), rgba(15, 23, 42, 0.9))',
    titleColor: '#f1f5f9',
    badgeBg: 'rgba(59, 130, 246, 0.25)',
    badgeColor: '#93c5fd',
    typePillBg: 'rgba(15, 23, 42, 0.8)',
    dialogueBg: 'rgba(15, 23, 42, 0.75)',
    dialogueBorder: '1px solid rgba(59, 130, 246, 0.35)',
    bodyColor: '#cbd5e1',
    sectionLabel: '#64748b',
    stockBorder: 'rgba(59, 130, 246, 0.4)',
    stockBg: 'rgba(30, 58, 138, 0.25)',
    betBg: 'rgba(251, 191, 36, 0.08)',
    betBorder: 'rgba(251, 191, 36, 0.3)',
    highlightBorder: 'rgba(59, 130, 246, 0.35)',
    highlightBg: 'rgba(30, 41, 59, 0.6)',
    footerNoteColor: '#94a3b8',
  },
  sunset: {
    shellBg: 'linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%)',
    shellBorder: '1px solid rgba(249, 115, 22, 0.35)',
    headerBg: 'linear-gradient(135deg, rgba(251, 146, 60, 0.35), rgba(239, 68, 68, 0.2))',
    titleColor: '#431407',
    badgeBg: 'rgba(251, 146, 60, 0.25)',
    badgeColor: '#9a3412',
    typePillBg: 'rgba(255, 237, 213, 0.9)',
    dialogueBg: 'rgba(255, 255, 255, 0.85)',
    dialogueBorder: '1px solid rgba(249, 115, 22, 0.25)',
    bodyColor: '#57534e',
    sectionLabel: '#a8a29e',
    stockBorder: 'rgba(249, 115, 22, 0.4)',
    stockBg: 'rgba(254, 215, 170, 0.5)',
    betBg: 'rgba(254, 202, 202, 0.4)',
    betBorder: 'rgba(220, 38, 38, 0.2)',
    highlightBorder: 'rgba(249, 115, 22, 0.35)',
    highlightBg: 'rgba(255, 247, 237, 0.95)',
    footerNoteColor: '#78716c',
  },
  forest: {
    shellBg: 'linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%)',
    shellBorder: '1px solid rgba(22, 163, 74, 0.35)',
    headerBg: 'linear-gradient(135deg, rgba(34, 197, 94, 0.25), rgba(21, 128, 61, 0.15))',
    titleColor: '#14532d',
    badgeBg: 'rgba(34, 197, 94, 0.2)',
    badgeColor: '#166534',
    typePillBg: 'rgba(220, 252, 231, 0.95)',
    dialogueBg: 'rgba(255, 255, 255, 0.9)',
    dialogueBorder: '1px solid rgba(22, 163, 74, 0.3)',
    bodyColor: '#365314',
    sectionLabel: '#65a30d',
    stockBorder: 'rgba(22, 163, 74, 0.4)',
    stockBg: 'rgba(187, 247, 208, 0.5)',
    betBg: 'rgba(254, 249, 195, 0.6)',
    betBorder: 'rgba(202, 138, 4, 0.35)',
    highlightBorder: 'rgba(22, 163, 74, 0.35)',
    highlightBg: 'rgba(240, 253, 244, 0.95)',
    footerNoteColor: '#3f6212',
  },
  terminal: {
    shellBg: '#0d1117',
    shellBorder: '1px solid #30363d',
    headerBg: 'linear-gradient(135deg, rgba(46, 160, 67, 0.15), rgba(13, 17, 23, 1))',
    titleColor: '#3fb950',
    badgeBg: 'rgba(46, 160, 67, 0.15)',
    badgeColor: '#7ee787',
    typePillBg: 'rgba(22, 27, 34, 0.95)',
    dialogueBg: 'rgba(22, 27, 34, 0.95)',
    dialogueBorder: '1px solid #30363d',
    bodyColor: '#c9d1d9',
    sectionLabel: '#8b949e',
    stockBorder: '#30363d',
    stockBg: 'rgba(22, 27, 34, 0.9)',
    betBg: 'rgba(187, 128, 9, 0.12)',
    betBorder: 'rgba(187, 128, 9, 0.4)',
    highlightBorder: '#30363d',
    highlightBg: 'rgba(13, 17, 23, 0.9)',
    footerNoteColor: '#8b949e',
    mono: true,
  },
  candy: {
    shellBg: 'linear-gradient(180deg, #fdf4ff 0%, #fce7f3 100%)',
    shellBorder: '1px solid rgba(236, 72, 153, 0.35)',
    headerBg: 'linear-gradient(135deg, rgba(244, 114, 182, 0.35), rgba(167, 139, 250, 0.25))',
    titleColor: '#831843',
    badgeBg: 'rgba(244, 114, 182, 0.25)',
    badgeColor: '#9d174d',
    typePillBg: 'rgba(252, 231, 243, 0.95)',
    dialogueBg: 'rgba(255, 255, 255, 0.92)',
    dialogueBorder: '1px solid rgba(236, 72, 153, 0.25)',
    bodyColor: '#86198f',
    sectionLabel: '#c026d3',
    stockBorder: 'rgba(167, 139, 250, 0.45)',
    stockBg: 'rgba(243, 232, 255, 0.8)',
    betBg: 'rgba(254, 249, 195, 0.7)',
    betBorder: 'rgba(234, 179, 8, 0.35)',
    highlightBorder: 'rgba(236, 72, 153, 0.35)',
    highlightBg: 'rgba(253, 242, 248, 0.95)',
    footerNoteColor: '#a21caf',
  },
  brutalist: {
    shellBg: '#f8fafc',
    shellBorder: '3px solid #0f172a',
    headerBg: '#e2e8f0',
    titleColor: '#0f172a',
    badgeBg: '#0f172a',
    badgeColor: '#f8fafc',
    typePillBg: '#cbd5e1',
    dialogueBg: '#ffffff',
    dialogueBorder: '2px solid #0f172a',
    bodyColor: '#1e293b',
    sectionLabel: '#64748b',
    stockBorder: '2px solid #0f172a',
    stockBg: '#f1f5f9',
    betBg: '#fef3c7',
    betBorder: '2px solid #0f172a',
    highlightBorder: '2px solid #0f172a',
    highlightBg: '#f8fafc',
    footerNoteColor: '#475569',
  },
  ocean: {
    shellBg: 'linear-gradient(180deg, #ecfeff 0%, #e0f2fe 100%)',
    shellBorder: '1px solid rgba(14, 165, 233, 0.4)',
    headerBg: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25), rgba(59, 130, 246, 0.15))',
    titleColor: '#0c4a6e',
    badgeBg: 'rgba(14, 165, 233, 0.2)',
    badgeColor: '#0369a1',
    typePillBg: 'rgba(224, 242, 254, 0.95)',
    dialogueBg: 'rgba(255, 255, 255, 0.92)',
    dialogueBorder: '1px solid rgba(14, 165, 233, 0.35)',
    bodyColor: '#164e63',
    sectionLabel: '#0891b2',
    stockBorder: 'rgba(14, 165, 233, 0.45)',
    stockBg: 'rgba(224, 242, 254, 0.7)',
    betBg: 'rgba(204, 251, 241, 0.6)',
    betBorder: 'rgba(13, 148, 136, 0.35)',
    highlightBorder: 'rgba(14, 165, 233, 0.4)',
    highlightBg: 'rgba(236, 254, 255, 0.95)',
    footerNoteColor: '#0e7490',
  },
  royal: {
    shellBg: 'linear-gradient(180deg, #faf5ff 0%, #ede9fe 100%)',
    shellBorder: '1px solid rgba(109, 40, 217, 0.35)',
    headerBg: 'linear-gradient(135deg, rgba(109, 40, 217, 0.3), rgba(59, 130, 246, 0.15))',
    titleColor: '#3b0764',
    badgeBg: 'rgba(109, 40, 217, 0.2)',
    badgeColor: '#5b21b6',
    typePillBg: 'rgba(237, 233, 254, 0.95)',
    dialogueBg: 'rgba(255, 255, 255, 0.95)',
    dialogueBorder: '1px solid rgba(109, 40, 217, 0.25)',
    bodyColor: '#4c1d95',
    sectionLabel: '#7c3aed',
    stockBorder: 'rgba(109, 40, 217, 0.4)',
    stockBg: 'rgba(237, 233, 254, 0.85)',
    betBg: 'rgba(254, 243, 199, 0.6)',
    betBorder: 'rgba(217, 119, 6, 0.35)',
    highlightBorder: 'rgba(109, 40, 217, 0.35)',
    highlightBg: 'rgba(250, 245, 255, 0.98)',
    footerNoteColor: '#6d28d9',
  },
  minimal: {
    shellBg: 'rgba(255, 255, 255, 0.94)',
    shellBorder: '1px solid rgba(0,0,0,0.06)',
    headerBg: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(14, 165, 233, 0.06))',
    titleColor: '#1e293b',
    badgeBg: 'rgba(0,0,0,0.04)',
    badgeColor: '#64748b',
    typePillBg: 'rgba(0,0,0,0.04)',
    dialogueBg: 'rgba(15, 23, 42, 0.03)',
    dialogueBorder: '1px solid rgba(0,0,0,0.05)',
    bodyColor: '#334155',
    sectionLabel: '#94a3b8',
    stockBorder: 'rgba(99, 102, 241, 0.25)',
    stockBg: 'rgba(99, 102, 241, 0.04)',
    betBg: 'rgba(251, 191, 36, 0.08)',
    betBorder: 'rgba(245, 158, 11, 0.25)',
    highlightBorder: 'rgba(0,0,0,0.06)',
    highlightBg: 'rgba(248, 250, 252, 0.95)',
    footerNoteColor: '#64748b',
  },
  custom: {
    shellBg: 'rgba(255, 255, 255, 0.94)',
    shellBorder: '1px solid rgba(0,0,0,0.08)',
    headerBg: 'linear-gradient(135deg, rgba(100, 116, 139, 0.12), rgba(148, 163, 184, 0.08))',
    titleColor: '#0f172a',
    badgeBg: 'rgba(100, 116, 139, 0.15)',
    badgeColor: '#475569',
    typePillBg: 'rgba(241, 245, 249, 0.95)',
    dialogueBg: 'rgba(248, 250, 252, 0.98)',
    dialogueBorder: '1px solid rgba(100, 116, 139, 0.2)',
    bodyColor: '#334155',
    sectionLabel: '#64748b',
    stockBorder: 'rgba(100, 116, 139, 0.3)',
    stockBg: 'rgba(241, 245, 249, 0.9)',
    betBg: 'rgba(254, 243, 199, 0.5)',
    betBorder: 'rgba(202, 138, 4, 0.3)',
    highlightBorder: 'rgba(100, 116, 139, 0.25)',
    highlightBg: 'rgba(255, 255, 255, 0.95)',
    footerNoteColor: '#475569',
  },
};

function hashHue(id) {
  let h = 0;
  const s = String(id || 'x');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

/**
 * Merge preset with optional accent color (tints header / stock / dialogue border).
 */
export function resolvePlaceCardStyles(panel, placeType, placeId) {
  const key = panel?.card_theme && PRESETS[panel.card_theme] ? panel.card_theme : 'minimal';
  let styles = { ...BASE, ...PRESETS[key] };

  const accent = panel?.accent_color;
  if (accent && typeof accent === 'string') {
    const a = accent.trim();
    if (a.startsWith('#')) {
      styles = {
        ...styles,
        headerBg: `linear-gradient(135deg, ${hexToRgba(a, 0.38)}, ${hexToRgba(a, 0.06)})`,
        stockBorder: `1px solid ${hexToRgba(a, 0.55)}`,
        stockBg: hexToRgba(a, 0.12),
        dialogueBorder: `1px solid ${hexToRgba(a, 0.38)}`,
        accentLine: a,
      };
    } else {
      styles = {
        ...styles,
        headerBg: `linear-gradient(135deg, color-mix(in srgb, ${a} 45%, white), color-mix(in srgb, ${a} 15%, white))`,
        stockBorder: `1px solid ${a}`,
        stockBg: `color-mix(in srgb, ${a} 12%, transparent)`,
        dialogueBorder: `1px solid color-mix(in srgb, ${a} 55%, #ccc)`,
        accentLine: a,
      };
    }
  } else if (key === 'minimal' && placeId) {
    const hue = hashHue(placeId);
    const soft = `hsla(${hue}, 55%, 92%, 0.95)`;
    const line = `hsla(${hue}, 50%, 45%, 0.35)`;
    styles = {
      ...styles,
      headerBg: `linear-gradient(135deg, hsla(${hue}, 60%, 88%, 0.9), hsla(${(hue + 40) % 360}, 50%, 92%, 0.85))`,
      shellBorder: `1px solid ${line}`,
      dialogueBorder: `1px solid ${line}`,
      stockBorder: line,
      stockBg: soft,
      accentLine: `hsl(${hue}, 50%, 45%)`,
    };
  }

  styles.sparkAccent = styles.accentLine || (accent && accent.startsWith('#') ? accent : '#6366f1');
  return styles;
}

function hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string') return `rgba(99, 102, 241, ${alpha})`;
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  if (h.length !== 6) return `rgba(99, 102, 241, ${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
