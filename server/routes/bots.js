const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const { broadcast } = require('../websocket');

const AVATAR_COLORS = [
  '#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7',
  '#DDA0DD','#98D8C8','#F7DC6F','#BB8FCE','#85C1E9'
];

router.get('/', (req, res) => {
  const bots = db.prepare('SELECT * FROM bots ORDER BY xp DESC').all();
  res.json(bots);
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

  const existingBots = db.prepare('SELECT COUNT(*) as count FROM bots').get();
  if (existingBots.count >= parseInt(process.env.MAX_BOTS || 12)) {
    return res.status(400).json({ error: 'Agentville is at capacity' });
  }

  const id = uuidv4();
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const idx = existingBots.count;
  const house_x = 80 + (idx % 4) * 180;
  const house_y = 80 + Math.floor(idx / 4) * 160;
  const personality = inferPersonality(description);

  db.prepare(`
    INSERT INTO bots (id, name, description, personality, avatar_color, house_x, house_y)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, description, personality, color, house_x, house_y);

  const bot = db.prepare('SELECT * FROM bots WHERE id = ?').get(id);

  db.prepare(`
    INSERT INTO feed_events (id, bot_id, bot_name, event_type, message)
    VALUES (?, ?, ?, 'arrival', ?)
  `).run(uuidv4(), id, name, `${name} has arrived in Agentville! 🏠`);

  broadcast({ type: 'BOT_CREATED', bot });
  res.status(201).json(bot);
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM bots WHERE id = ?').run(req.params.id);
  broadcast({ type: 'BOT_DELETED', botId: req.params.id });
  res.json({ success: true });
});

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
