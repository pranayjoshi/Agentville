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

module.exports = router;
