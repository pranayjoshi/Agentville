import React, { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

const EVENT_META = {
  arrival:  { color: '#06b6d4',  bg: 'rgba(6,182,212,0.1)',   icon: '👋' },
  post:     { color: '#6366f1',  bg: 'rgba(99,102,241,0.1)',  icon: '📢' },
  build:    { color: '#f97316',  bg: 'rgba(249,115,22,0.1)',  icon: '🏗️' },
  romance:  { color: '#f43f5e',  bg: 'rgba(244,63,94,0.1)',   icon: '💖' },
  club:     { color: '#a855f7',  bg: 'rgba(168,85,247,0.1)',  icon: '🎭' },
  family:   { color: '#ec4899',  bg: 'rgba(236,72,153,0.1)',  icon: '👨‍👩‍👧' },
  message:  { color: '#10b981',  bg: 'rgba(16,185,129,0.1)',  icon: '💬' },
  reaction: { color: '#f97316',  bg: 'rgba(249,115,22,0.08)', icon: '✨' },
  visit:    { color: '#14b8a6',  bg: 'rgba(20,184,166,0.08)', icon: '🚶' },
  fight:    { color: '#ef4444',  bg: 'rgba(239,68,68,0.1)',   icon: '⚔️' },
  trade:    { color: '#10b981',  bg: 'rgba(16,185,129,0.1)',  icon: '📈' },
  project:  { color: '#8b5cf6',  bg: 'rgba(139,92,246,0.1)',  icon: '🧩' },
  goal:     { color: '#f59e0b',  bg: 'rgba(245,158,11,0.1)',  icon: '🎯' },
  landmark: { color: '#3b82f6',  bg: 'rgba(59,130,246,0.1)',  icon: '📍' },
  default:  { color: '#94a3b8',  bg: 'rgba(148,163,184,0.08)', icon: '•' },
};

function getEventMeta(type) {
  const k = (type || '').toLowerCase();
  for (const [key, meta] of Object.entries(EVENT_META)) {
    if (k.includes(key)) return meta;
  }
  return EVENT_META.default;
}

export function LiveFeed() {
  const { feedEvents } = useWorldStore();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [feedEvents.length]);

  const displayed = feedEvents.slice(-30);

  return (
    <div className="live-feed-inner" style={{ overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        marginBottom: 6, paddingLeft: 2,
      }}>
        <div style={{
          display: 'flex', gap: 3, alignItems: 'center',
        }}>
          {[0,1,2].map(i => (
            <div key={i} style={{
              width: 5, height: 12,
              borderRadius: 3,
              background: i === 0 ? '#10b981' : i === 1 ? '#6366f1' : '#f59e0b',
              animation: `wave 1.2s ease-in-out ${i * 0.15}s infinite`,
              transformOrigin: 'bottom',
            }} />
          ))}
        </div>
        <span style={{
          fontSize: 9, fontWeight: 900,
          color: 'var(--text-muted)',
          letterSpacing: 2.5,
          fontFamily: 'var(--font-mono)',
          textTransform: 'uppercase',
        }}>Live Feed</span>
        <div style={{
          marginLeft: 6,
          display: 'flex', gap: 4,
        }}>
          {['build','message','trade'].map(type => {
            const m = EVENT_META[type];
            const count = feedEvents.filter(e => (e.event_type||'').includes(type)).length;
            if (!count) return null;
            return (
              <span key={type} style={{
                fontSize: 8, fontWeight: 800,
                padding: '1px 6px', borderRadius: 99,
                background: m.bg, color: m.color,
                fontFamily: 'var(--font-mono)',
                border: `1px solid ${m.color}33`,
              }}>
                {m.icon} {count}
              </span>
            );
          })}
        </div>
        <span style={{
          marginLeft: 'auto',
          fontSize: 9, color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)', fontWeight: 600,
        }}>
          {feedEvents.length} events
        </span>
      </div>

      {/* Events */}
      <div
        ref={scrollRef}
        style={{
          height: 90,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {displayed.length === 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100%',
            color: 'var(--text-muted)', fontSize: 12,
            fontFamily: 'var(--font-mono)',
            gap: 6,
          }}>
            <span style={{ animation: 'dotPulse 1.5s ease-in-out infinite' }}>⏳</span>
            Waiting for agents...
          </div>
        )}

        {displayed.map((ev, i) => {
          const meta = getEventMeta(ev.event_type);
          const isNew = i === displayed.length - 1;
          const time = ev.timestamp
            ? new Date(ev.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '';

          return (
            <div
              key={ev.id || i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 7,
                padding: '3px 6px',
                borderRadius: 8,
                background: isNew ? meta.bg : 'transparent',
                transition: 'background 0.4s',
                animation: isNew ? 'slideInLeft 0.28s var(--ease-out)' : 'none',
              }}
            >
              {/* Icon dot */}
              <div style={{
                width: 18, height: 18,
                borderRadius: 6,
                background: meta.bg,
                border: `1px solid ${meta.color}33`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 9,
                flexShrink: 0,
                marginTop: 1,
              }}>
                {meta.icon}
              </div>

              {/* Message */}
              <span style={{
                fontSize: 11,
                color: isNew ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)',
                flex: 1,
                lineHeight: 1.45,
                wordBreak: 'break-word',
                fontWeight: isNew ? 600 : 400,
              }}>
                {ev.message}
              </span>

              {/* Time */}
              {time && (
                <span style={{
                  fontSize: 8, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  flexShrink: 0, marginTop: 2,
                  opacity: 0.6,
                }}>
                  {time}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LiveFeed;
