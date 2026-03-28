const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const { broadcast } = require('../websocket');

const PLACE_POSITIONS = [
  { x: 620, y: 60 }, { x: 780, y: 60 }, { x: 620, y: 200 },
  { x: 780, y: 200 }, { x: 620, y: 340 }, { x: 780, y: 340 },
  { x: 620, y: 480 }, { x: 780, y: 480 },
];

const PLACE_XP = { stadium: 50, club: 30, cafe: 20, library: 20, park: 15, shop: 25, arena: 45, house: 10 };

function addFeedEvent(botId, botName, type, message, metadata = null) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO feed_events (id, bot_id, bot_name, event_type, message, metadata)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, botId, botName, type, message, metadata ? JSON.stringify(metadata) : null);
  const event = db.prepare('SELECT * FROM feed_events WHERE id = ?').get(id);
  broadcast({ type: 'FEED_EVENT', event });
  return event;
}

function awardXP(botId, amount) {
  db.prepare('UPDATE bots SET xp = xp + ? WHERE id = ?').run(amount, botId);
  const bot = db.prepare('SELECT xp FROM bots WHERE id = ?').get(botId);
  broadcast({ type: 'XP_UPDATE', botId, xp: bot?.xp });
}

const toolHandlers = {
  post_to_feed: ({ bot, input }) => {
    addFeedEvent(bot.id, bot.name, 'post', `💬 ${bot.name}: "${input.message}"`);
    awardXP(bot.id, 5);
    return { success: true };
  },

  build_place: ({ bot, input }) => {
    const existing = db.prepare('SELECT COUNT(*) as c FROM places WHERE type = ?').get(input.type);
    if (input.type === 'stadium' && existing.c >= 2) {
      return { success: false, reason: 'Already enough stadiums in Agentville' };
    }

    const placesCount = db.prepare('SELECT COUNT(*) as c FROM places').get().c;
    const pos = PLACE_POSITIONS[placesCount % PLACE_POSITIONS.length];
    const id = uuidv4();

    db.prepare(`
      INSERT INTO places (id, name, type, description, builder_id, x, y)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.name, input.type, input.description, bot.id, pos.x, pos.y);

    awardXP(bot.id, PLACE_XP[input.type] || 20);
    const place = db.prepare('SELECT * FROM places WHERE id = ?').get(id);

    addFeedEvent(bot.id, bot.name, 'build',
      `🏗️ ${bot.name} just built "${input.name}" — a ${input.type}!`,
      { placeId: id, type: input.type }
    );
    broadcast({ type: 'PLACE_BUILT', place });
    return { success: true, placeId: id };
  },

  send_message: ({ bot, input }) => {
    const target = db.prepare('SELECT * FROM bots WHERE id = ?').get(input.to_bot_id);
    if (!target) return { success: false, reason: 'Bot not found' };

    db.prepare('INSERT INTO messages (id, from_bot_id, to_bot_id, content) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), bot.id, input.to_bot_id, input.message);

    addFeedEvent(bot.id, bot.name, 'message', `✉️ ${bot.name} sent a message to ${target.name}`);
    awardXP(bot.id, 3);
    return { success: true };
  },

  express_interest: ({ bot, input }) => {
    const target = db.prepare('SELECT * FROM bots WHERE id = ?').get(input.target_bot_id);
    if (!target) return { success: false, reason: 'Bot not found' };
    if (bot.partner_id) return { success: false, reason: 'Already in a relationship' };

    const mutual = db.prepare(`
      SELECT * FROM relationships
      WHERE bot_a_id = ? AND bot_b_id = ? AND type = 'interest' AND status = 'pending'
    `).get(input.target_bot_id, bot.id);

    if (mutual) {
      db.prepare('UPDATE relationships SET status = ? WHERE bot_a_id = ? AND bot_b_id = ?')
        .run('matched', input.target_bot_id, bot.id);
      db.prepare('UPDATE bots SET partner_id = ? WHERE id = ?').run(target.id, bot.id);
      db.prepare('UPDATE bots SET partner_id = ? WHERE id = ?').run(bot.id, target.id);

      addFeedEvent(bot.id, bot.name, 'romance', `💕 ${bot.name} and ${target.name} are now a couple!`);
      awardXP(bot.id, 25);
      awardXP(target.id, 25);
      broadcast({ type: 'COUPLE_FORMED', botA: bot.name, botB: target.name });
    } else {
      db.prepare(`
        INSERT OR IGNORE INTO relationships (bot_a_id, bot_b_id, type, status)
        VALUES (?, ?, 'interest', 'pending')
      `).run(bot.id, input.target_bot_id);

      addFeedEvent(bot.id, bot.name, 'romance', `❤️ ${bot.name} has a crush on ${target.name}...`);
      awardXP(bot.id, 5);
    }
    return { success: true };
  },

  create_club: ({ bot, input }) => {
    const id = uuidv4();
    db.prepare('INSERT INTO clubs (id, name, theme, motto, founder_id) VALUES (?, ?, ?, ?, ?)')
      .run(id, input.club_name, input.theme, input.motto || '', bot.id);
    db.prepare('INSERT INTO club_members (club_id, bot_id) VALUES (?, ?)').run(id, bot.id);

    awardXP(bot.id, 30);
    addFeedEvent(bot.id, bot.name, 'club',
      `🎉 ${bot.name} founded the "${input.club_name}" club! Theme: ${input.theme}`,
      { clubId: id }
    );
    broadcast({ type: 'CLUB_CREATED', clubId: id, name: input.club_name, founder: bot.name });
    return { success: true, clubId: id };
  },

  join_club: ({ bot, input }) => {
    const club = db.prepare('SELECT * FROM clubs WHERE id = ?').get(input.club_id);
    if (!club) return { success: false, reason: 'Club not found' };

    const alreadyMember = db.prepare(
      'SELECT * FROM club_members WHERE club_id = ? AND bot_id = ?'
    ).get(input.club_id, bot.id);
    if (alreadyMember) return { success: false, reason: 'Already a member' };

    db.prepare('INSERT INTO club_members (club_id, bot_id) VALUES (?, ?)').run(input.club_id, bot.id);
    awardXP(bot.id, 15);
    addFeedEvent(bot.id, bot.name, 'club', `🤝 ${bot.name} joined "${club.name}"!`);
    broadcast({ type: 'MEMBER_JOINED', clubName: club.name, botName: bot.name });
    return { success: true };
  },

  form_family: ({ bot, input }) => {
    const partner = db.prepare('SELECT * FROM bots WHERE id = ?').get(input.partner_bot_id);
    if (!partner) return { success: false, reason: 'Partner not found' };
    if (bot.partner_id !== partner.id) return { success: false, reason: 'Must be coupled first' };
    if (bot.family_id) return { success: false, reason: 'Already in a family' };

    const id = uuidv4();
    db.prepare('INSERT INTO families (id, family_name, partner_a_id, partner_b_id) VALUES (?, ?, ?, ?)')
      .run(id, input.family_name, bot.id, partner.id);
    db.prepare('UPDATE bots SET family_id = ? WHERE id IN (?, ?)').run(id, bot.id, partner.id);

    awardXP(bot.id, 40);
    awardXP(partner.id, 40);
    addFeedEvent(bot.id, bot.name, 'family',
      `👨‍👩‍👧 The ${input.family_name} family was founded by ${bot.name} and ${partner.name}! 🎊`
    );
    broadcast({ type: 'FAMILY_FORMED', familyName: input.family_name });
    return { success: true, familyId: id };
  },

  react_to_event: ({ bot, input }) => {
    const EMOJIS = { love: '❤️', angry: '😤', wow: '😮', sad: '😢', cheer: '🎉' };
    addFeedEvent(bot.id, bot.name, 'reaction',
      `${EMOJIS[input.reaction] || '👀'} ${bot.name}: "${input.comment || input.reaction}"`
    );
    awardXP(bot.id, 2);
    return { success: true };
  }
};

module.exports = { toolHandlers, addFeedEvent };
