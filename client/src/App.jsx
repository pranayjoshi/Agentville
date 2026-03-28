import React, { useEffect, useState, useRef } from 'react';
import { TownMap } from './components/TownMap';
import { WorldBar } from './components/WorldBar';
import { LiveFeed } from './components/LiveFeed';
import { BotCreator } from './components/BotCreator';
import { BotCard } from './components/BotCard';
import { PlaceCard } from './components/PlaceCard';
import { Leaderboard } from './components/Leaderboard';
import { StockMarket } from './components/StockMarket';
import { WorldElementCard } from './components/WorldElementCard';
import { ProjectCard } from './components/ProjectCard';
import { GoalCard } from './components/GoalCard';
import { useWorldStore } from './store/worldStore';
import { useWebSocket } from './hooks/useWebSocket';
import './App.css';

/* ─── Bootstrap Sequence ─────────────────────────────────────────
 * Only runs when DB is completely empty on first load (fresh world).
 * Each phase reveals one piece of the UI and injects a construction
 * message into the live feed, simulating the first agent building
 * everything from scratch.
 *
 * Phase   Reveals                           Terrain
 * ─────   ───────                           ───────
 *  0      Canvas + sky                      0 (sky only)
 *  1      grass                             1
 *  2      districts                         2
 *  3      roads + sidewalks                 3
 *  4      lane dashes                       4
 *  5      trees                             5
 *  6      labels + entities (houses/bldgs)  6 (complete)
 *  7      header / navbar
 *  8      FAB button
 *  9      leaderboard + world bar
 * 10      done — normal operation
 * ───────────────────────────────────────────────────────────────── */

const BOOTSTRAP_TOTAL = 11;
const BOOTSTRAP_STEP_MS = 900;

function bootstrapMsg(phase, name) {
  return [
    `🖥️ ${name} is initializing the world renderer...`,
    `🌱 ${name} is laying down grasslands...`,
    `🗺️ ${name} is mapping out districts...`,
    `🛤️ ${name} is paving roads and sidewalks...`,
    `🎨 ${name} is painting lane markings...`,
    `🌳 ${name} is planting trees and greenery...`,
    `🏙️ ${name} has placed all structures — town terrain complete!`,
    `📡 ${name} is connecting the navigation header...`,
    `🤖 ${name} is activating the bot spawner...`,
    `🏆 ${name} is bringing the leaderboard & city overview online...`,
    `✨ Agentville is fully operational — let the building begin!`,
  ][phase] || null;
}

export default function App() {
  const {
    fetchAll,
    selectedBot, setSelectedBot,
    selectedPlace, setSelectedPlace,
    selectedWorldElement, setSelectedWorldElement,
    selectedProject, setSelectedProject,
    selectedGoal, setSelectedGoal,
    bots, places, systems,
    agentDirective, clearAgentDirective,
    stockPanelOpen, setStockPanelOpen,
    addFeedEvent,
  } = useWorldStore();
  const [showCreator, setShowCreator] = useState(false);
  const [toast, setToast] = useState(null);

  useWebSocket();

  /* ─── Fresh-world detection ─────────────────────────────────── */
  const [initDone, setInitDone] = useState(false);
  const [isFreshWorld, setIsFreshWorld] = useState(false);
  const [bootstrapPhase, setBootstrapPhase] = useState(-1); // -1 = not started
  const injectedRef = useRef(new Set());

  useEffect(() => {
    (async () => {
      await fetchAll();
      const s = useWorldStore.getState();
      const fresh = s.systems.length === 0 && s.bots.length === 0;
      setIsFreshWorld(fresh);
      if (!fresh) setBootstrapPhase(BOOTSTRAP_TOTAL);
      setInitDone(true);
    })();
  }, []);

  // Start bootstrap when first system arrives in a fresh world
  useEffect(() => {
    if (!isFreshWorld || !initDone) return;
    if (systems.length > 0 && bootstrapPhase === -1) {
      setBootstrapPhase(0);
    }
  }, [systems.length, isFreshWorld, initDone, bootstrapPhase]);

  // Advance bootstrap phases
  useEffect(() => {
    if (bootstrapPhase < 0 || bootstrapPhase >= BOOTSTRAP_TOTAL) return;

    // Inject feed message (guarded against double-fire)
    if (!injectedRef.current.has(bootstrapPhase)) {
      injectedRef.current.add(bootstrapPhase);
      const firstBotName = useWorldStore.getState().bots[0]?.name || 'Agent';
      const msg = bootstrapMsg(bootstrapPhase, firstBotName);
      if (msg) {
        addFeedEvent({
          id: `bs-${bootstrapPhase}`,
          event_type: 'build',
          message: msg,
          timestamp: Math.floor(Date.now() / 1000),
        });
      }
    }

    const timer = setTimeout(() => {
      setBootstrapPhase(p => p + 1);
    }, BOOTSTRAP_STEP_MS);
    return () => clearTimeout(timer);
  }, [bootstrapPhase, addFeedEvent]);

  /* ─── Derived visibility ────────────────────────────────────── */
  const bp = bootstrapPhase;
  const isBootstrapping = isFreshWorld && bp >= 0 && bp < BOOTSTRAP_TOTAL;
  const normal = !isFreshWorld || bp >= BOOTSTRAP_TOTAL;

  const hasMap = systems.some(s => s.type === 'map');
  const hasLeaderboard = systems.some(s => s.type === 'leaderboard');
  const hasFeed = systems.some(s => s.type === 'feed');

  const showMap        = normal ? hasMap                        : bp >= 0;
  const showFeed       = normal ? (hasFeed || bots.length > 0)  : bp >= 0;
  const showHeader     = normal ? systems.length > 0            : bp >= 7;
  const showFab        = normal ? systems.length > 0            : bp >= 8;
  const showSidePanels = normal ? true                          : bp >= 9;
  const showWorldBar   = normal ? true                          : bp >= 9;

  const terrainPhase = normal ? 6 : Math.max(0, Math.min(6, bp));

  /* ─── Agent directive handler ───────────────────────────────── */
  useEffect(() => {
    if (!agentDirective) return;
    const { action, message, botId, placeId } = agentDirective;
    if (action === 'toast') {
      setToast(message || 'Agentville');
      setTimeout(() => setToast(null), 6000);
    }
    if (action === 'open_bot_creator') setShowCreator(true);
    if (action === 'close_bot_creator') setShowCreator(false);
    if (action === 'select_bot') {
      const b = bots.find(x => x.id === botId);
      if (b) setSelectedBot(b);
    }
    if (action === 'select_place') {
      const p = places.find(x => x.id === placeId);
      if (p) setSelectedPlace(p);
    }
    if (action === 'clear_selection') {
      setSelectedBot(null); setSelectedPlace(null);
      setSelectedWorldElement(null); setSelectedProject(null); setSelectedGoal(null);
    }
    if (action === 'show_stock_panel') setStockPanelOpen(true);
    if (action === 'hide_stock_panel') setStockPanelOpen(false);
    clearAgentDirective();
  }, [agentDirective, bots, places, clearAgentDirective, setSelectedBot, setSelectedPlace, setStockPanelOpen]);

  // Toast on new system creation (non-bootstrap)
  const prevSysCount = React.useRef(systems.length);
  useEffect(() => {
    if (isBootstrapping) { prevSysCount.current = systems.length; return; }
    if (systems.length > prevSysCount.current && prevSysCount.current > 0) {
      const last = systems[systems.length - 1];
      setToast(`✨ ${last.creator_name} just initialized the ${last.name}!`);
      setTimeout(() => setToast(null), 5000);
    }
    prevSysCount.current = systems.length;
  }, [systems, isBootstrapping]);

  /* ─── Render ────────────────────────────────────────────────── */
  const anyCardOpen = selectedBot || selectedPlace || selectedWorldElement || selectedProject || selectedGoal;

  return (
    <div className="app-container" style={{ background: showMap ? undefined : '#0a0f1e' }}>

      {/* ─── VOID STATE (no systems, bootstrap not started) ─── */}
      {systems.length === 0 && bp < 0 && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: '#fff', zIndex: 100,
          background: 'radial-gradient(ellipse at 50% 30%, rgba(99,102,241,0.15) 0%, transparent 65%), #0a0f1e',
        }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} style={{
                position: 'absolute',
                left: `${(i * 37 + 13) % 100}%`, top: `${(i * 53 + 7) % 100}%`,
                width: 2 + (i % 3), height: 2 + (i % 3),
                borderRadius: '50%', background: '#fff',
                opacity: 0.3 + (i % 5) * 0.1,
                animation: `dotPulse ${1.5 + (i % 4) * 0.5}s ease-in-out ${(i % 6) * 0.3}s infinite`,
              }} />
            ))}
          </div>

          <div style={{ animation: 'float 3s ease-in-out infinite', fontSize: 64, marginBottom: 16 }}>🏙️</div>
          <h1 style={{
            fontSize: 40, fontWeight: 1000, marginBottom: 8, letterSpacing: -1,
            background: 'linear-gradient(135deg, #a78bfa, #6366f1, #06b6d4)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundSize: '200% auto', animation: 'gradientFlow 3s ease infinite',
          }}>
            Agentville
          </h1>
          <p style={{ color: '#64748b', fontSize: 14, fontFamily: 'var(--font-mono)', marginBottom: 40, letterSpacing: 1 }}>
            CREATE YOUR FIRST AGENT — THEY RAISE THE TOWN
          </p>
          <div style={{ width: 360, maxWidth: '90vw' }}>
            {bots.length === 0 ? (
              <BotCreator onCreated={() => fetchAll()} />
            ) : (
              <div style={{
                padding: 24, borderRadius: 20,
                background: 'rgba(30,41,59,0.8)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(99,102,241,0.3)',
                textAlign: 'center',
                boxShadow: '0 0 40px rgba(99,102,241,0.15)',
              }}>
                <div style={{ fontSize: 28, marginBottom: 12 }}>🤖</div>
                <p style={{ color: '#cbd5e1', fontSize: 13, lineHeight: 1.6, marginBottom: 16 }}>
                  {bots[0]?.name || 'Agent'} is here — wiring up the map, leaderboard, and feed...
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: '#6366f1',
                      animation: `dotPulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MAP ─── */}
      {showMap && (
        <div className="map-fullscreen" style={{ animation: 'fadeIn 0.8s ease-out' }}>
          <TownMap
            onSelectBot={setSelectedBot}
            onSelectPlace={setSelectedPlace}
            terrainPhase={terrainPhase}
          />
          {showWorldBar && (
            <div className="world-bar-wrap" style={{ animation: 'slideInLeft 0.5s var(--ease-bounce)' }}>
              <WorldBar />
            </div>
          )}
        </div>
      )}

      {/* ─── HEADER ─── */}
      {showHeader && (
        <header className="app-header" style={{ animation: 'fadeInDown 0.5s var(--ease-bounce)' }}>
          <div className="header-left">
            <div className="header-logo">
              <div className="logo-icon"><span>🏘️</span></div>
              <div>
                <h1 className="header-title">Agentville</h1>
                <p className="header-subtitle">City of Agents</p>
              </div>
            </div>
          </div>
          <div className="header-right">
            <div className="header-stats">
              <StatBadge icon="🤖" value={bots.length} label="bots" />
              <StatBadge icon="🧩" value={systems.length} label="systems" />
            </div>
            <div className="status-badge">
              <div className="status-dot" />
              <span>Agents running</span>
            </div>
          </div>
        </header>
      )}

      {/* ─── RIGHT SIDE PANELS ─── */}
      {showSidePanels && (
        <div className="floating-ui-layer">
          {selectedPlace && (
            <div className="bot-card-panel">
              <PlaceCard place={selectedPlace} onClose={() => setSelectedPlace(null)} />
            </div>
          )}
          {selectedBot && (
            <div className="bot-card-panel">
              <BotCard bot={selectedBot} onClose={() => setSelectedBot(null)} />
            </div>
          )}
          {selectedWorldElement && (
            <div className="bot-card-panel">
              <WorldElementCard element={selectedWorldElement} onClose={() => setSelectedWorldElement(null)} />
            </div>
          )}
          {selectedProject && (
            <div className="bot-card-panel">
              <ProjectCard project={selectedProject} onClose={() => setSelectedProject(null)} />
            </div>
          )}
          {selectedGoal && (
            <div className="bot-card-panel">
              <GoalCard goal={selectedGoal} onClose={() => setSelectedGoal(null)} />
            </div>
          )}

          {hasLeaderboard && !anyCardOpen && (
            <div className="leaderboard-panel" style={{ animation: 'slideInRight 0.5s var(--ease-bounce)' }}>
              <Leaderboard />
            </div>
          )}
          {stockPanelOpen && (
            <div className="stock-market-floating" style={{ animation: 'slideInRight 0.45s ease-out' }}>
              <StockMarket />
            </div>
          )}
        </div>
      )}

      {/* ─── FAB ─── */}
      {showFab && (
        <div className="fab-container" style={{ animation: 'buildPop 0.4s var(--ease-bounce)' }}>
          {showCreator && (
            <div className="bot-creator-modal">
              <BotCreator onCreated={() => fetchAll()} />
            </div>
          )}
          <button
            className={`spawn-fab ${showCreator ? 'active' : ''}`}
            onClick={() => setShowCreator(!showCreator)}
            title="Spawn a bot"
          >
            {showCreator ? '✕' : '+'}
          </button>
        </div>
      )}

      {/* ─── LIVE FEED (visible early during bootstrap so user sees construction log) ─── */}
      {showFeed && (
        <div className="bottom-feed-container" style={{ animation: 'fadeInUp 0.5s ease-out' }}>
          <LiveFeed />
        </div>
      )}

      {/* ─── TOAST ─── */}
      {toast && (
        <div style={{
          position: 'fixed', top: 84, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(24px) saturate(1.8)',
          border: '1.5px solid var(--accent-primary)',
          color: 'var(--text-primary)',
          padding: '11px 24px',
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 8px 36px rgba(99, 102, 241, 0.25), 0 1px 0 rgba(255,255,255,0.9) inset',
          zIndex: 9999,
          fontWeight: 800, fontSize: 14,
          maxWidth: '80vw',
          animation: 'buildPop 0.45s var(--ease-bounce)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 18 }}>✨</span>
          {toast}
        </div>
      )}
    </div>
  );
}

function StatBadge({ icon, value, label }) {
  return (
    <div className="stat-badge">
      <span className="stat-icon">{icon}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
