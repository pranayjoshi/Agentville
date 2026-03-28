/**
 * Real-time broadcast to browsers. Uses Server-Sent Events (SSE) on GET /api/stream
 * so dev (Vite :5173 → proxy /api → :3001) works reliably. WebSockets to another
 * port often fail or flake behind the dev proxy.
 */

const sseClients = new Set();

function setupSSE(app) {
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') res.flushHeaders();

    sseClients.add(res);
    try {
      res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    } catch (_) {
      sseClients.delete(res);
      return;
    }

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch (_) {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });
}

function broadcast(data) {
  const payload = JSON.stringify(data);
  const line = `data: ${payload}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(line);
    } catch (_) {
      sseClients.delete(res);
    }
  }
}

module.exports = { setupSSE, broadcast };
