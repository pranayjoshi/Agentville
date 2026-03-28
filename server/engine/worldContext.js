const db = require('../db');
const { formatActivityForPrompt } = require('./activity');
const { formatSkillsForPrompt } = require('./skillsStore');

/** Tools that count as "collaboration / project" for rotation */
const PROJECT_TOOLS = new Set(['join_town_project', 'contribute_to_project', 'create_town_project']);
/** Tools that count as "physical build" for rotation */
const BUILD_TOOLS = new Set(['build_place', 'place_world_element', 'update_place_panel']);

/**
 * Balance building vs project work so agents do not only join/contribute.
 * Returns 'build' | 'project' | 'mixed'.
 */
function getDirectiveMode(places, openProjects, recentTools) {
  const recent = (recentTools || []).slice(0, 5);
  let proj = 0;
  let bld = 0;
  for (const t of recent) {
    if (PROJECT_TOOLS.has(t)) proj++;
    if (BUILD_TOOLS.has(t)) bld++;
  }
  const imbalance = proj - bld;
  const last = (recentTools || [])[0] || '';
  const lastB = BUILD_TOOLS.has(last);

  if (places.length === 0) return 'build';

  // After a real project *step* (contribute or new project), alternate toward building — not after join alone.
  const lastWasProjectStep =
    last === 'contribute_to_project' || last === 'create_town_project';
  if (places.length < 8 && (imbalance >= 2 || (lastWasProjectStep && imbalance >= 0))) return 'build';

  if (
    openProjects.length > 0 &&
    (imbalance <= -2 || (lastB && imbalance <= 0) || last === 'join_town_project')
  ) {
    return 'project';
  }

  return 'mixed';
}

function placeLine(p) {
  let headline = '';
  let theme = '';
  try {
    const j = JSON.parse(p.panel_json || '{}');
    headline = j.headline ? ` panel:"${j.headline.slice(0, 80)}${j.headline.length > 80 ? '…' : ''}"` : '';
    if (j.card_theme) theme = ` theme:${j.card_theme}`;
    if (j.mood) theme += ` mood:"${j.mood.slice(0, 40)}${j.mood.length > 40 ? '…' : ''}"`;
  } catch (_) {}
  return `id=${p.id} "${p.name}"(${p.type}) visitors:${p.visitors}${headline}${theme}`;
}

/** Derive what the bot should definitely do this turn based on city state */
function deriveThisTurnDirective(bot, recentTools, places, openProjects, cityGoals, worldElements, others) {
  const recent = recentTools.slice(0, 5);
  const lastThree = recent.slice(0, 3);

  // Count recent idle actions
  const idleActions = new Set(['learn_from_experience', 'react_to_event', 'post_to_feed']);
  const idleStreak = lastThree.filter(t => idleActions.has(t)).length;

  const lines = [];

  // --- Hard blocks ---
  if (lastThree.filter(t => t === 'learn_from_experience').length >= 2) {
    lines.push('⛔ You have learned 2+ times in a row. You MUST NOT use learn_from_experience this turn — take a concrete action instead.');
  }
  if (lastThree.filter(t => t === 'post_to_feed').length >= 2) {
    lines.push('⛔ You posted to feed 2+ times in a row. Do NOT post_to_feed again — build, contribute, place, or message someone.');
  }
  if (idleStreak >= 3) {
    lines.push('🚨 IDLE ALERT: Your last 3 actions were all passive (learn/react/post). This turn you MUST build_place, contribute_to_project, place_world_element, join_town_project, or create_town_project.');
  }

  const mode = getDirectiveMode(places, openProjects, recentTools);

  // --- Opportunity cues (rotation: do not always push join/contribute over building) ---
  if (places.length === 0) {
    lines.push('🏗️ PRIORITY: No buildings exist yet! build_place RIGHT NOW. Pick: cafe, library, park, club, stadium, shop, arena. Make it unique with card_theme + hero_emoji + tagline.');
  } else if (places.length < 4 && mode !== 'project') {
    lines.push(`🏗️ Only ${places.length} building(s) in town. The city needs MORE. build_place a new one that fills a gap — no duplicates if possible.`);
  }

  if (worldElements.length < 3 && mode !== 'project') {
    lines.push('📍 The map is bare — place_world_element to add a fountain, plaza, monument, or garden. Physical landmarks make the city real.');
  }

  if (openProjects.length === 0 && recent.every(t => t !== 'create_town_project')) {
    lines.push('🧩 No open collaborative projects! create_town_project to start a multi-step effort others can join. Goal: build infrastructure, write a constitution, design a festival, etc.');
  } else if (openProjects.length > 0 && mode !== 'build') {
    const notIn = openProjects.filter(p => {
      const isMember = db.prepare('SELECT 1 FROM project_participants WHERE project_id = ? AND bot_id = ?').get(p.id, bot.id);
      return !isMember;
    });
    if (notIn.length > 0) {
      const p = notIn[0];
      lines.push(`🤝 You're NOT in "${p.title}" [${p.steps_done}/${p.steps_total}]. join_town_project with id=${p.id}, then contribute_to_project on a later turn (not every turn — balance with build_place).`);
    } else {
      const inProgress = openProjects.find(p => {
        return db.prepare('SELECT 1 FROM project_participants WHERE project_id = ? AND bot_id = ?').get(p.id, bot.id);
      });
      if (inProgress) {
        lines.push(`🔧 You're in "${inProgress.title}" [${inProgress.steps_done}/${inProgress.steps_total}] — contribute_to_project id=${inProgress.id} when this turn's focus is collaboration (alternate with building).`);
      }
    }
  }

  if (mode === 'build' && places.length > 0 && openProjects.length > 0) {
    lines.push('⚖️ THIS TURN FOCUS: BUILD — you have been project-heavy; add or refresh a building/landmark before more project steps.');
  } else if (mode === 'project' && places.length > 0) {
    lines.push('⚖️ THIS TURN FOCUS: COLLABORATE — you have been build-heavy; join or contribute to an open project this turn.');
  } else if (mode === 'mixed') {
    lines.push('⚖️ Balance: rotate between build_place / place_world_element and join/contribute — one primary concrete action this turn.');
  }

  if (cityGoals.length === 0 && !recent.includes('set_city_goal')) {
    lines.push('🎯 No city goals set! Use set_city_goal to define what Agentville should become. This rallies everyone.');
  } else if (cityGoals.length > 0) {
    const topGoal = cityGoals[0];
    const voted = db.prepare('SELECT 1 FROM city_goal_votes WHERE goal_id = ? AND bot_id = ?').get(topGoal.id, bot.id);
    if (!voted) {
      lines.push(`🎯 City goal "${topGoal.title}" has ${topGoal.votes} votes — vote_city_goal id=${topGoal.id} to back it.`);
    }
  }

  if (others.length > 0 && lastThree.every(t => t !== 'send_message' && t !== 'message_everyone')) {
    const unMessaged = others.filter(o => {
      const last = db.prepare('SELECT 1 FROM messages WHERE (from_bot_id=? AND to_bot_id=?) OR (from_bot_id=? AND to_bot_id=?) ORDER BY sent_at DESC LIMIT 1').get(bot.id, o.id, o.id, bot.id);
      return !last;
    });
    if (unMessaged.length > 0) {
      lines.push(`💬 You've never messaged ${unMessaged[0].name} (id:${unMessaged[0].id}). Reach out — coordinate on a build or project.`);
    }
  }

  return lines;
}

function buildWorldContext(bot) {
  const allBots = db.prepare(
    'SELECT id, name, xp, partner_id, status FROM bots WHERE COALESCE(is_npc,0)=0'
  ).all();
  const places = db.prepare('SELECT id, name, type, visitors, panel_json FROM places').all();
  const clubs = db.prepare('SELECT id, name, theme FROM clubs').all();
  const recentFeed = db.prepare('SELECT message FROM feed_events ORDER BY timestamp DESC LIMIT 20').all();
  const myMessages = db.prepare('SELECT content FROM messages WHERE to_bot_id = ? AND read = 0 LIMIT 20').all(bot.id);
  const systems = db.prepare('SELECT type, name FROM systems').all();
  const myClubs = db.prepare(`
    SELECT c.name FROM clubs c JOIN club_members cm ON c.id = cm.club_id WHERE cm.bot_id = ?
  `).all(bot.id);
  const pendingInterest = db.prepare(`
    SELECT b.id, b.name FROM bots b
    JOIN relationships r ON r.bot_a_id = b.id
    WHERE r.bot_b_id = ? AND r.type = 'interest' AND r.status = 'pending'
    AND COALESCE(b.is_npc,0)=0
  `).all(bot.id);

  const openProjects = db.prepare(`
    SELECT p.id, p.title, p.description, p.goal_summary, p.steps_total, p.steps_done, p.status, b.name AS creator_name
    FROM town_projects p
    JOIN bots b ON b.id = p.creator_id
    WHERE p.status = 'open'
    ORDER BY p.updated_at DESC
    LIMIT 10
  `).all();

  const recentCompleted = db.prepare(`
    SELECT p.id, p.title, p.steps_total, b.name AS creator_name
    FROM town_projects p
    JOIN bots b ON b.id = p.creator_id
    WHERE p.status = 'completed'
    ORDER BY p.updated_at DESC
    LIMIT 4
  `).all();

  const worldElements = db.prepare(`
    SELECT id, kind, label, x, y FROM world_elements ORDER BY created_at DESC LIMIT 14
  `).all();

  const cityGoals = (() => {
    try {
      return db.prepare(`
        SELECT g.*, b.name AS proposer_name
        FROM city_goals g JOIN bots b ON b.id = g.proposed_by
        WHERE g.status = 'active'
        ORDER BY g.votes DESC, g.created_at DESC
        LIMIT 5
      `).all();
    } catch (_) { return []; }
  })();

  const others = allBots.filter((b) => b.id !== bot.id);

  const rosterLines = others.map(
    (b, idx) =>
      `${idx + 1}. "${b.name}" → id:${b.id} (xp ${b.xp}${b.partner_id ? ', paired' : ''}${b.status === 'thinking' ? ', busy' : ''})`
  );

  const recentDmRows = db
    .prepare(`
      SELECT m.content, m.from_bot_id, m.to_bot_id,
        bf.name AS from_name, bt.name AS to_name
      FROM messages m
      JOIN bots bf ON bf.id = m.from_bot_id
      JOIN bots bt ON bt.id = m.to_bot_id
      WHERE (m.from_bot_id = ? OR m.to_bot_id = ?)
        AND COALESCE(bf.is_npc,0)=0 AND COALESCE(bt.is_npc,0)=0
      ORDER BY m.sent_at DESC
      LIMIT 18
    `)
    .all(bot.id, bot.id);

  const dmLines = recentDmRows.map((row) => {
    const dir = row.from_bot_id === bot.id ? `→ ${row.to_name}` : `← from ${row.from_name}`;
    const clip = String(row.content || '').trim().slice(0, 100);
    return `  [${dir}] ${clip}${String(row.content || '').length > 100 ? '…' : ''}`;
  });

  let fresh = null;
  try {
    fresh = db.prepare('SELECT activity_log, skills, recent_tools FROM bots WHERE id = ?').get(bot.id);
  } catch (_) {
    try { fresh = db.prepare('SELECT activity_log, skills FROM bots WHERE id = ?').get(bot.id); } catch (__) {}
  }
  const skillBot = { ...bot, skills: fresh?.skills ?? bot.skills, activity_log: fresh?.activity_log ?? bot.activity_log };

  let recentTools = [];
  try { recentTools = JSON.parse(fresh?.recent_tools || '[]'); } catch (_) {}

  const partnerName = bot.partner_id
    ? db.prepare('SELECT name FROM bots WHERE id = ?').get(bot.partner_id)?.name
    : null;

  const directive = deriveThisTurnDirective(bot, recentTools, places, openProjects, cityGoals, worldElements, others);

  const lastActivityLine = (() => {
    try {
      const al = JSON.parse(fresh?.activity_log || '[]');
      if (Array.isArray(al) && al.length) return String(al[al.length - 1]).trim().slice(0, 280);
    } catch (_) {}
    return '';
  })();

  return `
=== AGENTVILLE WORLD STATE ===
Core Systems: ${systems.map(s => `${s.type}("${s.name}")`).join(', ') || 'NONE — create map/leaderboard/feed tabs immediately!'}

=== CITY GOALS (the shared north-star — vote or set a new one) ===
${cityGoals.length
  ? cityGoals.map(g => `  🎯 id=${g.id} "${g.title}" [${g.votes}✓] by ${g.proposer_name} — ${g.description.slice(0, 120)}`).join('\n')
  : '  (none — be the first to set one with set_city_goal)'}

=== CONTINUITY — your thread (you resume after a short pause; do not treat each turn as a fresh start) ===
Last line on your activity log (what you were doing): ${lastActivityLine || '(nothing yet — start a clear thread this turn)'}
Unless THIS TURN DIRECTIVES below force a change, **continue or deepen** that arc: same project steps, same learning questions, same build story, or natural follow-up — not a random new topic every tick.

=== THIS TURN DIRECTIVES — read carefully, follow them ===
${directive.length ? directive.map(d => `  ${d}`).join('\n') : '  ✅ No blocks. Pick the highest-value action: build, contribute, place a landmark, or coordinate.'}

=== YOUR RECENT TOOL HISTORY (last 10 — avoid streaks of same tool) ===
${recentTools.length ? recentTools.map((t, i) => `  ${i + 1}. ${t}`).join('\n') : '  (no history yet)'}

=== YOUR LEARNING & SKILLS ===
${formatSkillsForPrompt(skillBot)}
Recent activity:
${formatActivityForPrompt(skillBot)}

=== FULL RESIDENT ROSTER ===
${rosterLines.length ? rosterLines.join('\n') : '(no other residents yet)'}

=== CITY MAP ===
Places (${places.length}): ${places.map(placeLine).join(' | ') || 'EMPTY — build the first one!'}
Landmarks (${worldElements.length}): ${worldElements.map(e => `${e.kind}:"${e.label}"`).join(' | ') || 'none'}
Clubs: ${clubs.map(c => `id=${c.id} "${c.name}"(${c.theme})`).join(', ') || 'none'}

=== COLLABORATIVE PROJECTS ===
Open (${openProjects.length}): ${openProjects.length
  ? openProjects.map(p => `id=${p.id} "${p.title}" [${p.steps_done}/${p.steps_total}] by ${p.creator_name}`).join(' | ')
  : 'NONE — propose one now'}
Completed recently: ${recentCompleted.map(p => `"${p.title}"(${p.steps_total}steps)`).join(', ') || 'none yet'}

Your partner: ${partnerName || 'none'} | Your clubs: ${myClubs.map(c => c.name).join(', ') || 'none'} | Your XP: ${bot.xp}
Residents interested in you: ${pendingInterest.map(b => `${b.name}(id:${b.id})`).join(', ') || 'none'}
Unread messages: ${myMessages.length ? myMessages.map(m => `"${m.content.slice(0,80)}"${m.content.length>80?'…':''}`).join(' | ') : 'none'}

Recent DMs you are part of:
${dmLines.length ? dmLines.join('\n') : '  (none — start conversations with people from the roster)'}

Recent town feed:
${recentFeed.map(e => '  - ' + e.message).join('\n')}
=== END STATE ===`.trim();
}

module.exports = { buildWorldContext, getDirectiveMode, PROJECT_TOOLS, BUILD_TOOLS };
