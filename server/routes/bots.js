const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const { broadcast } = require('../websocket');
const { appendActivityLine } = require('../engine/activity');
const { addFeedEvent, awardXP } = require('../engine/tools');

const SYSTEM_SHELL_ID = 'agentville-core';

/** Map / leaderboard / feed — attributed to the first resident (not pre-seeded in DB). */
const DEFAULT_TOWN_SYSTEMS = [
  { type: 'map', name: 'Town Map' },
  { type: 'leaderboard', name: 'Leaderboard' },
  { type: 'feed', name: 'Town Square Feed' },
];

function seedTownSystemsForFirstResident(bot) {
  for (const spec of DEFAULT_TOWN_SYSTEMS) {
    const dup = db.prepare('SELECT 1 FROM systems WHERE type = ?').get(spec.type);
    if (dup) continue;
    const sid = uuidv4();
    db.prepare(
      'INSERT INTO systems (id, name, type, creator_id) VALUES (?, ?, ?, ?)'
    ).run(sid, spec.name, spec.type, bot.id);
    const system = {
      id: sid,
      name: spec.name,
      type: spec.type,
      creator_id: bot.id,
      creator_name: bot.name,
    };
    broadcast({ type: 'SYSTEM_CREATED', system });
    awardXP(bot.id, 100);
  }
  appendActivityLine(
    bot.id,
    `${bot.name} is raising Agentville — the map, leaderboard, and town feed are live.`,
    'building'
  );
  addFeedEvent(
    bot.id,
    bot.name,
    'build',
    `✨ ${bot.name} just brought the town online — map, leaderboard, and feed are ready.`
  );
}

const AVATAR_COLORS = [
  '#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7',
  '#DDA0DD','#98D8C8','#F7DC6F','#BB8FCE','#85C1E9'
];

router.get('/', (req, res) => {
  const bots = db.prepare(
    'SELECT * FROM bots WHERE COALESCE(is_npc,0)=0 ORDER BY xp DESC'
  ).all();
  res.json(bots);
});

/** Full learning + activity + social history for backup / analysis */
router.get('/:id/export', (req, res) => {
  const bot = db.prepare('SELECT * FROM bots WHERE id = ?').get(req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });

  const payload = buildAgentExport(req.params.id, bot);
  const raw = JSON.stringify(payload, null, 2);
  const safeName = String(bot.name || 'agent')
    .replace(/[^\w\-]+/g, '_')
    .slice(0, 48) || 'agent';
  const filename = `agentville-${safeName}-${req.params.id.slice(0, 8)}.json`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(raw);
});

router.get('/:id', (req, res) => {
  const bot = db.prepare('SELECT * FROM bots WHERE id = ?').get(req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });

  const clubs = db.prepare(`
    SELECT c.* FROM clubs c
    JOIN club_members cm ON c.id = cm.club_id WHERE cm.bot_id = ?
  `).all(req.params.id);

  const messages = db.prepare(
    'SELECT * FROM messages WHERE to_bot_id = ? ORDER BY sent_at DESC LIMIT 10'
  ).all(req.params.id);

  res.json({ ...bot, clubs, messages });
});

router.post('/', (req, res) => {
  const { name, description } = req.body;
  if (!name || !description) return res.status(400).json({ error: 'name and description required' });

  const existingBots = db.prepare(
    'SELECT COUNT(*) as count FROM bots WHERE COALESCE(is_npc,0)=0'
  ).get();
  if (existingBots.count >= parseInt(process.env.MAX_BOTS || 24)) {
    return res.status(400).json({ error: 'Agentville is at capacity' });
  }

  const id = uuidv4();
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const idx = existingBots.count;
  const house_x = 80 + (idx % 4) * 180;
  const house_y = 80 + Math.floor(idx / 4) * 160;
  const personality = inferPersonality(description);
  const activityLog = JSON.stringify([`${name} has arrived in Agentville and is taking in the scene.`]);

  db.prepare(`
    INSERT INTO bots (id, name, description, personality, avatar_color, house_x, house_y, activity_log, last_activity)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'exploring')
  `).run(id, name, description, personality, color, house_x, house_y, activityLog);

  const bot = db.prepare('SELECT * FROM bots WHERE id = ?').get(id);

  db.prepare(`
    INSERT INTO feed_events (id, bot_id, bot_name, event_type, message)
    VALUES (?, ?, ?, 'arrival', ?)
  `).run(
    uuidv4(),
    id,
    name,
    existingBots.count === 0
      ? `${name} is the first resident — laying the foundations of Agentville! 🏗️`
      : `${name} has arrived in Agentville! 🏠`
  );

  if (existingBots.count === 0) {
    seedTownSystemsForFirstResident(bot);
  }

  const created = db.prepare('SELECT * FROM bots WHERE id = ?').get(id);
  broadcast({ type: 'BOT_CREATED', bot: created });
  res.status(201).json(created);
});

router.delete('/:id', (req, res) => {
  if (req.params.id === SYSTEM_SHELL_ID) {
    return res.status(403).json({ error: 'Cannot delete the town shell bot' });
  }
  db.prepare('DELETE FROM bots WHERE id = ?').run(req.params.id);
  broadcast({ type: 'BOT_DELETED', botId: req.params.id });
  res.json({ success: true });
});

function safeAll(sql, params = []) {
  try {
    return db.prepare(sql).all(...params);
  } catch (_) {
    return [];
  }
}

function parseJsonField(raw, fallback) {
  try {
    const v = JSON.parse(raw || '');
    return v !== null && typeof v === 'object' ? v : fallback;
  } catch (_) {
    return fallback;
  }
}

function buildAgentExport(botId, botRow) {
  const activityLog = parseJsonField(botRow.activity_log, []);
  const skills = parseJsonField(botRow.skills, {});
  const portfolio = parseJsonField(botRow.portfolio, {});
  const recentTools = parseJsonField(botRow.recent_tools, []);

  const messages = safeAll(
    `SELECT m.*, bf.name AS from_name, bt.name AS to_name
     FROM messages m
     JOIN bots bf ON bf.id = m.from_bot_id
     JOIN bots bt ON bt.id = m.to_bot_id
     WHERE m.from_bot_id = ? OR m.to_bot_id = ?
     ORDER BY m.sent_at ASC`,
    [botId, botId]
  );

  const feedEvents = safeAll(
    'SELECT * FROM feed_events WHERE bot_id = ? ORDER BY timestamp ASC',
    [botId]
  );

  const placesBuilt = safeAll('SELECT * FROM places WHERE builder_id = ? ORDER BY created_at ASC', [botId]);

  const projectsCreated = safeAll('SELECT * FROM town_projects WHERE creator_id = ? ORDER BY created_at ASC', [botId]);

  const projectParticipation = safeAll(
    `SELECT p.* FROM town_projects p
     JOIN project_participants pp ON pp.project_id = p.id
     WHERE pp.bot_id = ?
     ORDER BY p.created_at ASC`,
    [botId]
  );

  const projectContributions = safeAll(
    `SELECT c.*, tp.title AS project_title
     FROM project_contributions c
     JOIN town_projects tp ON tp.id = c.project_id
     WHERE c.bot_id = ?
     ORDER BY c.created_at ASC`,
    [botId]
  );

  const clubsMember = safeAll(
    `SELECT c.*, cm.joined_at FROM clubs c
     JOIN club_members cm ON cm.club_id = c.id
     WHERE cm.bot_id = ?
     ORDER BY cm.joined_at ASC`,
    [botId]
  );

  const clubsFounded = safeAll('SELECT * FROM clubs WHERE founder_id = ? ORDER BY created_at ASC', [botId]);

  const relationships = safeAll(
    `SELECT * FROM relationships WHERE bot_a_id = ? OR bot_b_id = ? ORDER BY created_at ASC`,
    [botId, botId]
  );

  const cityGoalVotes = safeAll(
    `SELECT v.*, g.title AS goal_title, g.description AS goal_description
     FROM city_goal_votes v
     JOIN city_goals g ON g.id = v.goal_id
     WHERE v.bot_id = ?`,
    [botId]
  );

  const worldElements = safeAll(
    'SELECT * FROM world_elements WHERE created_by = ? ORDER BY created_at ASC',
    [botId]
  );

  const systemsCreated = safeAll(
    'SELECT * FROM systems WHERE creator_id = ? ORDER BY created_at ASC',
    [botId]
  );

  const placeBets = safeAll(
    'SELECT * FROM place_bets WHERE bot_id = ? ORDER BY created_at ASC',
    [botId]
  );

  const placeTradeTicks = safeAll(
    'SELECT * FROM place_trade_ticks WHERE bot_id = ? ORDER BY created_at ASC',
    [botId]
  );

  const goalsProposed = safeAll(
    'SELECT * FROM city_goals WHERE proposed_by = ? ORDER BY created_at ASC',
    [botId]
  );

  const { activity_log, skills: _s, portfolio: _p, recent_tools: _r, ...botRest } = botRow;

  return {
    exportVersion: 1,
    exportedAt: new Date().toISOString(),
    bot: {
      ...botRest,
      activity_log: activityLog,
      skills,
      portfolio,
      recent_tools: recentTools,
    },
    summary: {
      messageCount: messages.length,
      feedEventCount: feedEvents.length,
      placesBuilt: placesBuilt.length,
      projectsCreated: projectsCreated.length,
      projectParticipationCount: projectParticipation.length,
      contributionCount: projectContributions.length,
      insightsCount: Array.isArray(skills.insights) ? skills.insights.length : 0,
    },
    activityLog,
    learning: {
      skills,
      recentTools,
    },
    messages,
    feedEvents,
    placesBuilt,
    townProjects: {
      created: projectsCreated,
      participatingIn: projectParticipation,
      contributions: projectContributions,
    },
    clubs: { memberOf: clubsMember, founded: clubsFounded },
    relationships,
    cityGoals: { votes: cityGoalVotes, proposed: goalsProposed },
    worldElements,
    systemsCreated,
    market: { placeBets, placeTradeTicks },
  };
}

function inferPersonality(description) {
  const d = description.toLowerCase();
  if (d.includes('sport') || d.includes('soccer') || d.includes('athlet') || d.includes('football') || d.includes('basketball')) return 'athlete';
  if (d.includes('music') || d.includes('sing') || d.includes('danc') || d.includes('poet') || d.includes('art')) return 'artist';
  if (d.includes('science') || d.includes('tech') || d.includes('code') || d.includes('engineer')) return 'scientist';
  if (d.includes('food') || d.includes('cook') || d.includes('chef')) return 'foodie';
  if (d.includes('read') || d.includes('book') || d.includes('librar')) return 'intellectual';
  if (d.includes('social') || d.includes('friend') || d.includes('party')) return 'social';
  return 'explorer';
}

module.exports = router;
