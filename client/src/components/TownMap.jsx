import React, { useRef, useState, useMemo, useCallback, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Float, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { useWorldStore } from '../store/worldStore';

/* ─── Constants ─────────────────────────────────────────────── */

const HOUSE_POSITIONS_3D = [
  [-24, 0, -10], [-18, 0, -10], [-12, 0, -10], [-6, 0, -10],
  [-24, 0,   0], [-18, 0,   0], [-12, 0,   0], [-6, 0,   0],
  [-24, 0,  10], [-18, 0,  10], [-12, 0,  10], [-6, 0,  10],
];

const BUILDING_POSITIONS_3D = [
  [10, 0, -12], [17, 0, -12], [24, 0, -12], [31, 0, -12],
  [10, 0,   0], [17, 0,   0], [24, 0,   0], [31, 0,   0],
  [10, 0,  12], [17, 0,  12], [24, 0,  12], [31, 0,  12],
];

const LANDMARK_POSITIONS_3D = [
  [1, 0, -8], [3, 0, -4], [1, 0,  0], [3, 0,  4], [1, 0,  8],
  [-2, 0, -6], [-2, 0,  6], [4, 0, -10], [4, 0,  10],
  [0, 0, -12], [0, 0,  12], [2, 0, -2],
];

const BUILDING_CONFIGS = {
  stadium:       { color: '#f97316', roofColor: '#fdba74', height: 3.2, w: 4.5, d: 3.5, emoji: '🏟️', glowColor: '#fb923c' },
  club:          { color: '#a855f7', roofColor: '#d8b4fe', height: 2.8, w: 3.0, d: 2.8, emoji: '🎭', glowColor: '#c084fc' },
  cafe:          { color: '#f59e0b', roofColor: '#fcd34d', height: 1.8, w: 2.5, d: 2.0, emoji: '☕', glowColor: '#fbbf24' },
  library:       { color: '#3b82f6', roofColor: '#93c5fd', height: 2.6, w: 3.2, d: 2.4, emoji: '📚', glowColor: '#60a5fa' },
  park:          { color: '#22c55e', roofColor: '#86efac', height: 0.6, w: 4.0, d: 3.5, emoji: '🌳', glowColor: '#4ade80' },
  shop:          { color: '#ec4899', roofColor: '#f9a8d4', height: 2.0, w: 2.8, d: 2.2, emoji: '🏪', glowColor: '#f472b6' },
  arena:         { color: '#ef4444', roofColor: '#fca5a5', height: 3.5, w: 4.0, d: 3.0, emoji: '⚔️', glowColor: '#f87171' },
  house:         { color: '#6366f1', roofColor: '#a5b4fc', height: 1.8, w: 2.4, d: 2.0, emoji: '🏠', glowColor: '#818cf8' },
  trading_house: { color: '#b45309', roofColor: '#fcd34d', height: 2.4, w: 3.0, d: 2.6, emoji: '📈', glowColor: '#d97706' },
  exchange:      { color: '#0ea5e9', roofColor: '#7dd3fc', height: 2.6, w: 3.2, d: 2.6, emoji: '💱', glowColor: '#38bdf8' },
  bank:          { color: '#eab308', roofColor: '#fef08a', height: 2.8, w: 3.4, d: 2.8, emoji: '🏦', glowColor: '#facc15' },
};

const LANDMARK_CONFIGS = {
  fountain:   { color: '#38bdf8', h: 1.4, emoji: '⛲' },
  monument:   { color: '#94a3b8', h: 2.8, emoji: '🗿' },
  garden:     { color: '#4ade80', h: 0.5, emoji: '🌺' },
  plaza:      { color: '#a78bfa', h: 0.3, emoji: '🏛️' },
  bridge:     { color: '#fb923c', h: 1.0, emoji: '🌉' },
  sculpture:  { color: '#f472b6', h: 2.0, emoji: '🗿' },
  clock:      { color: '#6366f1', h: 3.0, emoji: '🕰️' },
  default:    { color: '#6366f1', h: 1.2, emoji: '✨' },
};

function getLandmarkConfig(kind) {
  const k = String(kind || '').toLowerCase();
  for (const [key, cfg] of Object.entries(LANDMARK_CONFIGS)) {
    if (k.includes(key)) return cfg;
  }
  return LANDMARK_CONFIGS.default;
}

/*
 * BUILD PHASES (construction sequence)
 * 0 = nothing, 1 = base grass, 2 = districts, 3 = roads+sidewalks,
 * 4 = road dashes, 5 = trees, 6 = complete (labels visible)
 */
const BUILD_PHASE_COMPLETE = 6;

/* ─── Ground ─────────────────────────────────────────────────── */
function Ground({ phase }) {
  const p = phase ?? BUILD_PHASE_COMPLETE;
  return (
    <group>
      {/* Phase 1: Base grass */}
      {p >= 1 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, 0]}>
          <planeGeometry args={[90, 50]} />
          <meshBasicMaterial color="#4a9e52" />
        </mesh>
      )}

      {/* Phase 2: District tints */}
      {p >= 2 && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-15, 0, 0]}>
            <planeGeometry args={[28, 36]} />
            <meshBasicMaterial color="#58b862" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, 0, 0]}>
            <planeGeometry args={[32, 38]} />
            <meshBasicMaterial color="#4eb258" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0, 0]}>
            <planeGeometry args={[8, 36]} />
            <meshBasicMaterial color="#5cbc66" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
          </mesh>
        </>
      )}

      {/* Phase 3: Roads + Sidewalks */}
      {p >= 3 && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, 0]}>
            <planeGeometry args={[88, 4]} />
            <meshBasicMaterial color="#c8b88a" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, 0]}>
            <planeGeometry args={[3, 46]} />
            <meshBasicMaterial color="#c8b88a" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, 2.3]}>
            <planeGeometry args={[88, 0.6]} />
            <meshBasicMaterial color="#ddd0b0" polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, -2.3]}>
            <planeGeometry args={[88, 0.6]} />
            <meshBasicMaterial color="#ddd0b0" polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
          </mesh>
        </>
      )}

      {/* Phase 4: Road dashes */}
      {p >= 4 && Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-26 + i * 7, 0, 0]}>
          <planeGeometry args={[3.5, 0.18]} />
          <meshBasicMaterial color="#f0d870" polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </mesh>
      ))}

      {/* Phase 5: Trees */}
      {p >= 5 && TREE_POSITIONS.map((pos, i) => (
        <Tree key={i} position={pos} scale={0.5 + (i * 0.13) % 0.5} />
      ))}
    </group>
  );
}

const TREE_POSITIONS = [
  [-28,0,-18],[-23,0,-18],[-17,0,-18],[-10,0,-18],[-4,0,-18],
  [-28,0, 18],[-23,0, 18],[-17,0, 18],[-10,0, 18],[-4,0, 18],
  [8,0,-18],[14,0,-18],[20,0,-18],[26,0,-18],[32,0,-18],
  [8,0, 18],[14,0, 18],[20,0, 18],[26,0, 18],[32,0, 18],
  [-28,0,-8],[-28,0,0],[-28,0,8],
  [36,0,-8],[36,0,0],[36,0,8],
];

function Tree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.12, 0.18, 1, 5]} />
        <meshBasicMaterial color="#7c5c2e" />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <coneGeometry args={[0.7, 1.8, 6]} />
        <meshBasicMaterial color="#2a9440" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <coneGeometry args={[0.9, 1.4, 6]} />
        <meshBasicMaterial color="#34a84e" />
      </mesh>
    </group>
  );
}

/* ─── District Labels ─────────────────────────────────────────── */
function DistrictLabel({ position, text, color }) {
  return (
    <Html position={position} center occlude={false}>
      <div style={{
        color,
        fontSize: 11,
        fontWeight: 900,
        letterSpacing: 3,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        userSelect: 'none',
        textShadow: '0 1px 4px rgba(0,0,0,0.3)',
        opacity: 0.75,
        fontFamily: 'var(--font-sans)',
      }}>
        {text}
      </div>
    </Html>
  );
}

/* ─── Building ────────────────────────────────────────────────── */
function Building3D({ place, position, selected, onClick, onHover, onUnhover }) {
  const meshRef = useRef();
  const glowRef = useRef();
  const cfg = BUILDING_CONFIGS[place.type] || BUILDING_CONFIGS.cafe;

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    if (selected) {
      meshRef.current.position.y = cfg.height / 2 + Math.sin(clock.elapsedTime * 2.2) * 0.06;
    } else {
      meshRef.current.position.y = cfg.height / 2;
    }
    if (glowRef.current) {
      glowRef.current.material.opacity = selected
        ? 0.25 + Math.sin(clock.elapsedTime * 3) * 0.08
        : 0;
    }
  });

          return (
    <group
      position={[position[0], 0, position[2]]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { onUnhover(); document.body.style.cursor = 'auto'; }}
    >
      {/* Foundation slab */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[cfg.w + 0.3, 0.14, cfg.d + 0.3]} />
        <meshBasicMaterial color="#c4b89a" />
      </mesh>

      {/* Main body */}
      <mesh ref={meshRef} position={[0, cfg.height / 2, 0]} castShadow>
        <boxGeometry args={[cfg.w, cfg.height, cfg.d]} />
        <meshStandardMaterial
          color={cfg.color}
          emissive={cfg.color}
          emissiveIntensity={selected ? 0.22 : 0.04}
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>

      {/* Roof */}
      <mesh position={[0, cfg.height + 0.55, 0]} castShadow>
        <coneGeometry args={[Math.max(cfg.w, cfg.d) * 0.58, 1.1, 4]} />
        <meshBasicMaterial color={cfg.roofColor} />
      </mesh>

      {/* Windows strip */}
      <mesh position={[0, cfg.height * 0.55, cfg.d / 2 + 0.01]}>
        <planeGeometry args={[cfg.w * 0.7, cfg.height * 0.35]} />
        <meshStandardMaterial
          color="#87ceeb"
          emissive="#87ceeb"
          emissiveIntensity={0.4}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Selection glow halo */}
      <mesh ref={glowRef} position={[0, cfg.height / 2, 0]}>
        <boxGeometry args={[cfg.w + 0.5, cfg.height + 0.3, cfg.d + 0.5]} />
        <meshStandardMaterial
          color={cfg.glowColor}
          transparent
          opacity={0}
          side={THREE.BackSide}
          emissive={cfg.glowColor}
          emissiveIntensity={1}
        />
      </mesh>

      {/* Name label */}
      <Html position={[0, cfg.height + 1.8, 0]} center distanceFactor={18} occlude={false}>
        <div style={{
          background: selected ? cfg.color : 'rgba(255,255,255,0.92)',
          color: selected ? '#fff' : '#1e293b',
          border: `1.5px solid ${selected ? cfg.color : 'rgba(0,0,0,0.1)'}`,
          borderRadius: 20,
          padding: '3px 9px',
          fontSize: 10,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          boxShadow: selected ? `0 2px 12px ${cfg.color}66` : '0 2px 8px rgba(0,0,0,0.12)',
          fontFamily: 'var(--font-sans)',
          transition: 'all 0.2s',
          cursor: 'pointer',
          userSelect: 'none',
        }}>
          {cfg.emoji} {place.name}
        </div>
      </Html>

      {/* Visitor count badge */}
      {place.visitors > 0 && (
        <Html position={[cfg.w / 2 + 0.4, cfg.height, 0]} center distanceFactor={18}>
          <div style={{
            background: '#f59e0b',
            color: '#fff',
            borderRadius: 10,
            padding: '1px 6px',
            fontSize: 9,
            fontWeight: 800,
            fontFamily: 'var(--font-sans)',
          }}>
            {place.visitors}✓
          </div>
        </Html>
      )}
    </group>
  );
}

/* ─── House ───────────────────────────────────────────────────── */
function House3D({ bot, position, selected, onClick, onHover, onUnhover }) {
  const color = bot.avatar_color || '#6366f1';
  const bodyRef = useRef();
  const isThinking = bot.status === 'thinking';

  useFrame(({ clock }) => {
    if (!bodyRef.current) return;
    bodyRef.current.position.y = 0.9 + Math.sin(clock.elapsedTime * 1.4 + position[0]) * 0.015;
  });

  return (
    <group
      position={[position[0], 0, position[2]]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { onUnhover(); document.body.style.cursor = 'auto'; }}
    >
      {/* Foundation */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[2.6, 0.12, 2.2]} />
        <meshBasicMaterial color="#c4b89a" />
      </mesh>

      {/* Walls */}
      <mesh ref={bodyRef} position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[2.2, 1.8, 1.8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 0.2 : 0.03}
          roughness={0.75}
        />
      </mesh>

      {/* Roof */}
      <mesh position={[0, 2.05, 0]}>
        <coneGeometry args={[1.45, 1.0, 4]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>

      {/* Door */}
      <mesh position={[0, 0.55, 0.91]}>
        <boxGeometry args={[0.42, 0.72, 0.04]} />
        <meshBasicMaterial color="#8B4513" />
      </mesh>

      {/* Window */}
      <mesh position={[0.6, 0.95, 0.91]}>
        <boxGeometry args={[0.38, 0.36, 0.04]} />
        <meshStandardMaterial color="#87ceeb" emissive="#87ceeb" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[-0.6, 0.95, 0.91]}>
        <boxGeometry args={[0.38, 0.36, 0.04]} />
        <meshStandardMaterial color="#87ceeb" emissive="#87ceeb" emissiveIntensity={0.5} />
      </mesh>

      {/* Agent character above */}
      <AgentCharacter bot={bot} isThinking={isThinking} selected={selected} />

      {/* Name label */}
      <Html position={[0, 3.8, 0]} center distanceFactor={16} occlude={false}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          background: selected ? color : 'rgba(255,255,255,0.92)',
          color: selected ? '#fff' : '#1e293b',
          border: `1.5px solid ${selected ? color : 'rgba(0,0,0,0.1)'}`,
          borderRadius: 20,
          padding: '3px 9px',
          fontSize: 10,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          boxShadow: selected ? `0 2px 12px ${color}66` : '0 2px 8px rgba(0,0,0,0.12)',
          fontFamily: 'var(--font-sans)',
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'all 0.2s',
        }}>
          {isThinking && <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>💭</span>}
          {bot.name}
          <span style={{ fontSize: 8, opacity: 0.7 }}>{bot.xp}xp</span>
        </div>
      </Html>
    </group>
  );
}

/* ─── Agent Character ─────────────────────────────────────────── */
function AgentCharacter({ bot, isThinking, selected }) {
  const color = bot.avatar_color || '#6366f1';
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.position.y = 2.2 + Math.sin(t * 2 + (bot.xp || 0) * 0.1) * 0.1;
    groupRef.current.rotation.y = Math.sin(t * 0.8) * 0.15;
  });

  return (
    <group ref={groupRef} position={[0, 2.2, 0]}>
      {/* Head */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color="#FDBCA0" roughness={0.8} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.1, 0.6, 0.26]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshBasicMaterial color="#1a1a2e" />
      </mesh>
      <mesh position={[0.1, 0.6, 0.26]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshBasicMaterial color="#1a1a2e" />
      </mesh>
      {/* Body */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.45, 6, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 0.35 : 0.1}
          roughness={0.7}
        />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.32, 0.18, 0]} rotation={[0, 0, 0.5]}>
        <capsuleGeometry args={[0.07, 0.22, 4, 6]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0.32, 0.18, 0]} rotation={[0, 0, -0.5]}>
        <capsuleGeometry args={[0.07, 0.22, 4, 6]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.12, -0.3, 0]}>
        <capsuleGeometry args={[0.08, 0.28, 4, 6]} />
        <meshBasicMaterial color="#334155" />
      </mesh>
      <mesh position={[0.12, -0.3, 0]}>
        <capsuleGeometry args={[0.08, 0.28, 4, 6]} />
        <meshBasicMaterial color="#334155" />
      </mesh>
      {/* Thinking bubble */}
      {isThinking && (
        <Float speed={3} rotationIntensity={0} floatIntensity={0.3}>
          <mesh position={[0.35, 0.8, 0]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshStandardMaterial color="#fff" emissive="#e0e7ff" emissiveIntensity={0.5} transparent opacity={0.9} />
          </mesh>
        </Float>
      )}
    </group>
  );
}

/* ─── Landmark ────────────────────────────────────────────────── */
function Landmark3D({ element, position, selected, onClick, onHover, onUnhover }) {
  const cfg = getLandmarkConfig(element.kind);
  const meshRef = useRef();
  const ringRef = useRef();

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.elapsedTime * 0.5;
    }
    if (ringRef.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 2) * 0.06;
      ringRef.current.scale.set(s, s, s);
      ringRef.current.material.opacity = selected ? 0.3 + Math.sin(clock.elapsedTime * 3) * 0.1 : 0.15;
    }
  });

  return (
    <Float
      speed={1.2}
      rotationIntensity={0}
      floatIntensity={selected ? 0.4 : 0.15}
    >
      <group
        position={[position[0], 0, position[2]]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); onHover(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { onUnhover(); document.body.style.cursor = 'auto'; }}
      >
        {/* Base */}
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.65, 0.75, 0.16, 8]} />
          <meshBasicMaterial color="#c4b89a" />
        </mesh>

        {/* Main shape */}
        <mesh ref={meshRef} position={[0, cfg.h / 2 + 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.4, cfg.h, 8]} />
          <meshStandardMaterial
            color={cfg.color}
            emissive={cfg.color}
            emissiveIntensity={selected ? 0.5 : 0.2}
            roughness={0.5}
            metalness={0.2}
          />
        </mesh>

        {/* Top crystal */}
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.2}>
          <mesh position={[0, cfg.h + 0.5, 0]}>
            <octahedronGeometry args={[0.3]} />
            <meshStandardMaterial
              color={cfg.color}
              emissive={cfg.color}
              emissiveIntensity={0.8}
              transparent
              opacity={0.85}
            />
          </mesh>
        </Float>

        {/* Glow ring */}
        <mesh ref={ringRef} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 1.2, 24]} />
          <meshStandardMaterial
            color={cfg.color}
            emissive={cfg.color}
            transparent
            opacity={0.15}
          />
        </mesh>

        {/* Label */}
        <Html position={[0, cfg.h + 1.4, 0]} center distanceFactor={14} occlude={false}>
      <div style={{
            background: selected ? cfg.color : 'rgba(255,255,255,0.92)',
        color: selected ? '#fff' : '#1e293b',
            border: `1.5px solid ${selected ? cfg.color : 'rgba(0,0,0,0.1)'}`,
            borderRadius: 20,
            padding: '3px 9px',
            fontSize: 10,
            fontWeight: 800,
        whiteSpace: 'nowrap',
            boxShadow: selected ? `0 2px 12px ${cfg.color}88` : '0 2px 8px rgba(0,0,0,0.12)',
            fontFamily: 'var(--font-sans)',
            cursor: 'pointer',
            userSelect: 'none',
      }}>
            {cfg.emoji} {element.label}
      </div>
        </Html>
      </group>
    </Float>
  );
}

/* ─── Communication Arc ────────────────────────────────────────── */
function CommArc({ from, to }) {
  const points = useMemo(() => {
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      5 + Math.abs(from[0] - to[0]) * 0.15,
      (from[2] + to[2]) / 2
    );
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(from[0], 2, from[2]),
      mid,
      new THREE.Vector3(to[0], 2, to[2])
    );
    return curve.getPoints(24);
  }, [from, to]);

  const lineRef = useRef();
  useFrame(({ clock }) => {
    if (lineRef.current?.material) {
      lineRef.current.material.opacity = 0.5 + Math.sin(clock.elapsedTime * 4) * 0.3;
    }
  });

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    return g;
  }, [points]);

  return (
    <line ref={lineRef} geometry={geo}>
      <lineBasicMaterial color="#8b5cf6" transparent opacity={0.7} linewidth={2} />
    </line>
  );
}

/* ─── Event Particles ──────────────────────────────────────────── */
function EventBurst({ position, color = '#f59e0b' }) {
  const particles = useMemo(() =>
    Array.from({ length: 16 }, (_, i) => ({
      angle: (i / 16) * Math.PI * 2,
      speed: 1.5 + Math.random() * 2,
      id: i,
    })), []);

  const refs = useRef(particles.map(() => React.createRef()));
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime % 1.5) / 1.5;
    particles.forEach((p, i) => {
      const mesh = refs.current[i]?.current;
      if (!mesh) return;
      mesh.position.x = position[0] + Math.cos(p.angle) * p.speed * t;
      mesh.position.y = position[1] + 1 + t * 3;
      mesh.position.z = position[2] + Math.sin(p.angle) * p.speed * t;
      mesh.material.opacity = 1 - t;
      mesh.scale.setScalar(1 - t * 0.8);
    });
  });

  return (
    <>
      {particles.map((p, i) => (
        <mesh key={p.id} ref={refs.current[i]} position={position}>
          <sphereGeometry args={[0.12, 4, 4]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} transparent opacity={1} />
        </mesh>
      ))}
    </>
  );
}

/* ─── Scene Content ───────────────────────────────────────────── */
function SceneContent({ onSelectBot, onSelectPlace, onSelectElement, buildPhase }) {
  const { bots, places, worldElements, selectedBot, selectedPlace, selectedWorldElement, activeCommunications, activeEvent } = useWorldStore();
  const [hoveredId, setHoveredId] = useState(null);
  const bp = buildPhase ?? BUILD_PHASE_COMPLETE;

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.8} color="#fffaf0" />
      <directionalLight
        position={[20, 35, 20]}
        intensity={1.4}
        color="#fff8e1"
      />
      <directionalLight
        position={[-10, 20, -10]}
        intensity={0.4}
        color="#dbeafe"
      />
      <hemisphereLight skyColor="#87ceeb" groundColor="#4ade80" intensity={0.5} />

      {/* Sky */}
      <Sky
        distance={450000}
        sunPosition={[1, 0.4, 0]}
        inclination={0.4}
        azimuth={0.25}
        turbidity={6}
        rayleigh={1.5}
      />

      <Ground phase={bp} />

      {/* District labels — phase 6 */}
      {bp >= 6 && (
        <>
          <DistrictLabel position={[-15, 0.1, -17]} text="🏡 Residential" color="#166534" />
          <DistrictLabel position={[20, 0.1, -17]} text="🏛️ Town Center" color="#1e3a5f" />
        </>
      )}

      {/* Communication arcs — only after build complete */}
      {bp >= BUILD_PHASE_COMPLETE && activeCommunications.map(comm => {
        const fromIdx = bots.findIndex(b => b.id === comm.fromBotId);
        const toIdx = bots.findIndex(b => b.id === comm.toBotId);
        if (fromIdx < 0 || toIdx < 0) return null;
        const fromPos = HOUSE_POSITIONS_3D[fromIdx % HOUSE_POSITIONS_3D.length];
        const toPos = HOUSE_POSITIONS_3D[toIdx % HOUSE_POSITIONS_3D.length];
        return <CommArc key={comm.id} from={fromPos} to={toPos} />;
      })}

      {/* Event burst */}
      {bp >= BUILD_PHASE_COMPLETE && activeEvent?.type === 'FIGHT_EVENT' && (
        <EventBurst position={[14, 0, 0]} color="#ef4444" />
      )}
      {bp >= BUILD_PHASE_COMPLETE && activeEvent?.type === 'TRADE_EVENT' && (
        <EventBurst position={[14, 0, 0]} color="#10b981" />
      )}

      {/* World Elements / Landmarks — after build done */}
      {bp >= BUILD_PHASE_COMPLETE && worldElements.map((el, i) => (
        <Landmark3D
          key={el.id}
          element={el}
          position={LANDMARK_POSITIONS_3D[i % LANDMARK_POSITIONS_3D.length]}
          selected={selectedWorldElement?.id === el.id}
          onClick={() => onSelectElement(el)}
          onHover={() => setHoveredId(`el-${el.id}`)}
          onUnhover={() => setHoveredId(null)}
        />
      ))}

      {/* Bot Houses — after build done */}
      {bp >= BUILD_PHASE_COMPLETE && bots.map((bot, i) => (
        <House3D
          key={bot.id}
          bot={bot}
          position={HOUSE_POSITIONS_3D[i % HOUSE_POSITIONS_3D.length]}
          selected={selectedBot?.id === bot.id}
          onClick={() => onSelectBot(bot)}
          onHover={() => setHoveredId(`bot-${bot.id}`)}
          onUnhover={() => setHoveredId(null)}
        />
      ))}

      {/* Town Buildings — after build done */}
      {bp >= BUILD_PHASE_COMPLETE && places.map((place, i) => (
        <Building3D
          key={place.id}
          place={place}
          position={BUILDING_POSITIONS_3D[i % BUILDING_POSITIONS_3D.length]}
          selected={selectedPlace?.id === place.id}
          onClick={() => onSelectPlace(place)}
          onHover={() => setHoveredId(`place-${place.id}`)}
          onUnhover={() => setHoveredId(null)}
        />
      ))}
    </>
  );
}

/* ─── Fight/Trade Overlays ────────────────────────────────────── */
function ActiveEventOverlay({ activeEvent }) {
  if (!activeEvent) return null;

  if (activeEvent.type === 'FIGHT_EVENT') {
    return (
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 200, textAlign: 'center',
        padding: '16px 32px',
        background: 'rgba(255,255,255,0.97)',
        borderRadius: 20,
        border: '2px solid #ef4444',
        boxShadow: '0 8px 40px rgba(239,68,68,0.35)',
        animation: 'buildPop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        pointerEvents: 'none',
      }}>
        <div style={{ fontSize: 32 }}>⚔️</div>
        <div style={{ fontSize: 16, fontWeight: 900, marginTop: 6, color: '#1e293b' }}>
          {activeEvent.challenger.name} vs {activeEvent.opponent.name}
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6, color: '#ef4444' }}>
          🏆 {activeEvent.winnerId === activeEvent.challenger.id
            ? activeEvent.challenger.name
            : activeEvent.opponent.name} wins!
        </div>
      </div>
    );
  }

  if (activeEvent.type === 'TRADE_EVENT') {
    return (
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 200, textAlign: 'center',
        padding: '14px 28px',
        background: 'rgba(255,255,255,0.97)',
        borderRadius: 20,
        border: '2px solid #10b981',
        boxShadow: '0 8px 40px rgba(16,185,129,0.3)',
        animation: 'buildPop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        pointerEvents: 'none',
      }}>
        <div style={{ fontSize: 26 }}>{activeEvent.action === 'buy' ? '📈' : '📉'}</div>
        <div style={{ fontSize: 14, fontWeight: 800, marginTop: 4, color: '#1e293b' }}>
          {activeEvent.botName}
        </div>
        <div style={{ fontSize: 18, fontWeight: 900, color: '#10b981', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
          {activeEvent.amount}× ${activeEvent.symbol}
        </div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
          @ ${activeEvent.price} = ${activeEvent.total}
      </div>
    </div>
  );
}

  return null;
}

/* ─── Main Export ─────────────────────────────────────────────── */
export function TownMap({ onSelectBot, onSelectPlace, terrainPhase }) {
  const setSelectedWorldElement = useWorldStore(s => s.setSelectedWorldElement);
  const activeEvent = useWorldStore(s => s.activeEvent);
  const tp = terrainPhase ?? BUILD_PHASE_COMPLETE;

  const handleSelectElement = useCallback((el) => {
    setSelectedWorldElement(el);
  }, [setSelectedWorldElement]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        camera={{ position: [0, 38, 42], fov: 45 }}
        gl={{ antialias: true, alpha: false }}
        shadows={false}
        dpr={[1, 2]}
      >
        <Suspense fallback={null}>
          <SceneContent
            onSelectBot={onSelectBot}
            onSelectPlace={onSelectPlace}
            onSelectElement={handleSelectElement}
            buildPhase={tp}
          />
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            maxPolarAngle={Math.PI / 2.1}
            minDistance={10}
            maxDistance={90}
            target={[3, 0, 0]}
            panSpeed={1.2}
            zoomSpeed={1.1}
            rotateSpeed={0.5}
          />
        </Suspense>
      </Canvas>

      <ActiveEventOverlay activeEvent={activeEvent} />
    </div>
  );
}
