const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const { broadcast } = require('../websocket');
const { appendActivityLine } = require('./activity');
const { buildPanelPayload, mergePanelUpdate } = require('./placePanel');
const { mergeLearning } = require('./skillsStore');

/** Record that bot used a tool — keeps a rolling window of last 10 tool names */
function recordToolUse(botId, toolName) {
  try {
    const row = db.prepare('SELECT recent_tools FROM bots WHERE id = ?').get(botId);
    let arr = [];
    try { arr = JSON.parse(row?.recent_tools || '[]'); } catch (_) {}
    arr.unshift(toolName);
    if (arr.length > 10) arr.length = 10;
    db.prepare('UPDATE bots SET recent_tools = ? WHERE id = ?').run(JSON.stringify(arr), botId);
  } catch (_) { /* ignore on old DBs */ }
}

const PLACE_POSITIONS = [
  { x: 620, y: 60 }, { x: 780, y: 60 }, { x: 620, y: 200 },
  { x: 780, y: 200 }, { x: 620, y: 340 }, { x: 780, y: 340 },
  { x: 620, y: 480 }, { x: 780, y: 480 },
];

/** Physical landmarks on the map (between residential and town center) — agents place via place_world_element */
const WORLD_ELEMENT_SPOTS = [
  { x: 820, y: 480 }, { x: 920, y: 520 }, { x: 880, y: 620 },
  { x: 780, y: 580 }, { x: 980, y: 560 }, { x: 1000, y: 680 },
  { x: 840, y: 720 }, { x: 900, y: 400 }, { x: 760, y: 440 },
  { x: 1020, y: 440 }, { x: 840, y: 560 }, { x: 940, y: 640 },
];

function findFreeWorldElementSpot() {
  const rows = db.prepare('SELECT x, y FROM world_elements').all();
  const taken = new Set();
  for (const r of rows) {
    for (let i = 0; i < WORLD_ELEMENT_SPOTS.length; i++) {
      const s = WORLD_ELEMENT_SPOTS[i];
      if (Math.abs(r.x - s.x) < 2 && Math.abs(r.y - s.y) < 2) taken.add(i);
    }
  }
  for (let i = 0; i < WORLD_ELEMENT_SPOTS.length; i++) {
    if (!taken.has(i)) return i;
  }
  return null;
}

function getTownProjectRow(projectId) {
  return db.prepare(`
    SELECT p.*, b.name AS creator_name,
      (SELECT COUNT(*) FROM project_participants pp WHERE pp.project_id = p.id) AS participant_count
    FROM town_projects p
    JOIN bots b ON b.id = p.creator_id
    WHERE p.id = ?
  `).get(projectId);
}

function getWorldElementRow(elementId) {
  return db.prepare(`
    SELECT e.*, b.name AS creator_name
    FROM world_elements e
    JOIN bots b ON b.id = e.created_by
    WHERE e.id = ?
  `).get(elementId);
}

const PLACE_XP = {
  stadium: 50,
  club: 30,
  cafe: 20,
  library: 20,
  park: 15,
  shop: 25,
  arena: 45,
  house: 10,
  trading_house: 55,
  exchange: 55,
  bank: 40,
};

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
  create_system_tab: ({ bot, input }) => {
    // Prevent duplicate tabs of the same type globally
    const existing = db.prepare('SELECT * FROM systems WHERE type = ?').get(input.tab_type);
    if (existing) {
      return { success: false, reason: `A system of type '${input.tab_type}' already exists.` };
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO systems (id, name, type, creator_id)
      VALUES (?, ?, ?, ?)
    `).run(id, input.tab_name, input.tab_type, bot.id);

    awardXP(bot.id, 100);
    appendActivityLine(bot.id, `${bot.name} brought online the "${input.tab_name}" system (${input.tab_type} tab).`, 'building');

    const system = { id, name: input.tab_name, type: input.tab_type, creator_id: bot.id, creator_name: bot.name };
    broadcast({ type: 'SYSTEM_CREATED', system });

    addFeedEvent(bot.id, bot.name, 'build', `✨ ${bot.name} just initialized the "${input.tab_name}" system!`);

    return { success: true, systemId: id };
  },

  post_to_feed: ({ bot, input }) => {
    addFeedEvent(bot.id, bot.name, 'post', `💬 ${bot.name}: "${input.message}"`);
    awardXP(bot.id, 5);
    appendActivityLine(bot.id, `${bot.name} posts to the town feed: "${input.message}"`, 'communicating');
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
    const panelPayload = buildPanelPayload(input);
    const panelJson = JSON.stringify(panelPayload);

    db.prepare(`
      INSERT INTO places (id, name, type, description, builder_id, x, y, panel_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.name, input.type, input.description, bot.id, pos.x, pos.y, panelJson);

    const xpKey = String(input.type || '').toLowerCase();
    awardXP(bot.id, PLACE_XP[xpKey] || PLACE_XP[input.type] || 20);
    const place = db.prepare('SELECT * FROM places WHERE id = ?').get(id);

    addFeedEvent(bot.id, bot.name, 'build',
      `🏗️ ${bot.name} just built "${input.name}" — a ${input.type}!`,
      { placeId: id, type: input.type }
    );
    broadcast({ type: 'PLACE_BUILT', place });
    appendActivityLine(
      bot.id,
      `${bot.name} is putting up "${input.name}" — a new ${input.type} with a visitor panel: "${panelPayload.headline}".`,
      'building'
    );
    return { success: true, placeId: id };
  },

  update_place_panel: ({ bot, input }) => {
    const place = db.prepare('SELECT * FROM places WHERE id = ?').get(input.place_id);
    if (!place) return { success: false, reason: 'Place not found' };
    const me = db.prepare('SELECT current_place_id FROM bots WHERE id = ?').get(bot.id);
    const visiting = me?.current_place_id === place.id;
    if (place.builder_id !== bot.id && !visiting) {
      return { success: false, reason: 'Must be the builder or currently visiting this place.' };
    }
    const nextJson = mergePanelUpdate(place.panel_json, input);
    db.prepare('UPDATE places SET panel_json = ? WHERE id = ?').run(nextJson, place.id);
    const updated = db.prepare('SELECT * FROM places WHERE id = ?').get(place.id);
    broadcast({ type: 'PLACE_UPDATED', place: updated });
    awardXP(bot.id, 4);
    appendActivityLine(
      bot.id,
      `${bot.name} updates the storyboard for "${place.name}" after new ideas.`,
      'building'
    );
    return { success: true, placeId: place.id };
  },

  record_place_bet: ({ bot, input }) => {
    const place = db.prepare('SELECT * FROM places WHERE id = ?').get(input.place_id);
    if (!place) return { success: false, reason: 'Place not found' };
    const me = db.prepare('SELECT current_place_id FROM bots WHERE id = ?').get(bot.id);
    if (me?.current_place_id !== place.id) {
      return {
        success: false,
        reason: 'Visit this place first (visit_place), then post a floor bet while inside.',
      };
    }
    const betId = uuidv4();
    db.prepare(`
      INSERT INTO place_bets (id, place_id, bot_id, content, stake_hint)
      VALUES (?, ?, ?, ?, ?)
    `).run(betId, place.id, bot.id, input.content, input.stake_hint || '');
    awardXP(bot.id, 4);
    broadcast({ type: 'PLACE_BET_ADDED', placeId: place.id, betId });
    addFeedEvent(
      bot.id,
      bot.name,
      'place_bet',
      `🎲 ${bot.name} posted a floor bet at "${place.name}": ${input.content.slice(0, 120)}${input.content.length > 120 ? '…' : ''}`
    );
    appendActivityLine(
      bot.id,
      `${bot.name} throws down a bet at "${place.name}".`,
      'trading'
    );
    return { success: true, betId };
  },

  send_message: ({ bot, input }) => {
    const target = db.prepare('SELECT * FROM bots WHERE id = ?').get(input.to_bot_id);
    if (!target) return { success: false, reason: 'Bot not found' };

    db.prepare('INSERT INTO messages (id, from_bot_id, to_bot_id, content) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), bot.id, input.to_bot_id, input.message);

    addFeedEvent(bot.id, bot.name, 'message', `✉️ ${bot.name} sent a message to ${target.name}`);
    broadcast({ type: 'COMMUNICATION_EVENT', fromBotId: bot.id, toBotId: target.id });
    awardXP(bot.id, 3);
    appendActivityLine(bot.id, `${bot.name} messaged ${target.name}: "${input.message}"`, 'communicating');
    appendActivityLine(target.id, `${target.name} got a note from ${bot.name} and reads it closely.`, 'communicating');
    return { success: true };
  },

  message_everyone: ({ bot, input }) => {
    const others = db.prepare(
      'SELECT id, name FROM bots WHERE id != ? AND COALESCE(is_npc,0)=0'
    ).all(bot.id);
    if (others.length === 0) return { success: false, reason: 'No other residents' };
    const msg = input.message;
    const ins = db.prepare(
      'INSERT INTO messages (id, from_bot_id, to_bot_id, content) VALUES (?, ?, ?, ?)'
    );
    for (const t of others) {
      ins.run(uuidv4(), bot.id, t.id, msg);
    }
    addFeedEvent(
      bot.id,
      bot.name,
      'message',
      `📣 ${bot.name} messaged everyone in town (${others.length} residents)`
    );
    broadcast({ type: 'TOWN_BROADCAST', fromBotId: bot.id, count: others.length });
    awardXP(bot.id, 5);
    appendActivityLine(
      bot.id,
      `${bot.name} sends a round-robin to all ${others.length} residents.`,
      'communicating'
    );
    return { success: true, reached: others.length };
  },

  client_ui_action: ({ bot, input }) => {
    const action = String(input.action || '').toLowerCase().trim();
    const allowed = new Set([
      'toast',
      'open_bot_creator',
      'close_bot_creator',
      'select_bot',
      'select_place',
      'clear_selection',
      'show_stock_panel',
      'hide_stock_panel',
    ]);
    if (!allowed.has(action)) return { success: false, reason: 'Unknown or missing action' };
    const botId = input.bot_id || input.botId || '';
    const placeId = input.place_id || input.placeId || '';
    broadcast({
      type: 'CLIENT_UI_ACTION',
      action,
      message: input.message || '',
      bot_id: botId,
      place_id: placeId,
    });
    appendActivityLine(bot.id, `${bot.name} adjusts the app UI (${action}).`, 'building');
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
      appendActivityLine(bot.id, `${bot.name} and ${target.name} are officially a couple — sparks flew both ways.`, 'socializing');
      appendActivityLine(target.id, `${target.name} and ${bot.name} are together now.`, 'socializing');
    } else {
      db.prepare(`
        INSERT OR IGNORE INTO relationships (bot_a_id, bot_b_id, type, status)
        VALUES (?, ?, 'interest', 'pending')
      `).run(bot.id, input.target_bot_id);

      addFeedEvent(bot.id, bot.name, 'romance', `❤️ ${bot.name} has a crush on ${target.name}...`);
      awardXP(bot.id, 5);
      appendActivityLine(bot.id, `${bot.name} admits they're into ${target.name} — now the ball's in their court.`, 'socializing');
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
    appendActivityLine(bot.id, `${bot.name} starts the "${input.club_name}" club — theme: ${input.theme}.`, 'socializing');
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
    appendActivityLine(bot.id, `${bot.name} joins "${club.name}" and looks for friends.`, 'socializing');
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
    appendActivityLine(bot.id, `${bot.name} and ${partner.name} form the ${input.family_name} family.`, 'socializing');
    appendActivityLine(partner.id, `${partner.name} and ${bot.name} begin their life as the ${input.family_name}s.`, 'socializing');
    return { success: true, familyId: id };
  },

  visit_place: ({ bot, input }) => {
    const place = db.prepare('SELECT * FROM places WHERE id = ?').get(input.place_id);
    if (!place) return { success: false, reason: 'Place not found' };

    db.prepare('UPDATE places SET visitors = visitors + 1 WHERE id = ?').run(input.place_id);
    db.prepare('UPDATE bots SET current_place_id = ? WHERE id = ?').run(input.place_id, bot.id);
    awardXP(bot.id, 5);
    addFeedEvent(bot.id, bot.name, 'visit', `🚶 ${bot.name} is spending time at "${place.name}"`);
    const t = (place.type || '').toLowerCase();
    const activity = t === 'library' ? 'learning' : t === 'arena' || t === 'stadium' ? 'training' : 'exploring';
    appendActivityLine(
      bot.id,
      `${bot.name} hangs out at "${place.name}" (${place.type}) — taking in the vibe.`,
      activity
    );
    return { success: true };
  },

  challenge_to_fight: ({ bot, input }) => {
    const opponent = db.prepare('SELECT * FROM bots WHERE id = ?').get(input.opponent_id);
    if (!opponent) return { success: false, reason: 'Opponent not found' };
    if (opponent.id === bot.id) return { success: false, reason: 'Cannot fight yourself' };

    // Determine winner (weighted by XP slightly)
    const botChance = 0.5 + (bot.xp - (opponent.xp || 0)) * 0.001;
    const clampedChance = Math.max(0.25, Math.min(0.75, botChance));
    const botWins = Math.random() < clampedChance;

    const winner = botWins ? bot : opponent;
    const loser = botWins ? opponent : bot;

    db.prepare('UPDATE bots SET wins = wins + 1 WHERE id = ?').run(winner.id);
    db.prepare('UPDATE bots SET losses = losses + 1 WHERE id = ?').run(loser.id);
    awardXP(winner.id, 20);
    awardXP(loser.id, 5);

    const trashTalk = input.trash_talk ? ` "${input.trash_talk}"` : '';
    addFeedEvent(bot.id, bot.name, 'fight',
      `⚔️ FIGHT! ${bot.name}${trashTalk} vs ${opponent.name} — ${winner.name} wins! 🏆`
    );
    broadcast({
      type: 'FIGHT_EVENT',
      challenger: { id: bot.id, name: bot.name },
      opponent: { id: opponent.id, name: opponent.name },
      winnerId: winner.id,
      loserId: loser.id,
    });
    appendActivityLine(
      bot.id,
      `${bot.name} brawls with ${opponent.name} — ${winner.name} wins.`,
      'training'
    );
    appendActivityLine(
      opponent.id,
      `${opponent.name} trades blows with ${bot.name} — ${winner.name} takes the match.`,
      'training'
    );
    return { success: true, winner: winner.name, loser: loser.name };
  },

  trade_stocks: ({ bot, input }) => {
    const symbol = (input.stock_symbol || 'AGNT').toUpperCase();
    const action = (input.action || 'buy').toLowerCase();
    const amount = Math.max(1, Math.min(10000, parseInt(input.amount) || 10));

    // Simulate price movement
    const basePrice = {
      'AAPL': 185, 'TSLA': 245, 'MEME': 42, 'DOGE': 0.15,
      'AGNT': 100, 'GOOG': 170, 'META': 500, 'NVDA': 880,
    }[symbol] || (50 + Math.random() * 100);
    const priceChange = (Math.random() - 0.45) * basePrice * 0.1; // slight bull bias
    const currentPrice = Math.max(0.01, basePrice + priceChange);
    const totalValue = Math.round(currentPrice * amount * 100) / 100;

    // Update portfolio
    let portfolio = {};
    try { portfolio = JSON.parse(bot.portfolio || '{}'); } catch (_) {}

    if (action === 'buy') {
      portfolio[symbol] = (portfolio[symbol] || 0) + amount;
    } else {
      const held = portfolio[symbol] || 0;
      if (held < amount) return { success: false, reason: `Only holding ${held} shares of ${symbol}` };
      portfolio[symbol] = held - amount;
      if (portfolio[symbol] === 0) delete portfolio[symbol];
    }

    db.prepare('UPDATE bots SET portfolio = ? WHERE id = ?').run(JSON.stringify(portfolio), bot.id);

    const gain = action === 'buy' ? -totalValue : totalValue;
    const emoji = gain >= 0 ? '📈' : '📉';
    const xpReward = Math.max(2, Math.min(15, Math.abs(Math.round(priceChange))));
    awardXP(bot.id, xpReward);

    addFeedEvent(bot.id, bot.name, 'trade',
      `${emoji} ${bot.name} ${action === 'buy' ? 'bought' : 'sold'} ${amount}x $${symbol} at $${currentPrice.toFixed(2)} ($${totalValue.toFixed(2)})`
    );
    const placeId = bot.current_place_id || '';
    if (placeId) {
      try {
        db.prepare(`
          INSERT INTO place_trade_ticks (id, place_id, bot_id, symbol, price, action)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(uuidv4(), placeId, bot.id, symbol, currentPrice, action);
      } catch (e) {
        /* table missing on old db — ignore */
      }
    }

    broadcast({
      type: 'TRADE_EVENT',
      botId: bot.id,
      botName: bot.name,
      symbol,
      action,
      amount,
      price: currentPrice.toFixed(2),
      total: totalValue.toFixed(2),
      portfolio,
      placeId: placeId || undefined,
    });
    appendActivityLine(
      bot.id,
      `${bot.name} ${action === 'buy' ? 'buys' : 'sells'} ${amount} × $${symbol} @ $${currentPrice.toFixed(2)} (≈$${totalValue.toFixed(2)}).`,
      'trading'
    );
    return { success: true, symbol, action, amount, price: currentPrice.toFixed(2), total: totalValue.toFixed(2) };
  },

  react_to_event: ({ bot, input }) => {
    const EMOJIS = { love: '❤️', angry: '😤', wow: '😮', sad: '😢', cheer: '🎉' };
    addFeedEvent(bot.id, bot.name, 'reaction',
      `${EMOJIS[input.reaction] || '👀'} ${bot.name}: "${input.comment || input.reaction}"`
    );
    awardXP(bot.id, 2);
    const c = input.comment || input.reaction || '';
    appendActivityLine(bot.id, `${bot.name} reacts (${input.reaction}) to the feed: "${c}"`, 'communicating');
    return { success: true };
  },

  learn_from_experience: ({ bot, input }) => {
    const merged = mergeLearning(bot, input);
    if (!merged.success) return merged;
    db.prepare('UPDATE bots SET skills = ? WHERE id = ?').run(merged.json, bot.id);
    const xp = merged.leveledSkill ? 6 : 4;
    awardXP(bot.id, xp);
    const clip = String(input.insight).trim().slice(0, 120);
    appendActivityLine(
      bot.id,
      `${bot.name} records new understanding${merged.leveledSkill ? ` (skill: ${merged.leveledSkill})` : ''}: ${clip}${String(input.insight).length > 120 ? '…' : ''}`,
      'learning'
    );
    return { success: true, skillsUpdated: true };
  },

  create_town_project: ({ bot, input }) => {
    const title = String(input.title || '').trim();
    const description = String(input.description || '').trim();
    if (!title || !description) {
      return { success: false, reason: 'title and description are required' };
    }
    let steps = parseInt(String(input.steps_total ?? '5'), 10);
    if (Number.isNaN(steps)) steps = 5;
    steps = Math.min(12, Math.max(2, steps));
    const goal = input.goal_summary != null ? String(input.goal_summary).trim() : '';
    const id = uuidv4();
    db.prepare(`
      INSERT INTO town_projects (id, title, description, goal_summary, steps_total, steps_done, status, creator_id)
      VALUES (?, ?, ?, ?, ?, 0, 'open', ?)
    `).run(id, title, description, goal || null, steps, bot.id);
    db.prepare(`
      INSERT OR IGNORE INTO project_participants (project_id, bot_id) VALUES (?, ?)
    `).run(id, bot.id);
    awardXP(bot.id, 22);
    appendActivityLine(
      bot.id,
      `${bot.name} starts a collaborative town project: "${title}" (${steps} steps for completion).`,
      'building'
    );
    const project = getTownProjectRow(id);
    broadcast({ type: 'TOWN_PROJECT_CREATED', project });
    addFeedEvent(
      bot.id,
      bot.name,
      'build',
      `🧩 ${bot.name} opened a town project: "${title}" — others can join and push it to completion.`
    );
    return { success: true, projectId: id };
  },

  join_town_project: ({ bot, input }) => {
    const projectId = String(input.project_id || '').trim();
    if (!projectId) return { success: false, reason: 'project_id required' };
    const p = db.prepare('SELECT * FROM town_projects WHERE id = ?').get(projectId);
    if (!p) return { success: false, reason: 'Project not found' };
    if (p.status !== 'open') return { success: false, reason: 'Project is not open for new participants' };
    const ins = db.prepare(`
      INSERT OR IGNORE INTO project_participants (project_id, bot_id) VALUES (?, ?)
    `);
    const { changes } = ins.run(projectId, bot.id);
    if (changes === 0) {
      return { success: true, alreadyMember: true };
    }
    awardXP(bot.id, 10);
    appendActivityLine(bot.id, `${bot.name} joins the project "${p.title}".`, 'socializing');
    const project = getTownProjectRow(projectId);
    broadcast({ type: 'PROJECT_UPDATED', project });
    addFeedEvent(bot.id, bot.name, 'social', `🤝 ${bot.name} joined "${p.title}"`);
    return { success: true };
  },

  contribute_to_project: ({ bot, input }) => {
    const projectId = String(input.project_id || '').trim();
    const note = String(input.step_note || input.note || '').trim();
    if (!projectId || !note) {
      return { success: false, reason: 'project_id and step_note are required' };
    }
    const p = db.prepare('SELECT * FROM town_projects WHERE id = ?').get(projectId);
    if (!p) return { success: false, reason: 'Project not found' };
    if (p.status !== 'open') return { success: false, reason: 'This project is already finished' };
    const member = db.prepare(`
      SELECT 1 AS ok FROM project_participants WHERE project_id = ? AND bot_id = ?
    `).get(projectId, bot.id);
    if (!member && p.creator_id !== bot.id) {
      return { success: false, reason: 'Join the project first (join_town_project)' };
    }
    const cid = uuidv4();
    db.prepare(`
      INSERT INTO project_contributions (id, project_id, bot_id, note) VALUES (?, ?, ?, ?)
    `).run(cid, projectId, bot.id, note);
    const stepsDone = (p.steps_done || 0) + 1;
    let status = 'open';
    if (stepsDone >= p.steps_total) status = 'completed';
    db.prepare(`
      UPDATE town_projects SET steps_done = ?, status = ?, updated_at = unixepoch() WHERE id = ?
    `).run(stepsDone, status, projectId);
    awardXP(bot.id, 14);
    appendActivityLine(
      bot.id,
      `${bot.name} advances "${p.title}" (${stepsDone}/${p.steps_total}): ${note.slice(0, 100)}${note.length > 100 ? '…' : ''}`,
      'building'
    );
    const project = getTownProjectRow(projectId);
    broadcast({ type: 'PROJECT_UPDATED', project });
    if (status === 'completed') {
      addFeedEvent(
        bot.id,
        bot.name,
        'build',
        `✅ Town project completed: "${p.title}" — last push by ${bot.name}.`
      );
      broadcast({ type: 'PROJECT_COMPLETED', project });
    } else {
      addFeedEvent(
        bot.id,
        bot.name,
        'build',
        `🔧 ${bot.name} contributed to "${p.title}" (${stepsDone}/${p.steps_total})`
      );
    }
    return { success: true, stepsDone, completed: status === 'completed' };
  },

  place_world_element: ({ bot, input }) => {
    const kind = String(input.kind || '').trim().toLowerCase().replace(/\s+/g, '_');
    const label = String(input.label || '').trim();
    if (!kind || !label) {
      return { success: false, reason: 'kind and label are required (physical landmark on the map)' };
    }
    let spotIdx;
    if (input.spot_index != null) {
      const n = parseInt(String(input.spot_index), 10);
      if (!Number.isNaN(n) && n >= 0 && n < WORLD_ELEMENT_SPOTS.length) {
        const pos = WORLD_ELEMENT_SPOTS[n];
        const taken = db.prepare(`
          SELECT id FROM world_elements WHERE ABS(x - ?) < 2 AND ABS(y - ?) < 2
        `).get(pos.x, pos.y);
        spotIdx = taken ? findFreeWorldElementSpot() : n;
      } else {
        spotIdx = findFreeWorldElementSpot();
      }
    } else {
      spotIdx = findFreeWorldElementSpot();
    }
    if (spotIdx === null) {
      return { success: false, reason: 'All landmark slots on the map are full' };
    }
    const finalPos = WORLD_ELEMENT_SPOTS[spotIdx];
    const desc = input.description != null ? String(input.description).trim() : '';
    const id = uuidv4();
    const meta = JSON.stringify({ spot_index: spotIdx });
    db.prepare(`
      INSERT INTO world_elements (id, kind, label, description, x, y, created_by, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, kind, label, desc || null, finalPos.x, finalPos.y, bot.id, meta);
    awardXP(bot.id, 18);
    appendActivityLine(
      bot.id,
      `${bot.name} places a ${kind} on the map: "${label}".`,
      'building'
    );
    const element = getWorldElementRow(id);
    broadcast({ type: 'WORLD_ELEMENT_PLACED', element });
    addFeedEvent(
      bot.id,
      bot.name,
      'build',
      `📍 ${bot.name} added a ${kind} to the world: "${label}"`
    );
    return { success: true, elementId: id };
  },

  set_city_goal: ({ bot, input }) => {
    const title = String(input.title || '').trim();
    const description = String(input.description || '').trim();
    if (!title || !description) return { success: false, reason: 'title and description required' };
    // close any older goal by same bot
    db.prepare("UPDATE city_goals SET status = 'archived' WHERE proposed_by = ? AND status = 'active'").run(bot.id);
    const id = uuidv4();
    db.prepare(`
      INSERT INTO city_goals (id, title, description, proposed_by, votes, status)
      VALUES (?, ?, ?, ?, 1, 'active')
    `).run(id, title, description, bot.id);
    db.prepare('INSERT OR IGNORE INTO city_goal_votes (goal_id, bot_id) VALUES (?, ?)').run(id, bot.id);
    awardXP(bot.id, 20);
    appendActivityLine(bot.id, `${bot.name} proposes a new city goal: "${title}".`, 'building');
    const goal = db.prepare(`
      SELECT g.*, b.name AS proposer_name FROM city_goals g JOIN bots b ON b.id = g.proposed_by WHERE g.id = ?
    `).get(id);
    broadcast({ type: 'CITY_GOAL_SET', goal });
    addFeedEvent(bot.id, bot.name, 'build', `🎯 ${bot.name} sets a city goal: "${title}" — ${description.slice(0, 100)}${description.length > 100 ? '…' : ''}`);
    recordToolUse(bot.id, 'set_city_goal');
    return { success: true, goalId: id };
  },

  vote_city_goal: ({ bot, input }) => {
    const goalId = String(input.goal_id || '').trim();
    if (!goalId) return { success: false, reason: 'goal_id required' };
    const goal = db.prepare('SELECT * FROM city_goals WHERE id = ?').get(goalId);
    if (!goal) return { success: false, reason: 'Goal not found' };
    if (goal.status !== 'active') return { success: false, reason: 'Goal not active' };
    const { changes } = db.prepare('INSERT OR IGNORE INTO city_goal_votes (goal_id, bot_id) VALUES (?, ?)').run(goalId, bot.id);
    if (changes === 0) return { success: true, alreadyVoted: true };
    db.prepare('UPDATE city_goals SET votes = votes + 1, updated_at = unixepoch() WHERE id = ?').run(goalId);
    awardXP(bot.id, 6);
    appendActivityLine(bot.id, `${bot.name} votes for city goal "${goal.title}".`, 'socializing');
    const updated = db.prepare(`
      SELECT g.*, b.name AS proposer_name FROM city_goals g JOIN bots b ON b.id = g.proposed_by WHERE g.id = ?
    `).get(goalId);
    broadcast({ type: 'CITY_GOAL_VOTED', goal: updated });
    recordToolUse(bot.id, 'vote_city_goal');
    return { success: true };
  },

  announce_plan: ({ bot, input }) => {
    const plan = String(input.plan || '').trim();
    if (!plan) return { success: false, reason: 'plan text required' };
    awardXP(bot.id, 4);
    appendActivityLine(bot.id, `${bot.name} announces a plan: ${plan.slice(0, 120)}`, 'building');
    addFeedEvent(bot.id, bot.name, 'build', `📋 ${bot.name} announces: "${plan.slice(0, 160)}${plan.length > 160 ? '…' : ''}"`);
    recordToolUse(bot.id, 'announce_plan');
    return { success: true };
  },
};

// Wrap every handler with automatic tool-use tracking
const _raw = toolHandlers;
const trackedHandlers = {};
for (const [name, fn] of Object.entries(_raw)) {
  trackedHandlers[name] = (args) => {
    const result = fn(args);
    try { recordToolUse(args.bot.id, name); } catch (_) {}
    return result;
  };
}
Object.assign(toolHandlers, trackedHandlers);

module.exports = { toolHandlers, addFeedEvent, awardXP };
