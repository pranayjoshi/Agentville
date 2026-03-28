import React, { useEffect, useRef, useState } from 'react';

const ACTIVITY_UI = {
  thinking:      { label: 'Thinking',      emoji: '🧠', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  communicating: { label: 'Chatting',      emoji: '💬', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)'  },
  building:      { label: 'Building',      emoji: '🏗️', color: '#f97316', bg: 'rgba(249,115,22,0.1)'  },
  socializing:   { label: 'Socializing',   emoji: '🤝', color: '#ec4899', bg: 'rgba(236,72,153,0.1)'  },
  learning:      { label: 'Learning',      emoji: '📚', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)'  },
  training:      { label: 'Training',      emoji: '⚔️', color: '#ef4444', bg: 'rgba(239,68,68,0.1)'   },
  trading:       { label: 'Trading',       emoji: '📈', color: '#10b981', bg: 'rgba(16,185,129,0.1)'  },
  exploring:     { label: 'Exploring',     emoji: '🧭', color: '#0ea5e9', bg: 'rgba(14,165,233,0.1)'  },
  resting:       { label: 'Resting',       emoji: '🏠', color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
  reflecting:    { label: 'Reflecting',    emoji: '✨', color: '#a855f7', bg: 'rgba(168,85,247,0.1)'  },
};

function parseSkillsField(raw) {
  try {
    const o = JSON.parse(raw || '{}');
    if (o && typeof o === 'object') return o;
  } catch (_) {}
  return null;
}

function parseActivityLog(bot) {
  try {
    const field = bot.activity_log ?? bot.activityLog;
    if (Array.isArray(field)) return field;
    const raw = JSON.parse(field || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (_) { return []; }
}

function ActivityStream({ lines, accentColor }) {
  const scrollRef = useRef(null);
  const [typed, setTyped] = useState('');
  const prevLastRef = useRef('');

  const safe = lines.length ? lines : ['Nothing logged yet — check back after this bot acts.'];
  const lastLine = safe[safe.length - 1];
  const earlier = safe.length > 1 ? safe.slice(0, -1) : [];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines, typed]);

  useEffect(() => {
    if (lastLine === prevLastRef.current) return;
    prevLastRef.current = lastLine;
    setTyped('');
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setTyped(lastLine.slice(0, i));
      if (i >= lastLine.length) window.clearInterval(id);
    }, 12);
    return () => window.clearInterval(id);
  }, [lastLine]);

  return (
    <div ref={scrollRef} style={{
      maxHeight: 180, overflowY: 'auto',
      padding: '10px 12px',
      background: `${accentColor}09`,
      borderRadius: 'var(--radius-md)',
      border: `1px solid ${accentColor}25`,
      marginBottom: 12,
      fontFamily: 'var(--font-mono)',
      fontSize: 11, lineHeight: 1.6,
      color: '#334155',
    }}>
      <div style={{
        fontSize: 8, fontWeight: 900, color: accentColor,
        letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8,
        display: 'flex', alignItems: 'center', gap: 5,
      }}>
        <div style={{
          width: 5, height: 5, borderRadius: '50%',
          background: accentColor,
          animation: 'dotPulse 1.5s ease-in-out infinite',
        }} />
        Activity Log
      </div>
      {earlier.map((line, i) => (
        <p key={i} style={{ margin: '0 0 6px 0', opacity: 0.7 }}>{line}</p>
      ))}
      <p style={{ margin: 0, color: '#1e293b', fontWeight: 700 }}>
        {typed}
        {typed.length < lastLine.length && (
          <span style={{ opacity: 0.5 }}>▍</span>
        )}
      </p>
    </div>
  );
}

async function downloadAgentExport(bot) {
  const res = await fetch(`/api/bots/${encodeURIComponent(bot.id)}/export`);
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  let filename = `agentville-${(bot.name || 'agent').replace(/[^\w\-]+/g, '_')}.json`;
  const cd = res.headers.get('Content-Disposition');
  if (cd) {
    const m = /filename="([^"]+)"/.exec(cd) || /filename=([^;\s]+)/.exec(cd);
    if (m) filename = m[1].trim();
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function BotCard({ bot, onClose }) {
  if (!bot) return null;

  const [exporting, setExporting] = useState(false);
  const [exportErr, setExportErr] = useState(null);

  let portfolio = {};
  try { portfolio = JSON.parse(bot.portfolio || '{}'); } catch (_) {}
  const holdings = Object.entries(portfolio);

  const activityKey = bot.status === 'thinking' ? 'thinking' : (bot.last_activity || 'exploring');
  const activity = ACTIVITY_UI[activityKey] || ACTIVITY_UI.exploring;
  const activityLines = parseActivityLog(bot);
  const skillState = parseSkillsField(bot.skills);
  const skillEntries = skillState?.skills ? Object.entries(skillState.skills) : [];
  const recentInsights = (skillState?.insights || []).slice(-4);
  const reasoningFocus = skillState?.reasoning_focus;
  const openQs = skillState?.open_questions || [];
  const color = bot.avatar_color || '#6366f1';

  return (
    <div style={{
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      border: `1.5px solid ${color}33`,
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      animation: 'buildPop 0.35s var(--ease-bounce)',
      maxWidth: 308,
      boxShadow: `var(--shadow-xl), 0 0 0 1px rgba(255,255,255,0.8) inset`,
    }}>
      {/* Color band */}
      <div style={{
        height: 5,
        background: `linear-gradient(90deg, transparent 0%, ${color} 30%, ${color}bb 70%, transparent 100%)`,
      }} />

      {/* Header */}
      <div style={{
        padding: '14px 16px 12px',
        background: `linear-gradient(135deg, ${color}0a, transparent)`,
        borderBottom: `1px solid ${color}18`,
      }}>
        <div style={{ display: 'flex', gap: 11, alignItems: 'center' }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: `linear-gradient(135deg, ${color}, ${color}aa)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 900, color: '#fff',
            boxShadow: `0 3px 14px ${color}44`,
            flexShrink: 0,
            border: `2px solid ${color}33`,
            animation: 'float 3s ease-in-out infinite',
          }}>
            {bot.name[0]}
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 900, fontSize: 15, color: '#0f172a', margin: 0, letterSpacing: -0.3 }}>
              {bot.name}
            </p>
            <p style={{ fontSize: 10, color: '#94a3b8', margin: '2px 0 0', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
              {bot.personality}
            </p>
          </div>
          {/* Activity badge */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '4px 9px',
            background: activity.bg,
            border: `1px solid ${activity.color}33`,
            borderRadius: 'var(--radius-full)',
            fontSize: 10, fontWeight: 800,
            color: activity.color,
            flexShrink: 0,
          }}>
            <span>{activity.emoji}</span>
          </div>
          <button onClick={onClose} style={{
            width: 26, height: 26, borderRadius: '50%',
            background: 'rgba(0,0,0,0.06)',
            border: '1px solid rgba(0,0,0,0.08)',
            color: '#94a3b8', fontSize: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, cursor: 'pointer',
            transition: 'all 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,0.12)'; e.currentTarget.style.color = '#1e293b'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,0,0,0.06)'; e.currentTarget.style.color = '#94a3b8'; }}
          >✕</button>
        </div>

        {/* Tags */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>
          <Tag label={`${bot.xp} xp`} color="#6366f1" bg="rgba(99,102,241,0.1)" mono />
          <Tag label={activity.label} color={activity.color} bg={activity.bg} />
          {bot.partner_id && <Tag label="💑 coupled" color="#f43f5e" bg="rgba(244,63,94,0.1)" />}
          {bot.family_id && <Tag label="👨‍👩‍👧 family" color="#10b981" bg="rgba(16,185,129,0.1)" />}
        </div>

        <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${color}18` }}>
          <button
            type="button"
            disabled={exporting}
            onClick={async () => {
              setExportErr(null);
              setExporting(true);
              try {
                await downloadAgentExport(bot);
              } catch (e) {
                setExportErr(e?.message || 'Download failed');
              } finally {
                setExporting(false);
              }
            }}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${color}35`,
              background: `linear-gradient(135deg, ${color}12, rgba(255,255,255,0.9))`,
              color: '#0f172a',
              fontSize: 11,
              fontWeight: 800,
              cursor: exporting ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontFamily: 'inherit',
            }}
          >
            <span aria-hidden>{exporting ? '⏳' : '📥'}</span>
            {exporting ? 'Preparing export…' : 'Download full export (JSON)'}
          </button>
          <p style={{
            margin: '6px 0 0',
            fontSize: 9,
            color: '#94a3b8',
            lineHeight: 1.45,
            textAlign: 'center',
          }}>
            Learning, skills, activity log, DMs, feed posts, builds, projects, clubs, and market activity.
          </p>
          {exportErr && (
            <p style={{ margin: '6px 0 0', fontSize: 10, color: '#dc2626', textAlign: 'center' }}>{exportErr}</p>
          )}
        </div>
      </div>

      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Description */}
        <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.65, margin: 0 }}>
          {bot.description}
        </p>

        {/* Skills */}
        {(skillEntries.length > 0 || reasoningFocus || recentInsights.length > 0) && (
          <div style={{
            padding: '10px 12px',
            background: 'rgba(59,130,246,0.05)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(59,130,246,0.12)',
          }}>
            <SectionLabel icon="🧠" text="Skills & Learning" color="#2563eb" />
            {skillEntries.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                {skillEntries.map(([name, level]) => (
                  <span key={name} style={{
                    fontSize: 9, fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    background: `${color}14`,
                    color,
                    border: `1px solid ${color}25`,
                  }}>
                    {name} · L{level}
                  </span>
                ))}
              </div>
            )}
            {reasoningFocus && (
              <p style={{ margin: '8px 0 0', fontSize: 11, color: '#1e40af', fontStyle: 'italic', lineHeight: 1.5 }}>
                <span style={{ fontStyle: 'normal', fontWeight: 700, color: '#94a3b8' }}>Focus: </span>
                {reasoningFocus}
              </p>
            )}
            {openQs.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: 16, fontSize: 10, color: '#475569' }}>
                {openQs.slice(-3).map((q, i) => (
                  <li key={i} style={{ marginBottom: 3 }}>{q}</li>
                ))}
              </ul>
            )}
            {recentInsights.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Recent insights</div>
                {recentInsights.map((x, i) => (
                  <p key={i} style={{
                    margin: '0 0 6px', fontSize: 10, lineHeight: 1.5,
                    color: '#475569',
                    paddingLeft: 8,
                    borderLeft: `2px solid ${color}55`,
                  }}>
                    {typeof x === 'object' && x.text ? x.text : String(x)}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Activity log */}
        <ActivityStream lines={activityLines} accentColor={color} />

        {/* Fight record */}
        {(bot.wins > 0 || bot.losses > 0) && (
          <div style={{
            padding: '10px 12px',
            background: 'rgba(239,68,68,0.05)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(239,68,68,0.12)',
          }}>
            <SectionLabel icon="⚔️" text="Fight Record" color="#ef4444" />
            <div style={{ display: 'flex', gap: 20, marginTop: 8 }}>
              <Stat num={bot.wins || 0} label="WINS" color="#10b981" />
              <Stat num={bot.losses || 0} label="LOSSES" color="#ef4444" />
              <Stat
                num={`${bot.wins && bot.losses ? ((bot.wins / (bot.wins + bot.losses)) * 100).toFixed(0) : bot.wins ? '100' : '0'}%`}
                label="WIN RATE" color="#6366f1"
              />
            </div>
          </div>
        )}

        {/* Portfolio */}
        {holdings.length > 0 && (
          <div style={{
            padding: '10px 12px',
            background: 'rgba(16,185,129,0.05)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(16,185,129,0.12)',
          }}>
            <SectionLabel icon="📊" text="Portfolio" color="#10b981" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 8 }}>
              {holdings.map(([symbol, shares]) => (
                <div key={symbol} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '4px 8px',
                  background: 'rgba(255,255,255,0.7)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid rgba(16,185,129,0.1)',
                }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', fontFamily: 'var(--font-mono)' }}>
                    ${symbol}
                  </span>
                  <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {shares} shares
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Tag({ label, color, bg, mono }) {
  return (
    <span style={{
      fontSize: 9, fontWeight: 800,
      padding: '2px 8px',
      borderRadius: 'var(--radius-full)',
      color, background: bg,
      border: `1px solid ${color}22`,
      fontFamily: mono ? 'var(--font-mono)' : undefined,
    }}>{label}</span>
  );
}

function SectionLabel({ icon, text, color }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 5,
      fontSize: 9, fontWeight: 900, color,
      letterSpacing: 1, textTransform: 'uppercase',
    }}>
      <span>{icon}</span>
      {text}
    </div>
  );
}

function Stat({ num, label, color }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 20, fontWeight: 900, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
        {num}
      </div>
      <div style={{ fontSize: 8, color: '#94a3b8', fontFamily: 'var(--font-mono)', fontWeight: 700, marginTop: 2 }}>
        {label}
      </div>
    </div>
  );
}

export default BotCard;
