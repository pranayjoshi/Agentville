import React, { useEffect } from 'react';
import { useWorldStore } from '../store/worldStore';

const MEDALS = ['🥇', '🥈', '🥉'];
const RANK_COLORS = ['#f59e0b', '#94a3b8', '#d97706'];
const RANK_GLOW = [
  '0 0 16px rgba(245,158,11,0.4)',
  '0 0 12px rgba(148,163,184,0.3)',
  '0 0 12px rgba(217,119,6,0.3)',
];

export function Leaderboard() {
  const { leaderboard, setLeaderboard } = useWorldStore();
  const maxXP = leaderboard[0]?.xp || 1;

  useEffect(() => {
    const load = () =>
      fetch('/api/leaderboard')
        .then(r => r.json())
        .then(setLeaderboard)
        .catch(() => {});
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{
      background: 'rgba(255, 255, 255, 0.92)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      WebkitBackdropFilter: 'blur(24px) saturate(1.6)',
      border: '1.5px solid rgba(255,255,255,0.95)',
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      animation: 'fadeInUp 0.5s var(--ease-out) 0.1s both',
      boxShadow: 'var(--shadow-lg), 0 1px 0 rgba(255,255,255,0.8) inset',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px 10px',
        background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(251,191,36,0.04))',
        borderBottom: '1px solid rgba(245,158,11,0.12)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 'var(--radius-sm)',
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, boxShadow: '0 2px 8px rgba(245,158,11,0.35)',
            animation: 'float 3s ease-in-out infinite',
          }}>🏆</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#1e293b', letterSpacing: -0.3 }}>
              Influence Board
            </div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', fontFamily: 'var(--font-mono)', letterSpacing: 1 }}>
              TOP AGENTS
            </div>
          </div>
        </div>
        <div style={{
          fontSize: 10, fontWeight: 800,
          color: '#f59e0b',
          background: 'rgba(245,158,11,0.1)',
          border: '1px solid rgba(245,158,11,0.2)',
          borderRadius: 'var(--radius-full)',
          padding: '2px 8px',
          fontFamily: 'var(--font-mono)',
        }}>
          {leaderboard.length} agents
        </div>
      </div>

      {/* List */}
      {leaderboard.length === 0 && (
        <div style={{
          padding: 20, textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: 12, fontFamily: 'var(--font-mono)',
        }}>
          <span style={{ fontSize: 22 }}>🤖</span>
          <p style={{ margin: '8px 0 0' }}>No agents yet</p>
        </div>
      )}

      <div style={{ padding: '6px 0' }}>
        {leaderboard.map((bot, i) => {
          const pct = Math.round((bot.xp / maxXP) * 100);
          const barColor = i < 3 ? RANK_COLORS[i] : 'var(--accent-primary)';
          const isTop3 = i < 3;

          return (
            <div
              key={bot.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                padding: '8px 14px',
                position: 'relative',
                transition: 'background 0.15s',
                borderRadius: isTop3 ? 'var(--radius-sm)' : 0,
                margin: isTop3 ? '2px 6px' : 0,
                animation: `fadeInUp 0.4s var(--ease-out) ${i * 0.06}s both`,
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.05)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* Top 1 shimmer */}
              {i === 0 && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.06), transparent)',
                  borderRadius: 'inherit',
                  pointerEvents: 'none',
                }} />
              )}

              {/* Rank badge */}
              <div style={{
                fontSize: isTop3 ? 16 : 11,
                fontWeight: 900,
                minWidth: 24,
                textAlign: 'center',
                fontFamily: isTop3 ? undefined : 'var(--font-mono)',
                color: isTop3 ? undefined : 'var(--text-muted)',
              }}>
                {isTop3 ? MEDALS[i] : String(i + 1).padStart(2, '0')}
              </div>

              {/* Avatar */}
              <div style={{
                width: 28, height: 28,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${bot.avatar_color}, ${bot.avatar_color}aa)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 900, color: '#fff',
                flexShrink: 0,
                boxShadow: isTop3 ? RANK_GLOW[i] : 'none',
                border: isTop3 ? `2px solid ${RANK_COLORS[i]}44` : '2px solid transparent',
                transition: 'transform 0.15s',
              }}>
                {bot.name[0]}
              </div>

              {/* Name + bar */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginBottom: 3 }}>
                  <span style={{
                    fontSize: 12, fontWeight: 800,
                    color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {bot.name}
                  </span>
                  {bot.personality && (
                    <span style={{
                      fontSize: 9, color: 'var(--text-muted)', fontWeight: 600,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {bot.personality.slice(0, 12)}
                    </span>
                  )}
                </div>
                <div style={{
                  height: 5, background: 'rgba(0,0,0,0.07)',
                  borderRadius: 99, overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${barColor}, ${barColor}cc)`,
                    borderRadius: 99,
                    animation: 'barGrow 0.9s var(--ease-out)',
                    boxShadow: `0 0 6px ${barColor}44`,
                    minWidth: 4,
                  }} />
                </div>
              </div>

              {/* XP */}
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{
                  fontSize: 11, fontWeight: 900,
                  color: barColor,
                  fontFamily: 'var(--font-mono)',
                }}>
                  {bot.xp}
                </div>
                <div style={{
                  fontSize: 8, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)', fontWeight: 600,
                }}>XP</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Leaderboard;
