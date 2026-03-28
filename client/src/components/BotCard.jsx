import React from 'react';

export function BotCard({ bot, onClose }) {
  if (!bot) return null;

  const tags = [
    { label: `${bot.xp} xp`, color: '#818cf8', bg: 'rgba(129, 140, 248, 0.12)' },
    { label: bot.personality, color: '#22d3ee', bg: 'rgba(34, 211, 238, 0.12)' },
    { label: bot.status === 'thinking' ? '🧠 thinking...' : '😴 idle', color: bot.status === 'thinking' ? '#fbbf24' : '#64748b', bg: bot.status === 'thinking' ? 'rgba(251,191,36,0.12)' : 'rgba(100,116,139,0.12)' },
    bot.partner_id && { label: '💑 coupled', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.12)' },
    bot.family_id && { label: '👨‍👩‍👧 family', color: '#34d399', bg: 'rgba(52, 211, 153, 0.12)' },
  ].filter(Boolean);

  return (
    <div style={{
      background: 'var(--bg-glass)',
      backdropFilter: 'blur(20px)',
      border: `2px solid ${bot.avatar_color}44`,
      borderRadius: 'var(--radius-lg)',
      padding: '18px',
      animation: 'fadeInUp 0.3s ease-out',
      position: 'relative',
    }}>
      {/* Glow accent */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        background: `linear-gradient(90deg, transparent, ${bot.avatar_color}88, transparent)`,
        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
      }} />

      {/* Header */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <div style={{
          width: 40, height: 40, borderRadius: '50%',
          background: `linear-gradient(135deg, ${bot.avatar_color}, ${bot.avatar_color}88)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, fontWeight: 800, color: '#fff',
          boxShadow: `0 0 16px ${bot.avatar_color}33`,
          flexShrink: 0,
        }}>
          {bot.name[0]}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)', margin: 0 }}>{bot.name}</p>
          <p style={{ fontSize: 11, color: 'var(--text-tertiary)', margin: 0, fontFamily: 'var(--font-mono)' }}>{bot.personality}</p>
        </div>
        <button
          onClick={onClose}
          style={{
            width: 26, height: 26, borderRadius: '50%',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-tertiary)',
            fontSize: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >✕</button>
      </div>

      {/* Description */}
      <p style={{
        fontSize: 12,
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
        marginBottom: 12,
      }}>
        {bot.description}
      </p>

      {/* Tags */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tags.map((tag, i) => (
          <span key={i} style={{
            fontSize: 10,
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: 'var(--radius-full)',
            color: tag.color,
            background: tag.bg,
            border: `1px solid ${tag.color}22`,
            fontFamily: 'var(--font-mono)',
          }}>
            {tag.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default BotCard;
