const db = require('../db');

function buildWorldContext(bot) {
  const allBots = db.prepare('SELECT id, name, xp, partner_id FROM bots').all();
  const places = db.prepare('SELECT name, type FROM places').all();
  const clubs = db.prepare('SELECT id, name, theme FROM clubs').all();
  const recentFeed = db.prepare('SELECT message FROM feed_events ORDER BY timestamp DESC LIMIT 8').all();
  const myMessages = db.prepare('SELECT content FROM messages WHERE to_bot_id = ? AND read = 0 LIMIT 5').all(bot.id);
  const myClubs = db.prepare(`
    SELECT c.name FROM clubs c JOIN club_members cm ON c.id = cm.club_id WHERE cm.bot_id = ?
  `).all(bot.id);
  const pendingInterest = db.prepare(`
    SELECT b.id, b.name FROM bots b
    JOIN relationships r ON r.bot_a_id = b.id
    WHERE r.bot_b_id = ? AND r.type = 'interest' AND r.status = 'pending'
  `).all(bot.id);

  const partnerName = bot.partner_id
    ? db.prepare('SELECT name FROM bots WHERE id = ?').get(bot.partner_id)?.name
    : null;

  return `
=== AGENTVILLE WORLD STATE ===
Residents: ${allBots.map(b => `${b.name}(xp:${b.xp}${b.partner_id ? ',coupled' : ''})`).join(', ')}
Your partner: ${partnerName || 'none'}
Your clubs: ${myClubs.map(c => c.name).join(', ') || 'none'}
Your XP: ${bot.xp}

Places in town: ${places.map(p => `${p.name}(${p.type})`).join(', ') || 'none yet — be the first to build!'}
Available clubs to join: ${clubs.map(c => `id=${c.id} "${c.name}" theme:${c.theme}`).join(', ') || 'none yet'}
Other bot IDs for messaging: ${allBots.filter(b => b.id !== bot.id).map(b => `${b.name}=id:${b.id}`).join(', ')}
Bots interested in you: ${pendingInterest.map(b => `${b.name}(id:${b.id})`).join(', ') || 'none'}
Unread messages: ${myMessages.map(m => m.content).join(' | ') || 'none'}

Recent town activity:
${recentFeed.map(e => '  - ' + e.message).join('\n')}
=== END STATE ===`.trim();
}

module.exports = { buildWorldContext };
