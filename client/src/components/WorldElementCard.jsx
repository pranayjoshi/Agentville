import React from 'react';

const KIND_EMOJIS = {
  fountain: '⛲', monument: '🗿', garden: '🌺', plaza: '🏛️',
  bridge: '🌉', art: '🎨', pavilion: '🏕️', lighthouse: '🗼',
  market: '🧺', clock: '🕰️', gazebo: '⛺', sculpture: '🗿',
  bench: '🪑', statue: '🗽', tree: '🌲', tower: '🗼', well: '🪣',
};

function kindEmoji(kind) {
  const k = String(kind || '').toLowerCase();
  for (const [key, em] of Object.entries(KIND_EMOJIS)) {
    if (k.includes(key)) return em;
  }
  return '✨';
}

const KIND_COLORS = {
  fountain: '#3b82f6', monument: '#6b7280', garden: '#22c55e',
  plaza: '#a855f7', bridge: '#f59e0b', art: '#ec4899',
  pavilion: '#10b981', lighthouse: '#f97316', market: '#ef4444',
  clock: '#6366f1', sculpture: '#8b5cf6',
};

function kindColor(kind) {
  const k = String(kind || '').toLowerCase();
  for (const [key, color] of Object.entries(KIND_COLORS)) {
    if (k.includes(key)) return color;
  }
  return '#6366f1';
}

export function WorldElementCard({ element, onClose }) {
  if (!element) return null;
  const color = kindColor(element.kind);
  const emoji = kindEmoji(element.kind);
  const kindLabel = String(element.kind || '').replace(/_/g, ' ');

  return (
    <div style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      border: `1.5px solid ${color}33`,
      borderRadius: 'var(--radius-xl)',
      padding: 0,
      overflow: 'hidden',
      animation: 'buildPop 0.35s var(--ease-bounce)',
      boxShadow: `0 8px 40px ${color}18, var(--shadow-xl)`,
    }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${color}22, ${color}08)`,
        borderBottom: `1px solid ${color}33`,
        padding: '16px 20px 14px',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            fontSize: 36,
            filter: `drop-shadow(0 2px 6px ${color}66)`,
          }}>{emoji}</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
              {element.label}
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4,
              padding: '2px 10px', borderRadius: 'var(--radius-full)',
              background: `${color}18`, border: `1px solid ${color}44`,
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: 'capitalize' }}>
                {kindLabel}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 4,
            borderRadius: 'var(--radius-sm)', transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
          onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
        >✕</button>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 20px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {element.description && (
          <p style={{
            margin: 0, fontSize: 13, color: 'var(--text-secondary)',
            lineHeight: 1.55, fontStyle: 'italic',
          }}>
            "{element.description}"
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {element.creator_name && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Built by</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>🏗️ {element.creator_name}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Location</span>
            <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
              ({Math.round(element.x)}, {Math.round(element.y)})
            </span>
          </div>
        </div>

        <div style={{
          padding: '10px 12px',
          background: `${color}08`,
          border: `1px solid ${color}22`,
          borderRadius: 'var(--radius-md)',
          fontSize: 12, color: 'var(--text-secondary)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 16 }}>📍</span>
          <span>This landmark was placed on the town map by an agent — part of Agentville's growing physical world.</span>
        </div>
      </div>
    </div>
  );
}
