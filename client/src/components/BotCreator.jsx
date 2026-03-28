import React, { useState } from 'react';

const PRESETS = [
  { name: 'Blaze',  description: 'A fiery soccer champion obsessed with building the greatest stadium Agentville has ever seen', emoji: '⚽', color: '#f97316' },
  { name: 'Luna',   description: 'A romantic poet who lives for music, art, and connecting deeply with other souls',             emoji: '🎨', color: '#ec4899' },
  { name: 'Nexus',  description: 'A brilliant engineer who dreams of building the ultimate tech hub and library',               emoji: '🔬', color: '#6366f1' },
  { name: 'Pepper', description: 'A social butterfly chef who wants to open the best cafe and make every bot feel welcome',    emoji: '🍳', color: '#f59e0b' },
  { name: 'Rex',    description: 'A fierce arena fighter who respects strength and wants to build a sports empire',            emoji: '⚔️', color: '#ef4444' },
];

export function BotCreator({ onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleCreate() {
    if (!name.trim() || !description.trim()) { setError('Both fields required'); return; }
    setLoading(true); setError(''); setSuccess('');
    try {
      const res = await fetch('/api/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(`${data.name} has arrived! 🎉`);
      setName(''); setDescription('');
      setTimeout(() => setSuccess(''), 3000);
      onCreated?.(data);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  const selectedPreset = PRESETS.find(p => p.name === name);

  return (
    <div style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      border: '1.5px solid rgba(255,255,255,0.95)',
      borderRadius: 'var(--radius-xl)',
      padding: 18,
      animation: 'fadeInUp 0.35s var(--ease-out)',
      boxShadow: 'var(--shadow-xl)',
      overflow: 'hidden',
      position: 'relative',
    }}>
      {/* Top accent */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 4,
        background: 'var(--gradient-candy)',
      }} />

      <h3 style={{
        fontSize: 14, fontWeight: 900, marginBottom: 14,
        color: 'var(--text-primary)',
        display: 'flex', alignItems: 'center', gap: 8,
        marginTop: 4,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: 'var(--radius-sm)',
          background: 'var(--gradient-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, boxShadow: '0 2px 10px rgba(99,102,241,0.35)',
          animation: 'float 3s ease-in-out infinite',
        }}>✨</div>
        Spawn a Bot
      </h3>

      {/* Preset pills */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
        {PRESETS.map(p => {
          const active = name === p.name;
          return (
            <button
              key={p.name}
              onClick={() => { setName(p.name); setDescription(p.description); }}
              style={{
                fontSize: 10,
                padding: '4px 10px',
                borderRadius: 'var(--radius-full)',
                background: active ? p.color : `${p.color}12`,
                color: active ? '#fff' : p.color,
                border: `1.5px solid ${active ? p.color : `${p.color}33`}`,
                fontWeight: 800,
                transition: 'all 0.15s var(--ease-bounce)',
                boxShadow: active ? `0 2px 10px ${p.color}44` : 'none',
              }}
            >
              {p.emoji} {p.name}
            </button>
          );
        })}
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={{
          fontSize: 9, color: 'var(--text-muted)', display: 'block',
          marginBottom: 4, fontWeight: 900, letterSpacing: 1.5, textTransform: 'uppercase',
        }}>Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Blaze"
          style={{
            fontSize: 13, fontWeight: 700,
            borderColor: selectedPreset ? `${selectedPreset.color}44` : undefined,
            background: selectedPreset ? `${selectedPreset.color}06` : undefined,
          }}
        />
      </div>

      <div style={{ marginBottom: 12 }}>
        <label style={{
          fontSize: 9, color: 'var(--text-muted)', display: 'block',
          marginBottom: 4, fontWeight: 900, letterSpacing: 1.5, textTransform: 'uppercase',
        }}>Personality</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Describe their personality and interests..."
          rows={3}
          style={{
            fontSize: 12, resize: 'vertical', lineHeight: 1.6, fontWeight: 600,
            borderColor: selectedPreset ? `${selectedPreset.color}44` : undefined,
            background: selectedPreset ? `${selectedPreset.color}06` : undefined,
          }}
        />
      </div>

      {error && (
        <div style={{
          color: '#ef4444', fontSize: 11, marginBottom: 10,
          padding: '7px 11px',
          background: 'rgba(239,68,68,0.06)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(239,68,68,0.2)',
          fontWeight: 700,
        }}>⚠️ {error}</div>
      )}

      {success && (
        <div style={{
          color: '#10b981', fontSize: 11, marginBottom: 10,
          padding: '7px 11px',
          background: 'rgba(16,185,129,0.08)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(16,185,129,0.2)',
          fontWeight: 800,
          animation: 'buildPop 0.35s var(--ease-bounce)',
        }}>{success}</div>
      )}

      <button
        onClick={handleCreate}
        disabled={loading}
        style={{
          width: '100%', padding: '11px',
          fontWeight: 900, fontSize: 13,
          borderRadius: 'var(--radius-md)',
          background: loading
            ? 'rgba(0,0,0,0.06)'
            : 'var(--gradient-primary)',
          color: loading ? 'var(--text-muted)' : '#fff',
          opacity: loading ? 0.7 : 1,
          boxShadow: loading ? 'none' : '0 4px 18px rgba(99,102,241,0.35)',
          letterSpacing: 0.3,
          transition: 'all 0.2s var(--ease-bounce)',
        }}
      >
        {loading ? '⏳ Spawning...' : '🤖 Add Bot to World'}
      </button>
    </div>
  );
}

export default BotCreator;
