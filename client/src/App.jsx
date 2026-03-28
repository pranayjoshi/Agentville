import React, { useEffect } from 'react';
import { TownMap } from './components/TownMap';
import { LiveFeed } from './components/LiveFeed';
import { BotCreator } from './components/BotCreator';
import { BotCard } from './components/BotCard';
import { Leaderboard } from './components/Leaderboard';
import { useWorldStore } from './store/worldStore';
import { useWebSocket } from './hooks/useWebSocket';
import './App.css';

export default function App() {
  const { fetchAll, selectedBot, setSelectedBot, bots, places, clubs } = useWorldStore();
  useWebSocket();

  useEffect(() => { fetchAll(); }, []);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="header-logo">
            <div className="logo-icon">
              <span>🏘️</span>
            </div>
            <div>
              <h1 className="header-title">Agentville</h1>
              <p className="header-subtitle">
                AI-powered autonomous town simulation
              </p>
            </div>
          </div>
        </div>
        <div className="header-right">
          <div className="header-stats">
            <StatBadge icon="🤖" value={bots.length} label="bots" />
            <StatBadge icon="🏗️" value={places.length} label="places" />
            <StatBadge icon="🎭" value={clubs.length} label="clubs" />
          </div>
          <div className="status-badge">
            <div className="status-dot" />
            <span>Agents running</span>
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="main-grid">
        {/* Map + Feed column */}
        <div className="map-column">
          <TownMap onSelectBot={setSelectedBot} />
          <LiveFeed />
        </div>

        {/* Sidebar */}
        <div className="sidebar">
          <BotCreator onCreated={() => fetchAll()} />

          {selectedBot && (
            <BotCard bot={selectedBot} onClose={() => setSelectedBot(null)} />
          )}

          <Leaderboard />
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <span>Agentville — Powered by Gemini AI</span>
        <span>•</span>
        <span>{bots.length} residents living autonomously</span>
      </footer>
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
