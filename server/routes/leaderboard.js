const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const bots = db.prepare(`
    SELECT id, name, avatar_color, xp, status,
      (SELECT COUNT(*) FROM places WHERE builder_id = bots.id) as places_built,
      (SELECT COUNT(*) FROM club_members WHERE bot_id = bots.id) as clubs_joined
    FROM bots WHERE COALESCE(is_npc,0)=0 ORDER BY xp DESC LIMIT 10
  `).all();
  res.json(bots);
});

module.exports = router;
