const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const clubs = db.prepare('SELECT * FROM clubs').all();
  const result = clubs.map(club => ({
    ...club,
    members: db.prepare(`
      SELECT b.id, b.name, b.avatar_color FROM bots b
      JOIN club_members cm ON b.id = cm.bot_id WHERE cm.club_id = ?
    `).all(club.id),
    memberCount: db.prepare('SELECT COUNT(*) as c FROM club_members WHERE club_id = ?').get(club.id).c
  }));
  res.json(result);
});

router.get('/families', (req, res) => {
  const families = db.prepare('SELECT * FROM families').all();
  const result = families.map(f => ({
    ...f,
    partnerA: db.prepare('SELECT name, avatar_color FROM bots WHERE id = ?').get(f.partner_a_id),
    partnerB: db.prepare('SELECT name, avatar_color FROM bots WHERE id = ?').get(f.partner_b_id),
  }));
  res.json(result);
});

module.exports = router;
