import express from 'express';
import { fetchProductPrice, PriceFetchError } from '../priceExtractor.js';

const router = express.Router();

router.post('/fetch-price', express.json({ limit: '10kb' }), async (req, res, next) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!url) return res.status(400).json({ error: 'Send { "url": "https://…" }.' });
  try {
    res.json(await fetchProductPrice(url));
  } catch (err) {
    if (err instanceof PriceFetchError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

export default router;
