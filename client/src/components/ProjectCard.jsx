import React, { useEffect, useState } from 'react';

const STATUS_COLOR = { open: '#10b981', completed: '#6366f1', archived: '#94a3b8' };
const STATUS_LABEL = { open: 'In Progress', completed: 'Completed', archived: 'Archived' };

function ProgressBar({ value, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const color = pct >= 100 ? '#6366f1' : `hsl(${140 + pct * 1.2}, 65%, 50%)`;
  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        height: 8, borderRadius: 8,
        background: 'rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: color,
          borderRadius: 8,
          transition: 'width 0.6s ease',
          boxShadow: `0 0 6px ${color}66`,
        }} />
      </div>
      <div style={{
        position: 'absolute', right: 0, top: -18,
        fontSize: 10, fontWeight: 700, color,
      }}>
        {pct}%
      </div>
    </div>
  );
}

export function ProjectCard({ project, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!project?.id) return;
    setLoading(true);
    fetch(`/api/world/projects/${project.id}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { setDetail(data); setLoading(false); })
      .catch(() => { setDetail(null); setLoading(false); });
  }, [project?.id]);

  if (!project) return null;
  const color = STATUS_COLOR[project.status] || '#6366f1';
  const stepsDone = project.steps_done ?? 0;
  const stepsTotal = project.steps_total ?? 1;

  return (
    <div style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(24px) saturate(1.6)',
      border: `1.5px solid ${color}28`,
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      animation: 'buildPop 0.35s var(--ease-bounce)',
      boxShadow: `0 8px 40px ${color}18, var(--shadow-xl)`,
    }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${color}22, ${color}08)`,
        borderBottom: `1px solid ${color}33`,
        padding: '14px 18px 12px',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 20 }}>🧩</span>
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>
              {project.title}
            </span>
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '2px 10px', borderRadius: 'var(--radius-full)',
            background: `${color}18`, border: `1px solid ${color}44`,
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
            <span style={{ fontSize: 10, fontWeight: 700, color }}>{STATUS_LABEL[project.status] || project.status}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 4, flexShrink: 0,
          }}
        >✕</button>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 18px 16px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 420, overflowY: 'auto' }}>
        {/* Progress */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 20 }}>
            <span>Progress</span>
            <span style={{ color }}>{stepsDone} / {stepsTotal} steps</span>
          </div>
          <ProgressBar value={stepsDone} max={stepsTotal} />
        </div>

        {/* Description */}
        <div style={{
          padding: '10px 12px', borderRadius: 'var(--radius-md)',
          background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-primary)',
          fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55,
        }}>
          {project.goal_summary || project.description}
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Started by</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>🏗️ {project.creator_name}</span>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, padding: '8px 0' }}>
            Loading details…
          </div>
        )}

        {detail && !loading && (
          <>
            {/* Participants */}
            {detail.participants?.length > 0 && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Participants ({detail.participants.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {detail.participants.map(p => (
                    <div key={p.id} style={{
                      display: 'flex', alignItems: 'center', gap: 5,
                      padding: '3px 8px', borderRadius: 'var(--radius-full)',
                      background: `${p.avatar_color || '#6366f1'}18`,
                      border: `1px solid ${p.avatar_color || '#6366f1'}44`,
                      fontSize: 11, fontWeight: 600, color: 'var(--text-primary)',
                    }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: p.avatar_color || '#6366f1', flexShrink: 0,
                      }} />
                      {p.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contributions timeline */}
            {detail.contributions?.length > 0 && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Contributions
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {detail.contributions.map((c, i) => (
                    <div key={c.id} style={{
                      display: 'flex', gap: 10, alignItems: 'flex-start',
                      padding: '8px 10px', borderRadius: 'var(--radius-md)',
                      background: 'rgba(0,0,0,0.02)',
                      border: '1px solid var(--border-primary)',
                    }}>
                      <div style={{
                        width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                        background: `${color}22`, border: `1px solid ${color}55`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 9, fontWeight: 800, color,
                      }}>{i + 1}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                          {c.bot_name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                          {c.note}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
