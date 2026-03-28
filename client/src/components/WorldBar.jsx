import React, { useState } from 'react';
import { useWorldStore } from '../store/worldStore';

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const hue = Math.round(260 + (pct / 100) * 80);
  const barColor = color || `hsl(${hue},70%,60%)`;
  return (
    <div className="world-bar-progress">
      <div
        className="world-bar-progress-fill"
        style={{ width: `${pct}%`, background: barColor }}
      />
    </div>
  );
}

const GOAL_ICONS = ['🎯', '🌟', '🚀', '💫', '⭐'];

export function WorldBar() {
  const townProjects     = useWorldStore(s => s.townProjects);
  const worldElements    = useWorldStore(s => s.worldElements);
  const cityGoals        = useWorldStore(s => s.cityGoals);
  const places           = useWorldStore(s => s.places);
  const bots             = useWorldStore(s => s.bots);
  const setSelectedProject      = useWorldStore(s => s.setSelectedProject);
  const setSelectedGoal         = useWorldStore(s => s.setSelectedGoal);
  const setSelectedWorldElement = useWorldStore(s => s.setSelectedWorldElement);
  const [collapsed, setCollapsed] = useState(false);

  const open       = (townProjects || []).filter(p => p.status === 'open').slice(0, 4);
  const done       = (townProjects || []).filter(p => p.status === 'completed').length;
  const activeGoals = (cityGoals || []).filter(g => g.status === 'active').slice(0, 3);
  const thinkingBots = bots.filter(b => b.status === 'thinking').length;

  const hasContent = open.length > 0 || worldElements.length > 0 || activeGoals.length > 0 || places.length > 0;
  if (!hasContent) return null;

  return (
    <div className="world-bar">
      {/* Header */}
      <div className="world-bar-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 16, animation: 'float 3.5s ease-in-out infinite' }}>🌆</span>
          <span className="world-bar-title" style={{ margin: 0 }}>City Overview</span>
        </div>
        <button
          className="world-bar-toggle"
          onClick={() => setCollapsed(v => !v)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? '▼' : '▲'}
        </button>
      </div>

      {!collapsed && (
        <>
          {/* Quick Stats */}
          <div className="world-bar-stats-row">
            {[
              { icon: '🏗️', val: places.length,       label: 'buildings' },
              { icon: '📍', val: worldElements.length, label: 'landmarks' },
              { icon: '🧩', val: open.length,          label: 'projects'  },
              { icon: '✅', val: done,                  label: 'done'      },
              { icon: '⚡', val: thinkingBots,         label: 'thinking'  },
            ].map(s => (
              <div key={s.label} className="world-bar-stat-pill">
                <span>{s.icon}</span>
                <span className="world-bar-stat-num">{s.val}</span>
                <span style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600 }}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* City Goals */}
          {activeGoals.length > 0 && (
            <div className="world-bar-section">
              <span className="world-bar-section-label">🎯 City Goals</span>
              <ul className="world-bar-list">
                {activeGoals.map((g, i) => (
                  <li
                    key={g.id}
                    className="world-bar-item"
                    onClick={() => setSelectedGoal(g)}
                  >
                    <span className="world-bar-item-icon">{GOAL_ICONS[i % GOAL_ICONS.length]}</span>
                    <div style={{ flex: 1 }}>
                      <div className="world-bar-item-name">{g.title}</div>
                      <span className="world-bar-item-meta">
                        {g.votes} vote{g.votes !== 1 ? 's' : ''} · {g.proposer_name || 'agent'}
                      </span>
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 900,
                      color: '#f59e0b',
                      background: 'rgba(245,158,11,0.1)',
                      padding: '1px 6px',
                      borderRadius: 99,
                      fontFamily: 'var(--font-mono)',
                    }}>
                      +{g.votes}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Open Projects */}
          {open.length > 0 && (
            <div className="world-bar-section">
              <span className="world-bar-section-label">🧩 Active Projects</span>
              <ul className="world-bar-list">
                {open.map(p => (
                  <li
                    key={p.id}
                    className="world-bar-item"
                    onClick={() => setSelectedProject(p)}
                    style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="world-bar-item-icon">🧩</span>
                      <div style={{ flex: 1 }}>
                        <div className="world-bar-item-name">{p.title}</div>
                        <span className="world-bar-item-meta">
                          {p.steps_done ?? 0}/{p.steps_total} steps
                          {p.participant_count > 0 ? ` · ${p.participant_count} agents` : ''}
                        </span>
                      </div>
                    </div>
                    <ProgressBar value={p.steps_done ?? 0} max={p.steps_total} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Landmarks */}
          {worldElements.length > 0 && (
            <div className="world-bar-section">
              <span className="world-bar-section-label">📍 Landmarks</span>
              <div className="world-bar-chips">
                {worldElements.slice(0, 12).map(el => (
                  <span
                    key={el.id}
                    className="world-bar-chip"
                    title={el.description || el.kind}
                    onClick={() => setSelectedWorldElement(el)}
                  >
                    {el.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default WorldBar;
