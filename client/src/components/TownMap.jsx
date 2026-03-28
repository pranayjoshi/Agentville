import React, { useState, useMemo } from 'react';
import { useWorldStore } from '../store/worldStore';

const PLACE_CONFIGS = {
  stadium: { icon: '🏟️', color: '#f97316', height: 70, label: 'Stadium' },
  club:    { icon: '🎭', color: '#a855f7', height: 55, label: 'Club' },
  cafe:    { icon: '☕', color: '#f59e0b', height: 45, label: 'Café' },
  library: { icon: '📚', color: '#3b82f6', height: 50, label: 'Library' },
  park:    { icon: '🌳', color: '#22c55e', height: 30, label: 'Park' },
  shop:    { icon: '🏪', color: '#ec4899', height: 45, label: 'Shop' },
  arena:   { icon: '⚔️', color: '#ef4444', height: 65, label: 'Arena' },
  house:   { icon: '🏠', color: '#6366f1', height: 40, label: 'House' },
};

const GRID_POSITIONS = [
  // Bot house positions — left neighborhood (grid rows)
  { x: 120, y: 200 }, { x: 260, y: 200 }, { x: 400, y: 200 },
  { x: 120, y: 320 }, { x: 260, y: 320 }, { x: 400, y: 320 },
  { x: 120, y: 440 }, { x: 260, y: 440 }, { x: 400, y: 440 },
  { x: 190, y: 260 }, { x: 330, y: 260 }, { x: 190, y: 380 },
];

const PLACE_GRID = [
  // Places — right district
  { x: 600, y: 200 }, { x: 740, y: 200 },
  { x: 600, y: 320 }, { x: 740, y: 320 },
  { x: 600, y: 440 }, { x: 740, y: 440 },
  { x: 670, y: 260 }, { x: 670, y: 380 },
];

export function TownMap({ onSelectBot }) {
  const { bots, places, selectedBot } = useWorldStore();
  const [tooltip, setTooltip] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: 620,
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
      border: '1px solid var(--border-primary)',
      background: 'var(--bg-secondary)',
    }}>
      {/* Sky gradient */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `
          linear-gradient(180deg,
            #0c1445 0%,
            #162058 15%,
            #1a3a6b 30%,
            #1e5a3a 65%,
            #15462d 80%,
            #0d3320 100%
          )`,
        zIndex: 0,
      }} />

      {/* Stars */}
      <Stars />

      {/* Moon */}
      <div style={{
        position: 'absolute', top: 30, right: 60,
        width: 50, height: 50, borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 35%, #fef3c7, #fcd34d)',
        boxShadow: '0 0 40px rgba(252, 211, 77, 0.4), 0 0 80px rgba(252, 211, 77, 0.15)',
        zIndex: 2,
      }} />

      {/* Clouds */}
      <Cloud top={40} delay={0} duration={45} />
      <Cloud top={70} delay={15} duration={55} />
      <Cloud top={25} delay={30} duration={50} />

      {/* Ground grid overlay */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 3, pointerEvents: 'none' }}>
        {/* Diagonal road through town */}
        <line x1="0" y1="500" x2="900" y2="500" stroke="rgba(148,163,184,0.08)" strokeWidth="50" />
        <line x1="530" y1="130" x2="530" y2="620" stroke="rgba(148,163,184,0.06)" strokeWidth="40" />

        {/* Road markings */}
        <line x1="0" y1="500" x2="900" y2="500" stroke="rgba(251,191,36,0.15)" strokeWidth="2" strokeDasharray="20,15" />
        <line x1="530" y1="130" x2="530" y2="620" stroke="rgba(251,191,36,0.12)" strokeWidth="2" strokeDasharray="18,12" />
      </svg>

      {/* Town sign */}
      <div style={{
        position: 'absolute', top: 18, left: '50%', transform: 'translateX(-50%)',
        zIndex: 10,
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 24px',
        background: 'rgba(10, 14, 26, 0.7)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(129, 140, 248, 0.25)',
        borderRadius: 'var(--radius-full)',
        boxShadow: '0 0 30px rgba(129, 140, 248, 0.1)',
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: 'var(--accent-emerald)',
          boxShadow: '0 0 8px rgba(52, 211, 153, 0.6)',
          animation: 'dotPulse 2s ease-in-out infinite',
        }} />
        <span style={{
          fontSize: 13, fontWeight: 800, letterSpacing: 3,
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontFamily: 'var(--font-sans)',
          textTransform: 'uppercase',
        }}>
          Agentville
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
          — AI TOWN —
        </span>
      </div>

      {/* District labels */}
      <div style={{
        position: 'absolute', top: 155, left: 215,
        fontSize: 10, fontWeight: 700, letterSpacing: 2.5,
        color: 'rgba(148, 163, 184, 0.3)',
        textTransform: 'uppercase',
        fontFamily: 'var(--font-mono)',
        zIndex: 5,
      }}>
        Residential
      </div>
      <div style={{
        position: 'absolute', top: 155, left: 625,
        fontSize: 10, fontWeight: 700, letterSpacing: 2.5,
        color: 'rgba(148, 163, 184, 0.3)',
        textTransform: 'uppercase',
        fontFamily: 'var(--font-mono)',
        zIndex: 5,
      }}>
        Town Center
      </div>

      {/* Bot Houses */}
      {bots.map((bot, i) => {
        const pos = GRID_POSITIONS[i % GRID_POSITIONS.length];
        return (
          <IsometricHouse
            key={bot.id}
            bot={bot}
            x={pos.x}
            y={pos.y}
            selected={selectedBot?.id === bot.id}
            hovered={hoveredId === bot.id}
            onClick={() => onSelectBot(bot)}
            onMouseEnter={() => { setHoveredId(bot.id); setTooltip(`${bot.name} — ${bot.personality} — ${bot.xp} XP`); }}
            onMouseLeave={() => { setHoveredId(null); setTooltip(null); }}
          />
        );
      })}

      {/* Places */}
      {places.map((place, i) => {
        const pos = PLACE_GRID[i % PLACE_GRID.length];
        return (
          <IsometricPlace
            key={place.id}
            place={place}
            x={pos.x}
            y={pos.y}
            onMouseEnter={() => setTooltip(`${place.name} (${place.type}) — built by ${place.builder_name || 'unknown'}`)}
            onMouseLeave={() => setTooltip(null)}
          />
        );
      })}

      {/* Tooltip */}
      {tooltip && (
        <div style={{
          position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(10, 14, 26, 0.9)',
          backdropFilter: 'blur(12px)',
          color: 'var(--text-primary)',
          borderRadius: 'var(--radius-md)',
          padding: '8px 18px',
          fontSize: 12,
          fontWeight: 500,
          border: '1px solid var(--border-primary)',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          zIndex: 100,
          animation: 'fadeIn 0.15s ease-out',
          fontFamily: 'var(--font-mono)',
        }}>
          {tooltip}
        </div>
      )}
    </div>
  );
}

/* ─── Isometric House ─── */
function IsometricHouse({ bot, x, y, selected, hovered, onClick, onMouseEnter, onMouseLeave }) {
  const roofH = 28;
  const wallH = 38;
  const wallW = 60;
  const color = bot.avatar_color || '#818cf8';

  // Darken/lighten helper
  const darken = (hex, amount) => {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, (num >> 16) - amount);
    const g = Math.max(0, ((num >> 8) & 0xff) - amount);
    const b = Math.max(0, (num & 0xff) - amount);
    return `rgb(${r},${g},${b})`;
  };

  return (
    <div
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: selected ? 20 : Math.floor(y / 10),
        cursor: 'pointer',
        transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.2s',
        transform: `scale(${selected ? 1.15 : hovered ? 1.08 : 1})`,
        filter: selected ? 'drop-shadow(0 0 12px rgba(129,140,248,0.4))' : 'none',
        animation: 'buildPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
        textAlign: 'center',
        width: wallW + 16,
      }}
    >
      {/* Thinking indicator */}
      {bot.status === 'thinking' && (
        <div style={{
          position: 'absolute',
          top: -28,
          left: '50%',
          transform: 'translateX(-50%)',
          animation: 'thinking-pulse 1.5s ease-in-out infinite',
          zIndex: 30,
        }}>
          <div style={{
            background: 'rgba(129, 140, 248, 0.2)',
            border: '1px solid rgba(129, 140, 248, 0.4)',
            borderRadius: 'var(--radius-md)',
            padding: '2px 8px',
            fontSize: 14,
          }}>
            💭
          </div>
        </div>
      )}

      {/* 3D House — Roof (triangle) */}
      <div style={{
        width: 0, height: 0,
        borderLeft: `${(wallW + 12) / 2}px solid transparent`,
        borderRight: `${(wallW + 12) / 2}px solid transparent`,
        borderBottom: `${roofH}px solid ${color}`,
        margin: '0 auto',
        filter: `drop-shadow(0 -3px 6px ${color}44)`,
        position: 'relative',
      }}>
        {/* Roof highlight */}
        <div style={{
          position: 'absolute',
          top: roofH - 4,
          left: -(wallW + 12) / 2 + 4,
          width: wallW + 4,
          height: 4,
          background: `linear-gradient(90deg, transparent, ${color}88, transparent)`,
        }} />
      </div>

      {/* 3D House — Front Wall */}
      <div style={{
        width: wallW,
        height: wallH,
        margin: '0 auto',
        background: `linear-gradient(180deg, #1e293b, #0f172a)`,
        border: `2px solid ${color}55`,
        borderTop: 'none',
        borderRadius: '0 0 6px 6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 2,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Window glow */}
        <div style={{
          display: 'flex', gap: 8, marginBottom: 4,
        }}>
          <div style={{
            width: 10, height: 10, borderRadius: 2,
            background: bot.status === 'thinking'
              ? `${color}cc`
              : 'rgba(251, 191, 36, 0.3)',
            boxShadow: bot.status === 'thinking'
              ? `0 0 10px ${color}88`
              : '0 0 6px rgba(251, 191, 36, 0.15)',
            transition: 'all 0.3s ease',
          }} />
          <div style={{
            width: 10, height: 10, borderRadius: 2,
            background: 'rgba(251, 191, 36, 0.2)',
            boxShadow: '0 0 4px rgba(251, 191, 36, 0.1)',
          }} />
        </div>
        {/* Door */}
        <div style={{
          width: 14, height: 18, borderRadius: '7px 7px 0 0',
          background: darken(color, 40),
          border: `1px solid ${color}44`,
        }} />
        {/* Couple indicator */}
        {bot.partner_id && (
          <div style={{
            position: 'absolute',
            top: 3,
            right: 3,
            fontSize: 9,
          }}>💕</div>
        )}
      </div>

      {/* Ground shadow */}
      <div style={{
        width: wallW - 6,
        height: 6,
        margin: '0 auto',
        background: `radial-gradient(ellipse, rgba(0,0,0,0.4), transparent)`,
        borderRadius: '50%',
      }} />

      {/* Name tag */}
      <div style={{
        marginTop: 5,
        padding: '3px 10px',
        borderRadius: 'var(--radius-full)',
        fontSize: 10,
        fontWeight: 700,
        fontFamily: 'var(--font-sans)',
        letterSpacing: 0.5,
        color: selected ? '#fff' : 'var(--text-primary)',
        background: selected
          ? `linear-gradient(135deg, ${color}, ${color}bb)`
          : 'rgba(10, 14, 26, 0.75)',
        border: `1px solid ${selected ? color : 'var(--border-primary)'}`,
        backdropFilter: 'blur(8px)',
        maxWidth: wallW + 14,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'inline-block',
        boxShadow: selected ? `0 0 12px ${color}44` : 'none',
      }}>
        {bot.name}
      </div>
    </div>
  );
}

/* ─── Isometric Place Building ─── */
function IsometricPlace({ place, x, y, onMouseEnter, onMouseLeave }) {
  const config = PLACE_CONFIGS[place.type] || PLACE_CONFIGS.house;
  const w = 72;
  const h = config.height;

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: Math.floor(y / 10) + 1,
        textAlign: 'center',
        width: w + 20,
        animation: 'buildPop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
        cursor: 'default',
        transition: 'transform 0.2s ease',
      }}
      onMouseOver={e => e.currentTarget.style.transform = 'scale(1.06)'}
      onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
    >
      {/* Building body */}
      <div style={{
        width: w,
        height: h,
        margin: '0 auto',
        background: `linear-gradient(180deg, ${config.color}22, ${config.color}11)`,
        border: `1.5px solid ${config.color}44`,
        borderRadius: '8px 8px 4px 4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: `0 0 20px ${config.color}11, inset 0 1px 0 ${config.color}22`,
      }}>
        {/* Top accent bar */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${config.color}66, transparent)`,
        }} />

        {/* Icon */}
        <span style={{
          fontSize: h > 55 ? 32 : 26,
          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
        }}>{config.icon}</span>

        {/* Windows pattern for tall buildings */}
        {h > 50 && (
          <div style={{
            display: 'flex', gap: 6, marginTop: 6,
          }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 8, height: 8, borderRadius: 2,
                background: `${config.color}33`,
                boxShadow: `0 0 4px ${config.color}22`,
              }} />
            ))}
          </div>
        )}
      </div>

      {/* Ground shadow */}
      <div style={{
        width: w - 10,
        height: 6,
        margin: '2px auto 0',
        background: 'radial-gradient(ellipse, rgba(0,0,0,0.35), transparent)',
        borderRadius: '50%',
      }} />

      {/* Label */}
      <div style={{
        marginTop: 4,
        padding: '2px 10px',
        borderRadius: 'var(--radius-full)',
        fontSize: 9,
        fontWeight: 700,
        color: config.color,
        background: 'rgba(10, 14, 26, 0.75)',
        border: `1px solid ${config.color}33`,
        backdropFilter: 'blur(8px)',
        maxWidth: w + 16,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'inline-block',
        fontFamily: 'var(--font-sans)',
        letterSpacing: 0.3,
      }}>
        {place.name}
      </div>
    </div>
  );
}

/* ─── Atmospheric Effects ─── */
function Stars() {
  const stars = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      x: Math.random() * 100,
      y: Math.random() * 40,
      size: Math.random() * 2 + 1,
      opacity: Math.random() * 0.6 + 0.2,
      delay: Math.random() * 3,
    })), []
  );

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
      {stars.map((s, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${s.x}%`,
          top: `${s.y}%`,
          width: s.size,
          height: s.size,
          borderRadius: '50%',
          background: '#e2e8f0',
          opacity: s.opacity,
          animation: `dotPulse ${2 + Math.random() * 2}s ease-in-out infinite`,
          animationDelay: `${s.delay}s`,
        }} />
      ))}
    </div>
  );
}

function Cloud({ top, delay, duration }) {
  return (
    <div style={{
      position: 'absolute',
      top,
      left: 0,
      fontSize: 22,
      opacity: 0,
      zIndex: 2,
      animation: `cloud-drift ${duration}s linear ${delay}s infinite`,
      pointerEvents: 'none',
      filter: 'blur(1px)',
    }}>
      ☁️
    </div>
  );
}

export default TownMap;
