// Standalone server for the Vien calculator.
// - POST /api/market/fetch-price : reads a product price from a web page
// - In production (after `npm run build`) it also serves the built app,
//   so `npm start` runs the whole calculator on one port.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchProductPrice, PriceFetchError } from './priceExtractor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../../dist');
const PORT = process.env.PORT || 3002;

const app = express();

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/market/fetch-price', express.json({ limit: '10kb' }), async (req, res, next) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!url) return res.status(400).json({ error: 'Send { "url": "https://…" }.' });
  try {
    res.json(await fetchProductPrice(url));
  } catch (err) {
    if (err instanceof PriceFetchError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}

// Express only treats this as an error handler with all 4 params.
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Vien calculator server on http://localhost:${PORT}`);
});
