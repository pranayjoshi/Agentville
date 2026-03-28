require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { setupWebSocket } = require('./websocket');
const { startAgentLoop } = require('./engine/agentRuntime');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/bots', require('./routes/bots'));
app.use('/api/places', require('./routes/places'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/clubs', require('./routes/clubs'));

const server = http.createServer(app);
setupWebSocket(server);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🏘️  Agentville server running on :${PORT}`);
  startAgentLoop();
});

module.exports = { app, server };
