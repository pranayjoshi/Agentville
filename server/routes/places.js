const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const places = db.prepare(`
    SELECT p.*, b.name as builder_name, b.avatar_color as builder_color
    FROM places p JOIN bots b ON p.builder_id = b.id
    ORDER BY p.created_at DESC
  `).all();
  res.json(places);
});

router.get('/stats', (req, res) => {
  const stats = db.prepare('SELECT type, COUNT(*) as count FROM places GROUP BY type').all();
  res.json(stats);
});

router.get('/:id/bets', (req, res) => {
  try {
    const bets = db.prepare(`
      SELECT pb.id, pb.place_id, pb.bot_id, pb.content, pb.stake_hint, pb.created_at,
             b.name as bot_name, b.avatar_color
      FROM place_bets pb
      JOIN bots b ON b.id = pb.bot_id
      WHERE pb.place_id = ?
      ORDER BY pb.created_at DESC
      LIMIT 30
    `).all(req.params.id);
    res.json(bets);
  } catch (e) {
    res.json([]);
  }
});

router.get('/:id/floor-trades', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT symbol, price, action, created_at, bot_id
      FROM place_trade_ticks
      WHERE place_id = ?
      ORDER BY created_at DESC
      LIMIT 40
    `).all(req.params.id);
    res.json(rows.reverse());
  } catch (e) {
    res.json([]);
  }
});

router.get('/:id/occupants', (req, res) => {
  try {
    const occupants = db.prepare(`
      SELECT id, name, avatar_color, personality 
      FROM bots WHERE current_place_id = ? AND COALESCE(is_npc,0)=0
    `).all(req.params.id);
    res.json(occupants);
  } catch(e) {
    res.json([]);
  }
});

module.exports = router;
