const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const events = db.prepare('SELECT * FROM feed_events ORDER BY timestamp DESC LIMIT ?').all(limit);
  res.json(events.reverse());
});

module.exports = router;
