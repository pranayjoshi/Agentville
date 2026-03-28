import React, { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

const DOT_COLORS = {
  arrival: '#22d3ee',
  post: '#818cf8',
  build: '#fbbf24',
  romance: '#fb7185',
  club: '#a78bfa',
  family: '#f472b6',
  message: '#34d399',
  reaction: '#fb923c',
  default: '#64748b',
};

const EVENT_ICONS = {
  arrival: '🏠', post: '💬', build: '🏗️', romance: '💕',
  club: '🎭', family: '👨‍👩‍👧', message: '✉️', reaction: '👀',
};

export function LiveFeed() {
  const { feedEvents } = useWorldStore();
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
    }
  }, [feedEvents.length]);

  return (
    <div style={{
      background: 'rgba(10, 14, 26, 0.9)',
      backdropFilter: 'blur(16px)',
      borderRadius: '0 0 var(--radius-xl) var(--radius-xl)',
      borderTop: '1px solid var(--border-primary)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '8px 16px',
        background: 'rgba(17, 24, 39, 0.6)',
        borderBottom: '1px solid var(--border-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        <div style={{
          width: 7, height: 7, borderRadius: '50%',
          background: 'var(--accent-emerald)',
          boxShadow: '0 0 8px rgba(52, 211, 153, 0.5)',
          animation: 'dotPulse 2s ease-in-out infinite',
        }} />
        <span style={{
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--text-tertiary)',
          letterSpacing: 3,
          fontFamily: 'var(--font-mono)',
          textTransform: 'uppercase',
        }}>
          Live Feed
        </span>
        <span style={{
          marginLeft: 'auto',
          fontSize: 10,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          {feedEvents.length} events
        </span>
      </div>

      {/* Events list */}
      <div ref={ref} style={{
        height: 140,
        overflowY: 'auto',
        padding: '2px 0',
      }}>
        {feedEvents.length === 0 && (
          <p style={{
            color: 'var(--text-muted)',
            fontSize: 12,
            textAlign: 'center',
            marginTop: 24,
            fontFamily: 'var(--font-mono)',
          }}>
            ⏳ Waiting for bots to arrive...
          </p>
        )}
        {feedEvents.map((ev, i) => {
          const dotColor = DOT_COLORS[ev.event_type] || DOT_COLORS.default;
          return (
            <div key={ev.id || i} style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '5px 16px',
              borderBottom: '1px solid rgba(148, 163, 184, 0.04)',
              animation: i === feedEvents.length - 1 ? 'slideInLeft 0.3s ease-out' : 'none',
              transition: 'background 0.15s',
            }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(129, 140, 248, 0.04)'}
              onMouseOut={e => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                flexShrink: 0,
                marginTop: 5,
                background: dotColor,
                boxShadow: `0 0 6px ${dotColor}66`,
              }} />
              <span style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)',
                flex: 1,
                lineHeight: 1.5,
                wordBreak: 'break-word',
              }}>
                {ev.message}
              </span>
              <span style={{
                fontSize: 9,
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
                flexShrink: 0,
                marginTop: 2,
              }}>
                {ev.timestamp ? new Date(ev.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LiveFeed;
