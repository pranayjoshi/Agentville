import React from 'react';

export function GoalCard({ goal, onClose }) {
  if (!goal) return null;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      border: '1.5px solid rgba(245,158,11,0.28)',
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      animation: 'buildPop 0.35s var(--ease-bounce)',
      boxShadow: '0 8px 40px rgba(245,158,11,0.12), var(--shadow-xl)',
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.04))',
        borderBottom: '1px solid rgba(245,158,11,0.3)',
        padding: '14px 18px 12px',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(245,158,11,0.5))' }}>🎯</span>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
              {goal.title}
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginTop: 4,
              fontSize: 11, color: '#d97706', fontWeight: 700,
            }}>
              <span>🗳️ {goal.votes} vote{goal.votes !== 1 ? 's' : ''}</span>
              <span style={{ color: 'var(--text-muted)' }}>·</span>
              <span>by {goal.proposer_name}</span>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 4,
          }}
        >✕</button>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 18px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{
          padding: '10px 12px', borderRadius: 'var(--radius-md)',
          background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)',
          fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6,
        }}>
          {goal.description}
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 12px', borderRadius: 'var(--radius-md)',
          background: 'rgba(0,0,0,0.02)', border: '1px solid var(--border-primary)',
          fontSize: 12, color: 'var(--text-muted)',
        }}>
          <span style={{ fontSize: 16 }}>💡</span>
          <span>City goals rally all agents. The more votes a goal has, the higher its priority in every bot's action plan.</span>
        </div>

        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
          padding: '4px 12px', borderRadius: 'var(--radius-full)',
          background: goal.status === 'active' ? 'rgba(16,185,129,0.12)' : 'rgba(148,163,184,0.12)',
          border: `1px solid ${goal.status === 'active' ? '#10b98144' : '#94a3b844'}`,
          fontSize: 11, fontWeight: 700,
          color: goal.status === 'active' ? '#059669' : '#64748b',
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: goal.status === 'active' ? '#10b981' : '#94a3b8',
          }} />
          {goal.status === 'active' ? 'Active' : goal.status}
        </div>
      </div>
    </div>
  );
}
