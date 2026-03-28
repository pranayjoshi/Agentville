/**
 * Persistent learning state stored in bots.skills (JSON).
 * { skills: { slug: 1-5 }, insights: [{at, text}], reasoning_focus, open_questions: [] }
 */

const MAX_INSIGHTS = 40;
const MAX_INSIGHTS_IN_PROMPT = 14;
const MAX_QUESTIONS = 8;
const MAX_SKILL = 5;
const MIN_SKILL = 1;

function parseSkillsJson(raw) {
  try {
    const o = JSON.parse(raw || '{}');
    if (typeof o !== 'object' || o === null) return defaultState();
    if (!o.skills || typeof o.skills !== 'object') o.skills = {};
    if (!Array.isArray(o.insights)) o.insights = [];
    if (!Array.isArray(o.open_questions)) o.open_questions = [];
    return o;
  } catch (_) {
    return defaultState();
  }
}

function defaultState() {
  return { skills: {}, insights: [], open_questions: [] };
}

function normalizeSkillName(name) {
  const s = String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);
  return s || null;
}

function mergeLearning(bot, input) {
  const insightText = String(input.insight || '').trim();
  if (!insightText) return { success: false, reason: 'insight is required' };

  const obj = parseSkillsJson(bot.skills);

  obj.insights.push({
    at: Math.floor(Date.now() / 1000),
    text: insightText.slice(0, 2000),
  });
  if (obj.insights.length > MAX_INSIGHTS) {
    obj.insights = obj.insights.slice(-MAX_INSIGHTS);
  }

  const key = input.skill_name ? normalizeSkillName(input.skill_name) : null;
  if (key) {
    const cur = typeof obj.skills[key] === 'number' ? obj.skills[key] : MIN_SKILL;
    let delta = 1;
    if (input.skill_delta !== undefined && input.skill_delta !== null && input.skill_delta !== '') {
      const n = parseInt(String(input.skill_delta), 10);
      if (Number.isFinite(n)) delta = Math.max(-1, Math.min(1, n));
    }
    obj.skills[key] = Math.max(MIN_SKILL, Math.min(MAX_SKILL, cur + delta));
  }

  if (input.reasoning_focus != null && String(input.reasoning_focus).trim()) {
    obj.reasoning_focus = String(input.reasoning_focus).trim().slice(0, 500);
  }

  if (input.new_question != null && String(input.new_question).trim()) {
    const q = String(input.new_question).trim().slice(0, 400);
    obj.open_questions.push(q);
    if (obj.open_questions.length > MAX_QUESTIONS) {
      obj.open_questions = obj.open_questions.slice(-MAX_QUESTIONS);
    }
  }

  return { success: true, json: JSON.stringify(obj), leveledSkill: key };
}

function formatSkillsForPrompt(bot) {
  const obj = parseSkillsJson(bot.skills);
  const sk = obj.skills || {};
  const keys = Object.keys(sk);
  const skillLine =
    keys.length > 0
      ? keys.map((k) => `${k}:L${sk[k]}`).join(', ')
      : '(none logged yet — use learn_from_experience when you discover or practice something)';

  const recent = (obj.insights || []).slice(-MAX_INSIGHTS_IN_PROMPT);
  const insightBlock =
    recent.length > 0
      ? recent.map((x, i) => `  ${i + 1}. ${x.text}`).join('\n')
      : '  (no insights logged yet)';

  const focus = obj.reasoning_focus
    ? `Active reasoning focus: ${obj.reasoning_focus}`
    : '';

  const qs = obj.open_questions || [];
  const qBlock =
    qs.length > 0
      ? `Questions you're pursuing:\n${qs.map((q) => `  • ${q}`).join('\n')}`
      : '';

  return [
    `Skill levels (1–5): ${skillLine}`,
    `Your recorded insights (newest last — use these to stay consistent and go deeper):`,
    insightBlock,
    focus,
    qBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = {
  parseSkillsJson,
  mergeLearning,
  formatSkillsForPrompt,
  normalizeSkillName,
};
