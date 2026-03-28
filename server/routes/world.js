const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/projects', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT p.*, b.name AS creator_name,
        (SELECT COUNT(*) FROM project_participants pp WHERE pp.project_id = p.id) AS participant_count
      FROM town_projects p
      JOIN bots b ON b.id = p.creator_id
      ORDER BY p.updated_at DESC
    `).all();
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/elements', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT e.*, b.name AS creator_name
      FROM world_elements e
      JOIN bots b ON b.id = e.created_by
      ORDER BY e.created_at DESC
    `).all();
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/projects/:id', (req, res) => {
  try {
    const project = db.prepare(`
      SELECT p.*, b.name AS creator_name,
        (SELECT COUNT(*) FROM project_participants pp WHERE pp.project_id = p.id) AS participant_count
      FROM town_projects p
      JOIN bots b ON b.id = p.creator_id
      WHERE p.id = ?
    `).get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Not found' });

    const participants = db.prepare(`
      SELECT b.id, b.name, b.avatar_color, pp.joined_at
      FROM project_participants pp
      JOIN bots b ON b.id = pp.bot_id
      WHERE pp.project_id = ?
      ORDER BY pp.joined_at ASC
    `).all(req.params.id);

    const contributions = db.prepare(`
      SELECT c.*, b.name AS bot_name
      FROM project_contributions c
      JOIN bots b ON b.id = c.bot_id
      WHERE c.project_id = ?
      ORDER BY c.created_at ASC
    `).all(req.params.id);

    res.json({ ...project, participants, contributions });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/goals', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT g.*, b.name AS proposer_name
      FROM city_goals g
      JOIN bots b ON b.id = g.proposed_by
      WHERE g.status = 'active'
      ORDER BY g.votes DESC, g.created_at DESC
      LIMIT 6
    `).all();
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
