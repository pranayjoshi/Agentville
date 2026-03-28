const express = require('express');
const router = express.Router();

/** Deterministic fake intraday series for sparklines (seeded by symbol + hour). */
function sparklinePoints(symbol, n = 32) {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) h = (h * 31 + symbol.charCodeAt(i)) >>> 0;
  const hour = Math.floor(Date.now() / 3600000);
  h = (h + hour * 9973) >>> 0;
  const base = 50 + (h % 120);
  const pts = [];
  let v = base;
  for (let i = 0; i < n; i++) {
    const noise = Math.sin(h + i * 1.7) * 4 + ((h >> (i % 8)) & 3) - 1;
    v = Math.max(8, v + noise * 0.85);
    pts.push(Math.round(v * 100) / 100);
  }
  return pts;
}

router.get('/sparkline', (req, res) => {
  const symbol = String(req.query.symbol || 'AGNT').toUpperCase().slice(0, 8) || 'AGNT';
  res.json({ symbol, points: sparklinePoints(symbol) });
});

module.exports = router;
