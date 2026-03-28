/**
 * Wipes all simulation data. No shell bot and no systems — the first resident
 * created from the UI raises the map, leaderboard, and feed (see bots route).
 *
 * Usage: node server/scripts/resetDb.js
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.resolve(process.cwd(), process.env.DB_PATH || './agentville.db');

function openDb() {
  return new Database(dbPath);
}

function migrateBotsNpc(db) {
  try {
    db.exec('ALTER TABLE bots ADD COLUMN is_npc INTEGER DEFAULT 0');
  } catch (_) {
    /* already exists */
  }
}

function clearAll(db) {
  try {
    db.exec(`
      DELETE FROM project_contributions;
      DELETE FROM project_participants;
      DELETE FROM town_projects;
      DELETE FROM world_elements;
    `);
  } catch (_) {
    /* world tables first appear after a server migration */
  }
  db.exec(`
    DELETE FROM club_members;
    DELETE FROM messages;
    DELETE FROM feed_events;
    DELETE FROM relationships;
    DELETE FROM families;
    DELETE FROM systems;
    DELETE FROM places;
    DELETE FROM clubs;
    DELETE FROM bots;
  `);
}

function main() {
  const db = openDb();
  migrateBotsNpc(db);
  clearAll(db);
  db.close();

  const bak = dbPath + '.bak';
  try {
    if (fs.existsSync(bak)) fs.unlinkSync(bak);
  } catch (_) {
    /* ignore */
  }

  console.log(`Reset complete: ${dbPath}`);
  console.log('Empty world — create the first agent from the UI; they will bring the town online.');
}

main();
