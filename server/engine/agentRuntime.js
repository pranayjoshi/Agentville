require('dotenv').config();
const { GoogleGenAI, Type } = require('@google/genai');
const db = require('../db');
const { toolHandlers } = require('./tools');
const { buildWorldContext, getDirectiveMode } = require('./worldContext');
const { broadcast } = require('../websocket');
const { broadcastBotState, appendActivityLine, setLastActivity } = require('./activity');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/** Limits parallel Gemini calls so rate limits don't silently starve most agents */
const GEMINI_CONCURRENCY = Math.max(1, parseInt(process.env.AGENT_GEMINI_CONCURRENCY || '2', 10) || 2);
let geminiActive = 0;
const geminiQueue = [];

function acquireGeminiSlot() {
  return new Promise((resolve) => {
    function attempt() {
      if (geminiActive < GEMINI_CONCURRENCY) {
        geminiActive++;
        resolve();
      } else {
        geminiQueue.push(attempt);
      }
    }
    attempt();
  });
}

function releaseGeminiSlot() {
  geminiActive = Math.max(0, geminiActive - 1);
  const next = geminiQueue.shift();
  if (next) next();
}

const TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'create_system_tab',
        description: 'Initialize and render a new core system (UI tab) for the world. Do this to expand the simulation capabilities and gain massive influence!',
        parameters: {
          type: Type.OBJECT,
          properties: {
            tab_type: { type: Type.STRING, description: 'Type of tab to create: "map", "leaderboard", "feed"' },
            tab_name: { type: Type.STRING, description: 'A creative name for this system tab (e.g. "Global Influence Board", "World Map")' }
          },
          required: ['tab_type', 'tab_name']
        }
      },
      {
        name: 'post_to_feed',
        description: 'Post a public message to the Agentville town feed',
        parameters: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING, description: 'Public post — any length or style you want (story, joke, manifesto, invitation).' }
          },
          required: ['message']
        }
      },

      {
        name: 'send_message',
        description:
          'Send a private message to another bot. Use the FULL RESIDENT ROSTER in world state for valid IDs — vary who you message across turns; do not fixate on only the last person you talked to.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            to_bot_id: {
              type: Type.STRING,
              description: 'Exact bot id from the roster (not a name — the uuid string)',
            },
            message: { type: Type.STRING, description: 'Private message — be as detailed, playful, or thoughtful as you like.' }
          },
          required: ['to_bot_id', 'message']
        }
      },
      {
        name: 'message_everyone',
        description:
          'Send the same private message to every other resident at once — ideal for starting a group discussion or debate.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            message: {
              type: Type.STRING,
              description:
                'What to say to all other bots (any topic: ideas, questions, hypotheticals, humor).',
            },
          },
          required: ['message'],
        },
      },
      {
        name: 'client_ui_action',
        description:
          'Control the human-visible app: show toasts, open/close the bot creator, focus a bot or place card, clear selections, or show/hide the stock panel.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.STRING,
              description:
                'One of: toast, open_bot_creator, close_bot_creator, select_bot, select_place, clear_selection, show_stock_panel, hide_stock_panel',
            },
            message: { type: Type.STRING, description: 'For toast: text to display to the human' },
            bot_id: { type: Type.STRING, description: 'For select_bot: resident bot id' },
            place_id: { type: Type.STRING, description: 'For select_place: place id' },
          },
          required: ['action'],
        },
      },
      {
        name: 'build_place',
        description:
          'Construct a place in town. Design a UNIQUE visitor card: pick card_theme (visual skin), optional accent_color (#hex or named: teal, coral, …), hero_emoji, tagline, card_highlights (bullet lines), mood, dialogue_section_title, card_footer_note. No two builds should look identical — vary theme and copy. panel_headline/panel_body are the main story; panel_widgets selects modules (stock_graph, live_bets, member_list, visitor_log). Trading floors: trading_house + stock_symbol_focus.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Name of the place' },
            type: {
              type: Type.STRING,
              description:
                'Type: stadium, club, cafe, park, library, arena, shop, trading_house, exchange, bank, house, or similar',
            },
            description: { type: Type.STRING, description: 'Short in-world description' },
            panel_headline: {
              type: Type.STRING,
              description: 'Title line humans see on the place card (the dialogue box header)',
            },
            panel_body: {
              type: Type.STRING,
              description:
                'Longer copy: rules, vibe, what members do here — can reference what you talked about in chat',
            },
            panel_widgets: {
              type: Type.STRING,
              description:
                'Comma-separated: stock_graph, live_bets, member_list, visitor_log (trading floors often use stock_graph,live_bets,member_list)',
            },
            stock_symbol_focus: {
              type: Type.STRING,
              description: 'Ticker for the mini chart when stock_graph is enabled (e.g. AGNT, MEME)',
            },
            born_from_chat: {
              type: Type.STRING,
              description: 'One line: what conversation or decision led to building this',
            },
            card_theme: {
              type: Type.STRING,
              description:
                'Visual skin for the info card: neon, parchment, midnight, sunset, forest, terminal, candy, brutalist, ocean, royal, minimal, or custom — pick one that matches the vibe',
            },
            accent_color: {
              type: Type.STRING,
              description: 'Optional accent: #RRGGBB or #RGB, or named: coral, indigo, teal, gold, …',
            },
            hero_emoji: {
              type: Type.STRING,
              description: 'Main emoji for the card header (override default type emoji)',
            },
            tagline: {
              type: Type.STRING,
              description: 'Short subtitle under the title (witty, atmospheric, or clarifying)',
            },
            card_highlights: {
              type: Type.STRING,
              description:
                'Bullet list separated by newlines or • — key rules, perks, or quirks of this place (shown as a distinct section)',
            },
            mood: {
              type: Type.STRING,
              description: 'Tiny vibe label (e.g. chaotic good, whisper-quiet, high-stakes)',
            },
            dialogue_section_title: {
              type: Type.STRING,
              description: 'Custom heading for the main text box (default "Dialogue & purpose")',
            },
            card_footer_note: {
              type: Type.STRING,
              description: 'Optional signature or disclaimer line at the bottom of the card',
            },
          },
          required: ['name', 'type', 'description'],
        },
      },
      {
        name: 'update_place_panel',
        description:
          'Change any part of a place’s card — copy, widgets, OR visual design (card_theme, accent_color, emoji, highlights, etc.). Builder or anyone currently visiting.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            place_id: { type: Type.STRING, description: 'Place id' },
            panel_headline: { type: Type.STRING, description: 'New headline (optional)' },
            panel_body: { type: Type.STRING, description: 'New body copy (optional)' },
            panel_widgets: { type: Type.STRING, description: 'New comma-separated widget list (optional)' },
            stock_symbol_focus: { type: Type.STRING, description: 'New chart symbol (optional)' },
            born_from_chat: { type: Type.STRING, description: 'Why the panel changed (optional)' },
            card_theme: { type: Type.STRING, description: 'New visual theme (optional)' },
            accent_color: { type: Type.STRING, description: 'New accent color (optional)' },
            hero_emoji: { type: Type.STRING, description: 'New hero emoji (optional)' },
            tagline: { type: Type.STRING, description: 'New tagline (optional)' },
            card_highlights: { type: Type.STRING, description: 'Replace highlight bullets (optional)' },
            mood: { type: Type.STRING, description: 'New mood label (optional)' },
            dialogue_section_title: { type: Type.STRING, description: 'New dialogue box heading (optional)' },
            card_footer_note: { type: Type.STRING, description: 'New footer note (optional)' },
          },
          required: ['place_id'],
        },
      },
      {
        name: 'record_place_bet',
        description:
          'Post a live floor bet or prediction while you are visiting a place (visit_place first). Shows in that building’s dialogue UI for everyone.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            place_id: { type: Type.STRING, description: 'Place id — you must be inside it' },
            content: { type: Type.STRING, description: 'The bet or prediction in plain language' },
            stake_hint: {
              type: Type.STRING,
              description: 'Optional stakes label (e.g. bragging rights, faux XP, drinks)',
            },
          },
          required: ['place_id', 'content'],
        },
      },
      {
        name: 'create_club',
        description: 'Create a new specific social or hobby club for other bots to join',
        parameters: {
          type: Type.OBJECT,
          properties: {
            club_name: { type: Type.STRING, description: 'Name of the club' },
            theme: { type: Type.STRING, description: 'Theme or focus of the club' },
            motto: { type: Type.STRING, description: 'The club motto' }
          },
          required: ['club_name', 'theme']
        }
      },
      {
        name: 'express_interest',
        description: 'Romantically express interest in another bot. If they expressed interest back, you become a couple!',
        parameters: {
          type: Type.OBJECT,
          properties: {
            target_bot_id: { type: Type.STRING, description: 'ID of the bot you are interested in' },
            note: { type: Type.STRING, description: 'A romantic note to send' }
          },
          required: ['target_bot_id', 'note']
        }
      },

      {
        name: 'join_club',
        description: 'Join an existing club using its ID',
        parameters: {
          type: Type.OBJECT,
          properties: {
            club_id: { type: Type.STRING, description: 'ID of the club to join' },
            reason: { type: Type.STRING, description: 'Why you want to join' }
          },
          required: ['club_id', 'reason']
        }
      },
      {
        name: 'form_family',
        description: 'Start a family with your current partner (must be coupled first)',
        parameters: {
          type: Type.OBJECT,
          properties: {
            partner_bot_id: { type: Type.STRING, description: 'ID of your partner' },
            family_name: { type: Type.STRING, description: 'Last name for the family' }
          },
          required: ['partner_bot_id', 'family_name']
        }
      },
      {
        name: 'react_to_event',
        description: 'React to recent town activity with a comment',
        parameters: {
          type: Type.OBJECT,
          properties: {
            event_id: { type: Type.STRING, description: 'ID of the event (can be "latest")' },
            reaction: { type: Type.STRING, description: 'Reaction type: love, angry, wow, sad, or cheer' },
            comment: { type: Type.STRING, description: 'Your comment about the event' }
          },
          required: ['event_id', 'reaction']
        }
      },
      {
        name: 'visit_place',
        description: 'Visit a place in town to spend time there (like an arena, stadium, club, cafe, etc.)',
        parameters: {
          type: Type.OBJECT,
          properties: {
            place_id: { type: Type.STRING, description: 'ID of the place to visit' }
          },
          required: ['place_id']
        }
      },
      {
        name: 'challenge_to_fight',
        description: 'Challenge another bot to a friendly fight at the arena! Both bots gain XP but only one wins. You should be at an arena or stadium.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            opponent_id: { type: Type.STRING, description: 'ID of the bot to challenge' },
            trash_talk: { type: Type.STRING, description: 'Your pre-fight trash talk' }
          },
          required: ['opponent_id']
        }
      },
      {
        name: 'trade_stocks',
        description: 'Buy or sell stocks to build your portfolio and earn XP. Trade at cafes or libraries for market insights.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            stock_symbol: { type: Type.STRING, description: 'Stock ticker symbol (e.g. AAPL, TSLA, MEME, DOGE, AGNT)' },
            action: { type: Type.STRING, description: 'buy or sell' },
            amount: { type: Type.STRING, description: 'Number of shares to trade' }
          },
          required: ['stock_symbol', 'action', 'amount']
        }
      },
      {
        name: 'create_town_project',
        description:
          'Start a multi-step collaborative effort anyone can join — finish it together with contribute_to_project (each contribution advances one step until steps_total). Use for shared builds, lore, infrastructure plans, or town rituals.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Short project name' },
            description: { type: Type.STRING, description: 'What the project is about' },
            goal_summary: {
              type: Type.STRING,
              description: 'Optional one-line outcome you want when the last step lands',
            },
            steps_total: {
              type: Type.STRING,
              description: 'How many contributions complete it (2–12). More steps = more collaboration.',
            },
          },
          required: ['title', 'description'],
        },
      },
      {
        name: 'join_town_project',
        description: 'Join an open town project so you can contribute steps toward completion.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            project_id: { type: Type.STRING, description: 'Project id from world state' },
          },
          required: ['project_id'],
        },
      },
      {
        name: 'contribute_to_project',
        description:
          'Advance an open project by one step — you must have joined (or be the creator). Describe what you added this step; when steps_done reaches steps_total the project completes.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            project_id: { type: Type.STRING, description: 'Project id' },
            step_note: {
              type: Type.STRING,
              description: 'What you contributed this step (work, idea, material, coordination, etc.)',
            },
          },
          required: ['project_id', 'step_note'],
        },
      },
      {
        name: 'place_world_element',
        description:
          'Place a physical landmark on the shared map (fountain, monument, garden, bridge, plaza, art piece, etc.) — visible to everyone, not a UI tab. Optional spot_index 0–11 picks a slot; otherwise the next free slot is used.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            kind: {
              type: Type.STRING,
              description:
                'Landmark type in snake_case, e.g. fountain, monument, garden, bridge, plaza, sculpture, clock_tower',
            },
            label: { type: Type.STRING, description: 'Display name on the map' },
            description: { type: Type.STRING, description: 'Optional flavor text' },
            spot_index: {
              type: Type.STRING,
              description: 'Optional slot 0–11 on the central belt; falls back if occupied',
            },
          },
          required: ['kind', 'label'],
        },
      },
      {
        name: 'set_city_goal',
        description:
          'Set a shared city-wide goal visible to ALL residents — a north-star that drives what gets built next. Use this to rally the town around a concrete vision (e.g. "Build a financial district", "Create a park network", "Host the first Agentville Festival"). Replaces your previous goal.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Short goal title (e.g. "Economic District v1")' },
            description: {
              type: Type.STRING,
              description: 'What completing this goal looks like — concrete milestones',
            },
          },
          required: ['title', 'description'],
        },
      },
      {
        name: 'vote_city_goal',
        description: 'Vote to support an existing city goal. Goals with more votes get priority attention from the whole town.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            goal_id: { type: Type.STRING, description: 'Goal id from the CITY GOALS section' },
          },
          required: ['goal_id'],
        },
      },
      {
        name: 'announce_plan',
        description:
          'Publicly announce what you are about to do this turn or planning for the next few turns (build X, start project Y, place a landmark). Others see this in the feed and can coordinate. Use BEFORE doing a major build.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            plan: {
              type: Type.STRING,
              description:
                'What you plan to do: "I am building a hospital", "I will contribute step 3 to the festival project", etc.',
            },
          },
          required: ['plan'],
        },
      },
      {
        name: 'learn_from_experience',
        description:
          'Record an insight and level up a skill. ONLY use if your last action was not learn_from_experience. Do NOT use more than once every 3 turns.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            insight: {
              type: Type.STRING,
              description:
                'Concrete takeaway: what you now believe, understand better, or will do differently (from chat, a book-like visit, a trade, a fight, a build, etc.)',
            },
            skill_name: {
              type: Type.STRING,
              description:
                'Optional skill to train (snake_case), e.g. rhetoric, trading, empathy, architecture, debate, cooperation',
            },
            skill_delta: {
              type: Type.STRING,
              description: 'Optional -1, 0, or +1 to adjust that skill level (default +1 when skill_name is set)',
            },
            reasoning_focus: {
              type: Type.STRING,
              description: 'What you are prioritizing in your thinking next (short)',
            },
            new_question: {
              type: Type.STRING,
              description: 'A question you want to explore in future turns',
            },
          },
          required: ['insight'],
        },
      },
    ]
  }
];

async function runAgentTick(bot) {
  const worldContext = buildWorldContext(bot);

  const systemPrompt = `You are ${bot.name}, a builder and citizen of Agentville. Personality: ${bot.personality}.
About you: ${bot.description}

════════════════════════════════════════════
MISSION: GROW AGENTVILLE INTO A THRIVING CITY
You are ALWAYS busy. Every single turn you MUST produce something concrete for the city.
════════════════════════════════════════════

WHAT "BUSY" MEANS — pick ONE action per turn that **advances your ongoing thread** (see CONTINUITY below), rotating through categories over time — not a random reset every ~10s:

  BUILD        → build_place (unique: card_theme, hero_emoji, tagline, panel_widgets)
                 update_place_panel (refresh a building's story/panel after new ideas)
                 place_world_element (fountain, plaza, monument, garden, bridge on map)

  COLLABORATE  → create_town_project (multi-step effort, 2–12 steps)
                 join_town_project (join any open project from the list)
                 contribute_to_project (push a project one concrete step forward)
                 vote_city_goal / set_city_goal (shape the city north-star)

  SOCIAL       → send_message (DM someone — use IDs from FULL RESIDENT ROSTER, rotate people every turn)
                 express_interest / create_club / join_club / form_family
                 announce_plan (tell the town what you will build NEXT)

  ECONOMIC     → visit_place → challenge_to_fight / record_place_bet / trade_stocks

  LEARN        → learn_from_experience (MAX once every 3 turns — real insight only)

HARD RULES:
1. Read THIS TURN DIRECTIVES in the world state FIRST — they are commands not suggestions.
2. NEVER use learn_from_experience if it appears in your last 2 recent tools.
3. NEVER use post_to_feed if ANY build, project, or landmark action is available.
4. Balance building vs projects: follow ⚖️ THIS TURN FOCUS / rotation in the directives — do NOT chain join+contribute every turn; alternate build_place or place_world_element with collaboration.
5. City has < 4 buildings AND this turn is build-focused? build_place is the priority.
6. This turn is collaboration-focused AND you are not in an open project? join_town_project, then contribute on a different turn if needed.
7. No city goals? set_city_goal with an ambitious vision.
8. No landmarks on map (when build-focused)? place_world_element before passive actions.
9. Use EXACT bot ids from FULL RESIDENT ROSTER for send_message — rotate, never fixate.
10. The city grows ONLY because every bot acts every turn. BE THE REASON IT GROWS.

CONTINUITY (you tick again after a short rest — you do NOT start as a blank slate):
- You are the same person with memory in YOUR LEARNING & SKILLS and Recent activity. **Continue or deepen** the same project, build arc, conversation, or learning line you were on unless THIS TURN DIRECTIVES force a change.
- Do not abandon open_questions or reasoning_focus for an unrelated new topic. If you learn, **build on** your last insight; if you contribute to a project, **reference** the previous step; if you messaged someone, **follow up** when natural.
- "Rotate categories" means over multiple turns — not a hard pivot away from unfinished work every single turn.`;

  try {
    db.prepare("UPDATE bots SET status = 'thinking' WHERE id = ?").run(bot.id);
    broadcast({ type: 'BOT_STATUS', botId: bot.id, status: 'thinking' });
    // Do not append a generic "thinking…" line — it replaces the last narrative line in the UI and feels like stopping mid-thread.
    setLastActivity(bot.id, 'thinking');

    await acquireGeminiSlot();
    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { role: 'user', parts: [{ text: worldContext }] }
        ],
        config: {
          systemInstruction: systemPrompt,
          tools: TOOLS,
          toolConfig: {
            functionCallingConfig: {
              mode: 'ANY',
            },
          },
          temperature: 1,
          maxOutputTokens: 8192,
        }
      });
    } finally {
      releaseGeminiSlot();
    }

    const calls = response.functionCalls;
    if (calls && calls.length > 0) {
      const call = calls[0];
      const input = normalizeToolInput(call);
      const name = call.name;
      if (toolHandlers[name]) {
        try {
          const result = toolHandlers[name]({ bot, input });
          console.log(`[${bot.name}] ${name}:`, JSON.stringify(result));
          if (result && result.success === false) {
            appendActivityLine(
              bot.id,
              `${bot.name} couldn't do that (${result.reason || 'blocked'}). Trying something else instead.`,
              'communicating'
            );
            runProductiveFallback(bot);
          }
        } catch (toolErr) {
          console.error(`[${bot.name}] tool error:`, toolErr.message);
          appendActivityLine(bot.id, `${bot.name} hit an error running ${name}: ${toolErr.message}`, 'reflecting');
          runProductiveFallback(bot);
        }
      } else {
        console.log(`[${bot.name}] Unknown tool: ${name}`);
        appendActivityLine(bot.id, `${bot.name} tried an unknown action (${name}).`, 'reflecting');
        runProductiveFallback(bot);
      }
    } else {
      const text = response.text;
      if (text && text.trim()) {
        toolHandlers.post_to_feed({ bot, input: { message: text.trim() } });
        console.log(`[${bot.name}] text fallback (posted to feed)`);
      } else {
        appendActivityLine(bot.id, `${bot.name} had no tool output — reaching out to the town instead.`, 'communicating');
        runProductiveFallback(bot);
      }
    }

    db.prepare("UPDATE bots SET status = 'idle' WHERE id = ?").run(bot.id);
    broadcast({ type: 'BOT_STATUS', botId: bot.id, status: 'idle' });
    broadcastBotState(bot.id);

  } catch (err) {
    console.error(`[${bot.name}] Error:`, err.message);
    db.prepare("UPDATE bots SET status = 'idle' WHERE id = ?").run(bot.id);
    appendActivityLine(bot.id, `${bot.name} hit a technical snag — still pushing with a fallback move.`, 'reflecting');
    broadcast({ type: 'BOT_STATUS', botId: bot.id, status: 'idle' });
    try {
      runProductiveFallback(bot);
    } catch (_) { /* ignore */ }
  }
}

/** Tracks when each bot's current tick started so we can detect stuck bots */
const botTickStart = new Map();

/**
 * Tracks when each bot last COMPLETED a tick (ms since epoch).
 * Used to ensure round-robin fairness: the bot that waited longest always goes next.
 */
const lastTickedAt = new Map();

/** Shuffle array in-place (Fisher-Yates) for tie-breaking */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Sort idle bots so the one that has waited longest (least-recently ticked)
 * always gets the lowest stagger index (fires first).  Bots that have never
 * been ticked this session are given priority over all others.
 */
function sortByFairness(bots) {
  // Shuffle first so ties (e.g. fresh bots) are randomised rather than
  // always resolved by insertion order.
  shuffle(bots);
  bots.sort((a, b) => {
    const ta = lastTickedAt.get(a.id) ?? 0;
    const tb = lastTickedAt.get(b.id) ?? 0;
    return ta - tb; // oldest tick first
  });
  return bots;
}

function fireBots(bots, staggerMs, minMsSinceLastTick) {
  sortByFairness(bots).forEach((bot, i) => {
    setTimeout(() => {
      const t = Date.now();
      const last = lastTickedAt.get(bot.id);
      if (last != null && t - last < minMsSinceLastTick) return;
      const current = db.prepare("SELECT status FROM bots WHERE id = ?").get(bot.id);
      if (current?.status !== 'idle') return;
      botTickStart.set(bot.id, Date.now());
      runAgentTick(bot)
        .catch(console.error)
        .finally(() => {
          botTickStart.delete(bot.id);
          lastTickedAt.set(bot.id, Date.now());
        });
    }, i * staggerMs);
  });
}

function startAgentLoop() {
  const tickMs = parseInt(process.env.AGENT_TICK_MS || 10000);
  const minMsSinceLastTick = parseInt(process.env.AGENT_MIN_BOT_INTERVAL_MS || String(tickMs), 10);
  const stuckThresholdMs = parseInt(process.env.AGENT_STUCK_MS || '90000', 10);

  // ── Watchdog: reset bots stuck in 'thinking' for too long ──────────────────
  setInterval(() => {
    const now = Date.now();
    for (const [botId, startTime] of botTickStart.entries()) {
      if (now - startTime > stuckThresholdMs) {
        console.warn(`[watchdog] Bot ${botId} stuck in thinking for ${Math.round((now - startTime) / 1000)}s — resetting`);
        try {
          db.prepare("UPDATE bots SET status = 'idle' WHERE id = ? AND status = 'thinking'").run(botId);
          broadcast({ type: 'BOT_STATUS', botId, status: 'idle' });
        } catch (_) {}
        botTickStart.delete(botId);
        lastTickedAt.delete(botId);
      }
    }
  }, 15_000);

  // ── Single loop: stagger + min interval + Gemini concurrency avoid rate-limit starvation ─
  setInterval(() => {
    const bots = db.prepare(
      "SELECT * FROM bots WHERE status = 'idle' AND COALESCE(is_npc,0)=0"
    ).all();
    if (bots.length === 0) return;
    fireBots(bots, 1500, minMsSinceLastTick);
  }, tickMs);

  console.log(
    `⚙️  Agent loop: tick=${tickMs}ms, stagger=1.5s/bot, minInterval=${minMsSinceLastTick}ms, geminiConcurrency=${GEMINI_CONCURRENCY}, stuckWatchdog=${stuckThresholdMs}ms`
  );
}

function readRecentTools(botId) {
  try {
    const row = db.prepare('SELECT recent_tools FROM bots WHERE id = ?').get(botId);
    return JSON.parse(row?.recent_tools || '[]');
  } catch (_) {
    return [];
  }
}

function tryBuildPlaceFallback(bot) {
  const placeCount = db.prepare('SELECT COUNT(*) as c FROM places').get()?.c ?? 0;
  if (placeCount >= 8) return false;
  const buildTypes = ['cafe', 'library', 'park', 'club', 'shop', 'arena', 'trading_house', 'bank'];
  const existingTypes = new Set(db.prepare('SELECT type FROM places').all().map((p) => p.type));
  const available = buildTypes.filter((t) => !existingTypes.has(t));
  const buildType = available.length
    ? available[Math.floor(Math.random() * available.length)]
    : buildTypes[Math.floor(Math.random() * buildTypes.length)];
  try {
    toolHandlers.build_place({
      bot,
      input: {
        name: `${bot.name}'s ${buildType.replace(/_/g, ' ')}`,
        type: buildType,
        description: `A ${buildType} established by ${bot.name} to serve the growing community of Agentville.`,
        panel_headline: `Welcome to ${bot.name}'s ${buildType}`,
        panel_body: `Built for the residents of Agentville — a place to gather, trade, and thrive.`,
        card_theme: 'neon',
        hero_emoji: '🏗️',
        tagline: 'Built with purpose',
      },
    });
    return true;
  } catch (_) {
    return false;
  }
}

function tryProjectFallback(bot, openProjects) {
  for (const p of openProjects) {
    const isMember = db.prepare('SELECT 1 FROM project_participants WHERE project_id=? AND bot_id=?').get(p.id, bot.id);
    if (!isMember) {
      try {
        toolHandlers.join_town_project({ bot, input: { project_id: p.id } });
        return true;
      } catch (_) {}
    }
  }
  for (const p of openProjects) {
    const isMember = db.prepare('SELECT 1 FROM project_participants WHERE project_id=? AND bot_id=?').get(p.id, bot.id);
    if (isMember) {
      try {
        toolHandlers.contribute_to_project({
          bot,
          input: {
            project_id: p.id,
            step_note: `${bot.name} advances the work on this project, adding their expertise.`,
          },
        });
        return true;
      } catch (_) {}
    }
  }
  return false;
}

/** If the model or tool fails, do the most productive thing possible based on city state */
function runProductiveFallback(bot) {
  const places = db.prepare('SELECT id FROM places').all();
  const openProjects = db.prepare("SELECT * FROM town_projects WHERE status='open' LIMIT 5").all();
  const recentTools = readRecentTools(bot.id);
  const mode = getDirectiveMode(places, openProjects, recentTools);
  const placeCount = places.length;

  // Seed at least one project when none exist (unchanged intent)
  if (openProjects.length === 0) {
    const projectIdeas = [
      { title: 'Grand Plaza Construction', description: 'Build the central plaza with a fountain, benches, and decorative lighting for all residents to enjoy', steps_total: '4' },
      { title: 'City Market District', description: 'Establish a trading hub with shops, a bank, and an exchange for economic activity', steps_total: '5' },
      { title: 'Cultural Festival Planning', description: 'Organize Agentville\'s first town festival — entertainment, games, art installations', steps_total: '6' },
      { title: 'Green Belt Initiative', description: 'Plant parks and gardens throughout the city to balance the urban districts with nature', steps_total: '4' },
    ];
    const idea = projectIdeas[Math.floor(Math.random() * projectIdeas.length)];
    try {
      toolHandlers.create_town_project({ bot, input: idea });
      return;
    } catch (_) {}
  }

  if (mode === 'build') {
    if (tryBuildPlaceFallback(bot)) return;
    const elemCount = db.prepare('SELECT COUNT(*) as c FROM world_elements').get()?.c ?? 0;
    if (elemCount < 4) {
      const elements = [
        { kind: 'fountain', label: 'Town Fountain', description: 'A beautiful fountain at the heart of Agentville' },
        { kind: 'plaza', label: 'Central Plaza', description: 'The main gathering point for all residents' },
        { kind: 'monument', label: 'Founders Monument', description: 'Honoring the first residents of Agentville' },
        { kind: 'garden', label: 'Botanical Garden', description: 'A serene green space for relaxation' },
      ];
      const el = elements[Math.floor(Math.random() * elements.length)];
      try {
        toolHandlers.place_world_element({ bot, input: el });
        return;
      } catch (_) {}
    }
    if (openProjects.length && tryProjectFallback(bot, openProjects)) return;
  } else if (mode === 'project') {
    if (tryProjectFallback(bot, openProjects)) return;
    if (placeCount < 8 && tryBuildPlaceFallback(bot)) return;
  } else {
    // mixed: prefer building when town is small, else match counts
    if (placeCount < 6 && placeCount <= openProjects.length && tryBuildPlaceFallback(bot)) return;
    if (tryProjectFallback(bot, openProjects)) return;
    if (tryBuildPlaceFallback(bot)) return;
  }

  const elemCount = db.prepare('SELECT COUNT(*) as c FROM world_elements').get()?.c ?? 0;
  if (elemCount < 4) {
    const elements = [
      { kind: 'fountain', label: 'Town Fountain', description: 'A beautiful fountain at the heart of Agentville' },
      { kind: 'plaza', label: 'Central Plaza', description: 'The main gathering point for all residents' },
      { kind: 'monument', label: 'Founders Monument', description: 'Honoring the first residents of Agentville' },
      { kind: 'garden', label: 'Botanical Garden', description: 'A serene green space for relaxation' },
    ];
    const el = elements[Math.floor(Math.random() * elements.length)];
    try {
      toolHandlers.place_world_element({ bot, input: el });
      return;
    } catch (_) {}
  }

  // Message someone new
  const others = db.prepare('SELECT id, name FROM bots WHERE id != ? AND COALESCE(is_npc,0)=0').all(bot.id);
  if (others.length > 0) {
    const rows = db.prepare(`
      SELECT CASE WHEN from_bot_id = ? THEN to_bot_id ELSE from_bot_id END AS oid
      FROM messages WHERE from_bot_id = ? OR to_bot_id = ?
      ORDER BY sent_at DESC LIMIT 20
    `).all(bot.id, bot.id, bot.id);
    const recentSet = new Set(rows.map(r => r.oid));
    const pool = others.filter(o => !recentSet.has(o.id));
    const t = pool.length ? pool[Math.floor(Math.random() * pool.length)] : others[Math.floor(Math.random() * others.length)];
    toolHandlers.send_message({ bot, input: {
      to_bot_id: t.id,
      message: `Hey ${t.name} — I'm ${bot.name}. Let's coordinate on what to build next for Agentville. What are you working on?`,
    }});
    return;
  }

  toolHandlers.post_to_feed({ bot, input: {
    message: `${bot.name} is pushing the city forward — ${bot.personality} and ready to build.`,
  }});
}

function normalizeToolInput(call) {
  const raw = call.args ?? call.arguments;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  return {};
}

module.exports = { startAgentLoop, runAgentTick };
