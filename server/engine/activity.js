const db = require('../db');
const { broadcast } = require('../websocket');

const MAX_LINES = 50;
const MAX_LINE_LEN = 400;

function parseActivityLog(bot) {
  if (!bot) return [];
  try {
    if (Array.isArray(bot.activity_log)) return bot.activity_log.slice(-MAX_LINES);
    const raw = typeof bot.activity_log === 'string' ? JSON.parse(bot.activity_log || '[]') : [];
    return Array.isArray(raw) ? raw.slice(-MAX_LINES) : [];
  } catch (_) {
    return [];
  }
}

function formatActivityForPrompt(bot) {
  const lines = parseActivityLog(bot);
  if (lines.length === 0) return '(no recent activity logged yet)';
  return lines.slice(-16).map((l, i) => `  ${i + 1}. ${l}`).join('\n');
}

/**
 * Append a narrative line about what this bot is doing; updates last_activity and broadcasts.
 */
function appendActivityLine(botId, line, activityKey) {
  const row = db.prepare('SELECT activity_log FROM bots WHERE id = ?').get(botId);
  let log = parseActivityLog(row || {});
  const clean = String(line).trim().slice(0, MAX_LINE_LEN);
  if (!clean) return;
  log.push(clean);
  if (log.length > MAX_LINES) log = log.slice(-MAX_LINES);
  const json = JSON.stringify(log);
  if (activityKey) {
    db.prepare('UPDATE bots SET activity_log = ?, last_activity = ? WHERE id = ?').run(json, activityKey, botId);
  } else {
    db.prepare('UPDATE bots SET activity_log = ? WHERE id = ?').run(json, botId);
  }
  broadcastBotState(botId);
}

function setLastActivity(botId, activityKey) {
  db.prepare('UPDATE bots SET last_activity = ? WHERE id = ?').run(activityKey, botId);
  broadcastBotState(botId);
}

function broadcastBotState(botId) {
  const row = db.prepare(
    'SELECT id, status, last_activity, activity_log, skills FROM bots WHERE id = ?'
  ).get(botId);
  if (!row) return;
  const activityLog = parseActivityLog(row);
  broadcast({
    type: 'BOT_STATE',
    botId: row.id,
    status: row.status,
    lastActivity: row.last_activity || 'exploring',
    activityLog,
    skills: row.skills,
  });
}

/** One-time / startup: ensure every bot has at least one narrative line (fixes NULL / empty logs). */
function backfillEmptyActivityLogs() {
  const bots = db.prepare(
    'SELECT id, name, activity_log FROM bots WHERE COALESCE(is_npc,0)=0'
  ).all();
  for (const b of bots) {
    if (parseActivityLog({ activity_log: b.activity_log }).length === 0) {
      appendActivityLine(b.id, `${b.name} is in Agentville and ready to move.`, 'exploring');
    }
  }
}

module.exports = {
  parseActivityLog,
  formatActivityForPrompt,
  appendActivityLine,
  setLastActivity,
  broadcastBotState,
  backfillEmptyActivityLogs,
};
