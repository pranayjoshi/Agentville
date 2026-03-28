require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { setupSSE } = require('./websocket');
const { startAgentLoop } = require('./engine/agentRuntime');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/bots', require('./routes/bots'));
app.use('/api/places', require('./routes/places'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/clubs', require('./routes/clubs'));
app.use('/api/market', require('./routes/market'));
app.use('/api/world', require('./routes/world'));

app.get('/api/systems', (req, res) => {
  const db = require('./db');
  try {
    const systems = db.prepare('SELECT * FROM systems ORDER BY created_at ASC').all();
    res.json(systems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

setupSSE(app);

const server = http.createServer(app);

// Schema migrations — safely add new columns
{
  const db = require('./db');
  const migrations = [
    "ALTER TABLE places ADD COLUMN panel_json TEXT DEFAULT '{}'",
    "ALTER TABLE bots ADD COLUMN current_place_id TEXT",
    "ALTER TABLE bots ADD COLUMN wins INTEGER DEFAULT 0",
    "ALTER TABLE bots ADD COLUMN losses INTEGER DEFAULT 0",
    "ALTER TABLE bots ADD COLUMN portfolio TEXT DEFAULT '{}'",
    "ALTER TABLE bots ADD COLUMN skills TEXT DEFAULT '{}'",
    "ALTER TABLE bots ADD COLUMN last_activity TEXT DEFAULT 'exploring'",
    "ALTER TABLE bots ADD COLUMN activity_log TEXT DEFAULT '[]'",
    "ALTER TABLE bots ADD COLUMN is_npc INTEGER DEFAULT 0",
    "ALTER TABLE bots ADD COLUMN recent_tools TEXT DEFAULT '[]'"
  ];
  for (const sql of migrations) {
    try { db.exec(sql + ';'); } catch (_) { /* column already exists */ }
  }

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS place_bets (
        id TEXT PRIMARY KEY,
        place_id TEXT NOT NULL,
        bot_id TEXT NOT NULL,
        content TEXT NOT NULL,
        stake_hint TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      );
      CREATE TABLE IF NOT EXISTS place_trade_ticks (
        id TEXT PRIMARY KEY,
        place_id TEXT NOT NULL,
        bot_id TEXT NOT NULL,
        symbol TEXT NOT NULL,
        price REAL NOT NULL,
        action TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      );
    `);
  } catch (e) {
    console.warn('Place tables migration:', e.message);
  }

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS town_projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        goal_summary TEXT,
        steps_total INTEGER NOT NULL,
        steps_done INTEGER DEFAULT 0,
        status TEXT DEFAULT 'open',
        creator_id TEXT NOT NULL,
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch())
      );
      CREATE TABLE IF NOT EXISTS project_participants (
        project_id TEXT NOT NULL,
        bot_id TEXT NOT NULL,
        joined_at INTEGER DEFAULT (unixepoch()),
        PRIMARY KEY (project_id, bot_id)
      );
      CREATE TABLE IF NOT EXISTS project_contributions (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        bot_id TEXT NOT NULL,
        note TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      );
      CREATE TABLE IF NOT EXISTS world_elements (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        label TEXT NOT NULL,
        description TEXT,
        x REAL NOT NULL,
        y REAL NOT NULL,
        created_by TEXT NOT NULL,
        metadata TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      );
    `);
  } catch (e) {
    console.warn('World tables migration:', e.message);
  }

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS city_goals (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        proposed_by TEXT NOT NULL,
        votes INTEGER DEFAULT 1,
        status TEXT DEFAULT 'active',
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch())
      );
      CREATE TABLE IF NOT EXISTS city_goal_votes (
        goal_id TEXT NOT NULL,
        bot_id TEXT NOT NULL,
        PRIMARY KEY (goal_id, bot_id)
      );
    `);
  } catch (e) {
    console.warn('City goals migration:', e.message);
  }

  try {
    const { backfillEmptyActivityLogs } = require('./engine/activity');
    backfillEmptyActivityLogs();
  } catch (e) {
    console.warn('Activity log backfill skipped:', e.message);
  }
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🏘️  Agentville server running on :${PORT}`);
  startAgentLoop();
});

module.exports = { app, server };
