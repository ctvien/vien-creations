# Vien Creations — Cost, Profit & Market Calculator

A standalone app for working out cost price, profit and margin per product,
building B2B quotes, and checking prices against comparable products from
other shops. It shares no code with any other Vien Creations project.

## Run it

```bash
npm install
npm run server   # price reader API on http://localhost:3002
npm run dev      # app on http://localhost:5180
```

The app works without the server. You only need the server for "Get price
from page" and "Refresh prices from websites".

**Production / one port**: `npm run build && npm start` serves the built
app and the API together on `http://localhost:3002` (set `PORT` to change
it).

## What's in it

- **Dashboard**: monthly revenue, contribution, fixed costs, net profit,
  break-even volume, margin per product, market verdict per product, and a
  CSV export (semicolon-separated, opens in Dutch Excel).
- **Cost & profit** (per product): materials with waste %, packaging,
  laser time, handling time, and design/setup time per order. Machine cost
  per hour comes from purchase price, lifetime, power and maintenance. Fixed
  costs can be spread over each product's cost price. Shows the cost price,
  profit, margin, markup and break-even price. Also shows the price needed
  for a target margin (rounded to .95, one click to apply), a waterfall from
  what the customer pays to profit, a price simulator chart with the market
  band, and the same product compared across sales channels.
- **B2B quote**: quantity, list price, automatic volume-discount tiers,
  setup and design fees, and shipping. Gives order profit and margin, a
  volume price list (1–250 pcs), and Dutch quote text ready to paste.
- **Market check**: comparable products normalised to your set size,
  with B2B prices excl. VAT grossed up and optional shipping. Shows
  min/P25/median/P75/max, where your price ranks, a verdict and three
  suggested price points (never below your break-even). Search links
  (Google Shopping, bol.com, Etsy, Marktplaats) help you find more
  comparables. Paste a product URL and the server reads its price from
  schema.org JSON-LD, Open Graph product meta, or microdata. The server
  only fetches public http(s) addresses.
- **Settings**: VAT and the KOR switch, hourly rate, laser costs, fixed
  costs, channel fees, volume tiers, and backup export/import/reset.

Data is stored in the browser's localStorage.

## Data notes

- Product costs and prices are **example values**. Replace them with real
  numbers.
- About 35 market comparables come from Dutch and Belgian webshops (snapshot
  2026-12-09, `src/data/marketSeed.js`, each with its source URL). Prices
  change, so refresh them before relying on them.
- Channel fees are approximations. Check them against your own statements.

## Tests

`npm test` runs the calculation tests and the price-extractor / SSRF-guard
tests (built-in `node:test`, with no extra dependencies).
