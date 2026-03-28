const Database = require('better-sqlite3');
require('dotenv').config();

const db = new Database(process.env.DB_PATH || './agentville.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS bots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    personality TEXT,
    avatar_color TEXT,
    house_x REAL DEFAULT 0,
    house_y REAL DEFAULT 0,
    xp INTEGER DEFAULT 0,
    status TEXT DEFAULT 'idle',
    partner_id TEXT,
    family_id TEXT,
    is_npc INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    builder_id TEXT NOT NULL,
    x REAL DEFAULT 0,
    y REAL DEFAULT 0,
    visitors INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (builder_id) REFERENCES bots(id)
  );

  CREATE TABLE IF NOT EXISTS clubs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    theme TEXT NOT NULL,
    motto TEXT,
    founder_id TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (founder_id) REFERENCES bots(id)
  );

  CREATE TABLE IF NOT EXISTS club_members (
    club_id TEXT,
    bot_id TEXT,
    joined_at INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (club_id, bot_id),
    FOREIGN KEY (club_id) REFERENCES clubs(id),
    FOREIGN KEY (bot_id) REFERENCES bots(id)
  );

  CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY,
    family_name TEXT NOT NULL,
    partner_a_id TEXT NOT NULL,
    partner_b_id TEXT NOT NULL,
    formed_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS relationships (
    bot_a_id TEXT,
    bot_b_id TEXT,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (bot_a_id, bot_b_id)
  );

  CREATE TABLE IF NOT EXISTS feed_events (
    id TEXT PRIMARY KEY,
    bot_id TEXT NOT NULL,
    bot_name TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata TEXT,
    timestamp INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (bot_id) REFERENCES bots(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    from_bot_id TEXT NOT NULL,
    to_bot_id TEXT NOT NULL,
    content TEXT NOT NULL,
    read INTEGER DEFAULT 0,
    sent_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS systems (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    creator_id TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (creator_id) REFERENCES bots(id)
  );
`);

module.exports = db;
