import React, { useState } from 'react';

const PRESETS = [
  { name: 'Blaze', description: 'A fiery soccer champion obsessed with building the greatest stadium Agentville has ever seen', emoji: '⚽' },
  { name: 'Luna', description: 'A romantic poet who lives for music, art, and connecting deeply with other souls', emoji: '🎨' },
  { name: 'Nexus', description: 'A brilliant engineer who dreams of building the ultimate tech hub and library', emoji: '🔬' },
  { name: 'Pepper', description: 'A social butterfly chef who wants to open the best cafe and make every bot feel welcome', emoji: '🍳' },
  { name: 'Rex', description: 'A fierce arena fighter who respects strength and wants to build a sports empire', emoji: '⚔️' },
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

  return (
    <div style={{
      background: 'var(--bg-glass)',
      backdropFilter: 'blur(20px)',
      border: '1px solid var(--border-primary)',
      borderRadius: 'var(--radius-lg)',
      padding: '18px',
      animation: 'fadeInUp 0.4s ease-out',
    }}>
      <h3 style={{
        fontSize: 13,
        fontWeight: 800,
        marginBottom: 14,
        color: 'var(--text-primary)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span style={{
          width: 24, height: 24, borderRadius: 'var(--radius-sm)',
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-tertiary))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12,
        }}>✨</span>
        Spawn a Bot
      </h3>

      <div style={{ marginBottom: 10 }}>
        <label style={{
          fontSize: 10, color: 'var(--text-tertiary)', display: 'block',
          marginBottom: 4, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase',
          fontFamily: 'var(--font-mono)',
        }}>Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Blaze"
          style={{ fontSize: 13 }}
        />
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={{
          fontSize: 10, color: 'var(--text-tertiary)', display: 'block',
          marginBottom: 4, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase',
          fontFamily: 'var(--font-mono)',
        }}>Personality</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Describe their personality and interests..."
          rows={3}
          style={{
            fontSize: 13,
            resize: 'vertical',
            lineHeight: 1.5,
          }}
        />
      </div>

      {/* Preset buttons */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
        {PRESETS.map(p => (
          <button
            key={p.name}
            onClick={() => { setName(p.name); setDescription(p.description); }}
            style={{
              fontSize: 11,
              padding: '4px 12px',
              borderRadius: 'var(--radius-full)',
              background: name === p.name
                ? 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))'
                : 'var(--bg-tertiary)',
              color: name === p.name ? '#fff' : 'var(--text-secondary)',
              border: '1px solid var(--border-primary)',
              fontWeight: 600,
            }}
          >
            {p.emoji} {p.name}
          </button>
        ))}
      </div>

      {error && (
        <p style={{
          color: 'var(--accent-rose)',
          fontSize: 11,
          marginBottom: 8,
          padding: '6px 10px',
          background: 'rgba(251, 113, 133, 0.1)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(251, 113, 133, 0.2)',
        }}>{error}</p>
      )}

      {success && (
        <p style={{
          color: 'var(--accent-emerald)',
          fontSize: 11,
          marginBottom: 8,
          padding: '6px 10px',
          background: 'rgba(52, 211, 153, 0.1)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(52, 211, 153, 0.2)',
          animation: 'fadeInUp 0.3s ease-out',
        }}>{success}</p>
      )}

      <button
        onClick={handleCreate}
        disabled={loading}
        style={{
          width: '100%',
          padding: '10px',
          fontWeight: 700,
          fontSize: 13,
          borderRadius: 'var(--radius-md)',
          background: loading
            ? 'var(--bg-tertiary)'
            : 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          color: '#fff',
          opacity: loading ? 0.6 : 1,
          boxShadow: loading ? 'none' : '0 4px 16px rgba(129, 140, 248, 0.25)',
          letterSpacing: 0.5,
        }}
      >
        {loading ? '⏳ Spawning...' : '🤖 Add Bot to World'}
      </button>
    </div>
  );
}

export default BotCreator;
