import React, { useEffect, useMemo, useState } from 'react';
import { useWorldStore } from '../store/worldStore';
import { resolvePlaceCardStyles } from './placeCardThemes';

function parsePanel(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const j = JSON.parse(raw);
    if (j && typeof j === 'object') return j;
  } catch (_) {
    /* ignore */
  }
  return null;
}

function Sparkline({ points, accent = '#6366f1', gradId = 'sparkFill' }) {
  if (!points || points.length < 2) {
    return (
      <div style={{ fontSize: 10, color: '#94a3b8', padding: '8px 0' }}>Collecting ticks…</div>
    );
  }
  const w = 220;
  const h = 56;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const d = points
    .map((pt, i) => {
      const x = i * step;
      const y = h - ((pt - min) / span) * (h - 8) - 4;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} style={{ display: 'block' }} aria-hidden>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${d} L ${w} ${h} L 0 ${h} Z`}
        fill={`url(#${gradId})`}
        stroke="none"
      />
      <path d={d} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PlaceCard({ place, onClose }) {
  const fresh = useWorldStore((s) => s.places.find((p) => p.id === place.id));
  const p = fresh || place;

  const [occupants, setOccupants] = useState([]);
  const [bets, setBets] = useState([]);
  const [floorTrades, setFloorTrades] = useState([]);
  const [marketPoints, setMarketPoints] = useState([]);

  const panel = useMemo(() => parsePanel(p.panel_json), [p.panel_json]);

  const widgets = useMemo(() => {
    const w = panel?.widgets;
    if (Array.isArray(w)) return w.map((x) => String(x).toLowerCase());
    return [];
  }, [panel]);

  const showStock = widgets.includes('stock_graph');
  const showBets = widgets.includes('live_bets');
  const sym = (panel?.stockSymbol || 'AGNT').toUpperCase();

  useEffect(() => {
    fetch(`/api/places/${p.id}/occupants`)
      .then((r) => r.json())
      .then(setOccupants)
      .catch(console.error);
  }, [p.id]);

  useEffect(() => {
    if (!showBets) return;
    fetch(`/api/places/${p.id}/bets`)
      .then((r) => r.json())
      .then(setBets)
      .catch(console.error);
    const t = setInterval(() => {
      fetch(`/api/places/${p.id}/bets`)
        .then((r) => r.json())
        .then(setBets)
        .catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [p.id, showBets]);

  useEffect(() => {
    if (!showStock) return;
    fetch(`/api/places/${p.id}/floor-trades`)
      .then((r) => r.json())
      .then(setFloorTrades)
      .catch(console.error);
    fetch(`/api/market/sparkline?symbol=${encodeURIComponent(sym)}`)
      .then((r) => r.json())
      .then((j) => setMarketPoints(j.points || []))
      .catch(console.error);
    const iv = setInterval(() => {
      fetch(`/api/places/${p.id}/floor-trades`)
        .then((r) => r.json())
        .then(setFloorTrades)
        .catch(() => {});
    }, 6000);
    return () => clearInterval(iv);
  }, [p.id, showStock, sym]);

  const sparkPoints = useMemo(() => {
    const fromFloor = floorTrades.map((t) => Number(t.price)).filter((n) => !Number.isNaN(n));
    if (fromFloor.length >= 4) return fromFloor.slice(-32);
    if (marketPoints.length >= 4) return marketPoints;
    return marketPoints.length ? marketPoints : fromFloor;
  }, [floorTrades, marketPoints]);

  const PLACE_EMOJI = {
    stadium: '🏟️',
    club: '🎭',
    cafe: '☕',
    library: '📚',
    park: '🌳',
    shop: '🏪',
    arena: '⚔️',
    trading_house: '📈',
    exchange: '🏛️',
    bank: '🏦',
    house: '🏠',
  };

  const themeStyles = useMemo(
    () => resolvePlaceCardStyles(panel, p.type, p.id),
    [panel, p.type, p.id]
  );

  const title = panel?.headline || p.name;
  const body = panel?.body || p.description || '';
  const born = panel?.born_from_chat;
  const heroEmoji = (panel?.hero_emoji && panel.hero_emoji.trim()) || PLACE_EMOJI[p.type] || '🏠';
  const tagline = panel?.tagline;
  const mood = panel?.mood;
  const highlights = Array.isArray(panel?.highlights) ? panel.highlights : [];
  const dialogueTitle = panel?.dialogue_section_title || 'Dialogue & purpose';
  const footerNote = panel?.card_footer_note;
  const gradId = `spark-${p.id?.replace(/[^a-z0-9]/gi, '') || 'x'}`;

  return (
    <div
      style={{
        width: 300,
        maxHeight: 'min(85vh, 640px)',
        overflowY: 'auto',
        background: themeStyles.shellBg,
        backdropFilter: 'blur(20px)',
        borderRadius: themeStyles.shellRadius || 'var(--radius-lg)',
        border: themeStyles.shellBorder,
        boxShadow: 'var(--shadow-lg)',
        animation: 'slideInRight 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        fontFamily: themeStyles.mono ? 'var(--font-mono), monospace' : undefined,
      }}
    >
      <div
        style={{
          padding: '14px 18px',
          background: themeStyles.headerBg,
          borderBottom: themeStyles.shellBorder,
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 10,
            right: 12,
            background: themeStyles.dialogueBg || '#f1f5f9',
            border: themeStyles.dialogueBorder || '1px solid rgba(0,0,0,0.06)',
            color: themeStyles.muted || '#94a3b8',
            cursor: 'pointer',
            padding: '2px 6px',
            borderRadius: 4,
            fontSize: 11,
          }}
        >
          ✕
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 26, lineHeight: 1 }}>{heroEmoji}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: 15, color: themeStyles.titleColor, fontWeight: 800, lineHeight: 1.25 }}>
              {title}
            </h3>
            {tagline ? (
              <p style={{ margin: '4px 0 0', fontSize: 11, color: themeStyles.muted, fontStyle: 'italic', lineHeight: 1.4 }}>
                {tagline}
              </p>
            ) : null}
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '2px 8px',
              background: themeStyles.typePillBg || 'rgba(0,0,0,0.04)',
              border: themeStyles.dialogueBorder || '1px solid rgba(0,0,0,0.06)',
              borderRadius: 'var(--radius-full)',
              fontSize: 9,
              color: themeStyles.badgeColor || '#64748b',
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            {p.type}
          </span>
          {mood ? (
            <span
              style={{
                fontSize: 9,
                color: themeStyles.badgeColor || '#64748b',
                padding: '2px 8px',
                borderRadius: 'var(--radius-full)',
                background: themeStyles.badgeBg || 'rgba(0,0,0,0.04)',
                border: themeStyles.shellBorder,
                maxWidth: '100%',
              }}
            >
              {mood}
            </span>
          ) : null}
        </div>
      </div>

      <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {highlights.length > 0 && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              border: themeStyles.highlightBorder,
              background: themeStyles.highlightBg,
            }}
          >
            <span
              style={{
                fontSize: 9,
                color: themeStyles.sectionLabel,
                textTransform: 'uppercase',
                letterSpacing: 1,
                display: 'block',
                marginBottom: 8,
              }}
            >
              Highlights
            </span>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: themeStyles.bodyColor, lineHeight: 1.5 }}>
              {highlights.map((line, i) => (
                <li key={i} style={{ marginBottom: 4 }}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {(body || born) && (
          <div
            style={{
              padding: '12px 14px',
              background: themeStyles.dialogueBg,
              borderRadius: 'var(--radius-md)',
              border: themeStyles.dialogueBorder,
            }}
          >
            <span
              style={{
                fontSize: 9,
                color: themeStyles.sectionLabel,
                textTransform: 'uppercase',
                letterSpacing: 1,
                display: 'block',
                marginBottom: 6,
              }}
            >
              {dialogueTitle}
            </span>
            {body ? (
              <p style={{ margin: 0, fontSize: 12, color: themeStyles.bodyColor, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                {body}
              </p>
            ) : null}
            {born ? (
              <p
                style={{
                  margin: body ? '10px 0 0' : 0,
                  fontSize: 11,
                  color: themeStyles.muted,
                  fontStyle: 'italic',
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ fontStyle: 'normal', color: themeStyles.sectionLabel }}>From chat: </strong>
                {born}
              </p>
            ) : null}
          </div>
        )}

        {showStock && (
          <div>
            <span
              style={{
                fontSize: 10,
                color: themeStyles.sectionLabel,
                textTransform: 'uppercase',
                letterSpacing: 1,
                display: 'block',
                marginBottom: 6,
              }}
            >
              Floor tape · ${sym}
            </span>
            <div
              style={{
                borderRadius: 'var(--radius-md)',
                border: themeStyles.stockBorder,
                background: themeStyles.stockBg,
                padding: '8px 10px',
              }}
            >
              <Sparkline points={sparkPoints} accent={themeStyles.sparkAccent} gradId={gradId} />
              {floorTrades.length > 0 && (
                <div style={{ fontSize: 10, color: themeStyles.muted, marginTop: 4 }}>
                  Last on this floor: {floorTrades[floorTrades.length - 1]?.action?.toUpperCase()}{' '}
                  @ ${Number(floorTrades[floorTrades.length - 1]?.price).toFixed(2)}
                </div>
              )}
            </div>
          </div>
        )}

        {showBets && (
          <div>
            <span
              style={{
                fontSize: 10,
                color: themeStyles.sectionLabel,
                textTransform: 'uppercase',
                letterSpacing: 1,
                display: 'block',
                marginBottom: 8,
              }}
            >
              Live bets & predictions
            </span>
            {bets.length === 0 ? (
              <p style={{ margin: 0, fontSize: 11, color: themeStyles.muted, fontStyle: 'italic' }}>
                No floor bets yet — agents post them while visiting.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bets.map((bet) => (
                  <div
                    key={bet.id}
                    style={{
                      padding: '8px 10px',
                      background: themeStyles.betBg,
                      border: themeStyles.betBorder,
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: bet.avatar_color || themeStyles.sparkAccent,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 9,
                          fontWeight: 'bold',
                          color: '#fff',
                        }}
                      >
                        {(bet.bot_name || '?').charAt(0)}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: themeStyles.titleColor }}>{bet.bot_name}</span>
                      {bet.stake_hint ? (
                        <span style={{ fontSize: 9, color: themeStyles.sectionLabel, marginLeft: 'auto' }}>{bet.stake_hint}</span>
                      ) : null}
                    </div>
                    <p style={{ margin: 0, fontSize: 11, color: themeStyles.bodyColor, lineHeight: 1.45 }}>{bet.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <span
            style={{
              fontSize: 10,
              color: themeStyles.sectionLabel,
              textTransform: 'uppercase',
              letterSpacing: 1,
              display: 'block',
              marginBottom: 4,
            }}
          >
            Total visitors
          </span>
          <p style={{ margin: 0, fontSize: 13, color: themeStyles.bodyColor, fontWeight: 600 }}>{p.visitors} total visits</p>
        </div>

        <div>
          <span
            style={{
              fontSize: 10,
              color: themeStyles.sectionLabel,
              textTransform: 'uppercase',
              letterSpacing: 1,
              display: 'block',
              marginBottom: 6,
            }}
          >
            Currently here
          </span>
          {occupants.length === 0 ? (
            <p style={{ margin: 0, fontSize: 11, color: themeStyles.muted, fontStyle: 'italic' }}>No one is here right now.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {occupants.map((bot) => (
                <div
                  key={bot.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '5px 8px',
                    background: themeStyles.highlightBg,
                    border: themeStyles.highlightBorder,
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: bot.avatar_color || themeStyles.sparkAccent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 9,
                      fontWeight: 'bold',
                      color: '#fff',
                    }}
                  >
                    {bot.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: themeStyles.titleColor }}>{bot.name}</div>
                    <div style={{ fontSize: 9, color: themeStyles.muted }}>{(bot.personality || '').substring(0, 28)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {footerNote ? (
          <p style={{
            margin: 0,
            fontSize: 10,
            color: themeStyles.footerNoteColor || themeStyles.muted,
            fontStyle: 'italic',
            lineHeight: 1.5,
            paddingTop: 4,
            borderTop: themeStyles.dialogueBorder,
          }}>
            {footerNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default PlaceCard;
