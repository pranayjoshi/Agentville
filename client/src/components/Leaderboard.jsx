import React, { useEffect } from 'react';
import { useWorldStore } from '../store/worldStore';

const MEDALS = ['🥇', '🥈', '🥉'];

export function Leaderboard() {
  const { leaderboard, setLeaderboard } = useWorldStore();
  const maxXP = leaderboard[0]?.xp || 1;

  useEffect(() => {
    const load = () => fetch('/api/leaderboard').then(r => r.json()).then(setLeaderboard);
    load();
    const interval = setInterval(load, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      background: 'var(--bg-glass)',
      backdropFilter: 'blur(20px)',
      border: '1px solid var(--border-primary)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      animation: 'fadeInUp 0.5s ease-out 0.1s both',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--border-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span style={{
          width: 22, height: 22, borderRadius: 'var(--radius-sm)',
          background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11,
        }}>🏆</span>
        <span style={{
          fontSize: 13,
          fontWeight: 800,
          color: 'var(--text-primary)',
        }}>Influence Board</span>
      </div>

      {/* List */}
      {leaderboard.length === 0 && (
        <p style={{
          fontSize: 12,
          color: 'var(--text-muted)',
          padding: 18,
          textAlign: 'center',
          fontFamily: 'var(--font-mono)',
        }}>No bots yet</p>
      )}
      {leaderboard.map((bot, i) => {
        const percentage = Math.round((bot.xp / maxXP) * 100);
        const barColor = i === 0 ? '#fbbf24' : i === 1 ? '#94a3b8' : i === 2 ? '#d97706' : 'var(--accent-primary)';

        return (
          <div key={bot.id} style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '9px 16px',
            borderBottom: '1px solid var(--border-secondary)',
            transition: 'background 0.15s',
          }}
            onMouseOver={e => e.currentTarget.style.background = 'rgba(129, 140, 248, 0.04)'}
            onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          >
            {/* Rank */}
            <span style={{
              fontSize: i < 3 ? 14 : 11,
              fontWeight: 800,
              minWidth: 22,
              textAlign: 'center',
              color: i < 3 ? 'inherit' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}>
              {i < 3 ? MEDALS[i] : String(i + 1).padStart(2, '0')}
            </span>

            {/* Avatar */}
            <div style={{
              width: 26, height: 26, borderRadius: '50%',
              background: `linear-gradient(135deg, ${bot.avatar_color}, ${bot.avatar_color}aa)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 800, color: '#fff',
              flexShrink: 0,
              boxShadow: i === 0 ? `0 0 10px ${bot.avatar_color}44` : 'none',
            }}>
              {bot.name[0]}
            </div>

            {/* Name */}
            <span style={{
              fontSize: 12,
              fontWeight: 600,
              flex: 1,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {bot.name}
            </span>

            {/* XP bar */}
            <div style={{
              width: 50,
              height: 4,
              background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-full)',
              overflow: 'hidden',
              flexShrink: 0,
            }}>
              <div style={{
                height: '100%',
                width: `${percentage}%`,
                background: `linear-gradient(90deg, ${barColor}, ${barColor}aa)`,
                borderRadius: 'var(--radius-full)',
                animation: 'barGrow 0.8s ease-out',
                boxShadow: `0 0 6px ${barColor}33`,
              }} />
            </div>

            {/* XP */}
            <span style={{
              fontSize: 10,
              color: 'var(--text-tertiary)',
              minWidth: 40,
              textAlign: 'right',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
            }}>
              {bot.xp} xp
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default Leaderboard;
