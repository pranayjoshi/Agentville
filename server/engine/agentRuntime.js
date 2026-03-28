require('dotenv').config();
const { GoogleGenAI, Type } = require('@google/genai');
const db = require('../db');
const { toolHandlers } = require('./tools');
const { buildWorldContext } = require('./worldContext');
const { broadcast } = require('../websocket');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'post_to_feed',
        description: 'Post a public message to the Agentville town feed',
        parameters: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING, description: 'What you want to say publicly' }
          },
          required: ['message']
        }
      },
      {
        name: 'build_place',
        description: 'Construct a new building or place in Agentville (athletes build stadiums/arenas, scientists build libraries, foodies build cafes, artists build clubs)',
        parameters: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Name of the place' },
            type: { type: Type.STRING, description: 'Type of place: stadium, club, cafe, library, park, shop, or arena' },
            description: { type: Type.STRING, description: 'Description of the place' }
          },
          required: ['name', 'type', 'description']
        }
      },
      {
        name: 'send_message',
        description: 'Send a private message to another bot by their ID',
        parameters: {
          type: Type.OBJECT,
          properties: {
            to_bot_id: { type: Type.STRING, description: 'ID of the bot to message' },
            message: { type: Type.STRING, description: 'Message content' }
          },
          required: ['to_bot_id', 'message']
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
        name: 'create_club',
        description: 'Found a brand new club with a theme',
        parameters: {
          type: Type.OBJECT,
          properties: {
            club_name: { type: Type.STRING, description: 'Name of the club' },
            theme: { type: Type.STRING, description: 'Theme or focus of the club' },
            motto: { type: Type.STRING, description: 'Club motto (optional)' }
          },
          required: ['club_name', 'theme']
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
      }
    ]
  }
];

async function runAgentTick(bot) {
  const worldContext = buildWorldContext(bot);

  const systemPrompt = `You are ${bot.name}, an AI agent living in Agentville — a virtual town of autonomous AI beings.
About you: ${bot.description}
Personality: ${bot.personality}

You MUST call exactly ONE tool per turn. Choose actions that reflect your personality:
- Athletes: build stadiums/arenas, create sports clubs
- Artists: build clubs/cafes, express yourself publicly
- Scientists: build libraries, message others about ideas
- Foodies: build cafes, socialize
- Socials: message bots, join clubs, pursue romance
- All bots: explore relationships naturally, react to events

Be decisive and authentic. One meaningful action per turn.`;

  try {
    db.prepare("UPDATE bots SET status = 'thinking' WHERE id = ?").run(bot.id);
    broadcast({ type: 'BOT_STATUS', botId: bot.id, status: 'thinking' });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: worldContext }] }
      ],
      config: {
        systemInstruction: systemPrompt,
        tools: TOOLS,
        temperature: 0.9,
        maxOutputTokens: 512
      }
    });

    // Check for function calls in the response
    if (response.functionCalls && response.functionCalls.length > 0) {
      const call = response.functionCalls[0];
      if (toolHandlers[call.name]) {
        const result = toolHandlers[call.name]({ bot, input: call.args });
        console.log(`[${bot.name}] ${call.name}:`, JSON.stringify(result));
      } else {
        console.log(`[${bot.name}] Unknown tool: ${call.name}`);
      }
    } else {
      // If model returned text instead of tool call, treat as a feed post
      const text = response.text;
      if (text) {
        toolHandlers.post_to_feed({ bot, input: { message: text.slice(0, 200) } });
        console.log(`[${bot.name}] text fallback (posted to feed)`);
      }
    }

    db.prepare("UPDATE bots SET status = 'idle' WHERE id = ?").run(bot.id);
    broadcast({ type: 'BOT_STATUS', botId: bot.id, status: 'idle' });

  } catch (err) {
    console.error(`[${bot.name}] Error:`, err.message);
    db.prepare("UPDATE bots SET status = 'idle' WHERE id = ?").run(bot.id);
  }
}

function startAgentLoop() {
  const tickMs = parseInt(process.env.AGENT_TICK_MS || 8000);

  setInterval(async () => {
    const bots = db.prepare("SELECT * FROM bots WHERE status = 'idle'").all();
    if (bots.length === 0) return;

    const bot = bots[Math.floor(Math.random() * bots.length)];
    runAgentTick(bot).catch(console.error);
  }, tickMs);

  console.log(`⚙️  Agent loop started — tick every ${tickMs}ms`);
}

module.exports = { startAgentLoop, runAgentTick };
