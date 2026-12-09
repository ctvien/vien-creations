# Vien Creations — Coaster Designer & Cost Calculator

Two tools in one Vite app:

- **Coaster designer** (`/`): a personalization canvas, described below.
- **Cost, profit & market calculator** (`/calculator.html`): see
  [Calculator](#calculator).

The coaster designer is a personalization canvas for a single laser-engraved product: a 90×90mm
coaster. React + Vite + Fabric.js frontend, with a small Express/SQLite
backend that saves finished designs and hands back a reference code.

## Run it

Two servers, in two terminals.

**Backend** (`/server`):
```bash
cd server
npm install
npm run dev
```
Listens on `http://localhost:3001`. Creates `server/data/designs.db`
(SQLite) and `server/storage/{reference_code}/` on demand — nothing to set
up by hand.

**Frontend** (project root):
```bash
npm install
npm run dev
```
Open the printed `localhost` URL (usually `http://localhost:5173`). Vite
proxies `/api` and `/storage` requests to the backend in dev, so no CORS
config is needed locally.

## What's here

### Frontend
- **Coaster canvas** at 90×90mm (rendered at 8px/mm), wood-tone mockup
  background, dashed engraving-safe zone inset 5mm from the edge.
- **Text**: add editable text, 6 engraving-friendly fonts (5 sans/serif +
  1 script, all medium/bold weight), font size control.
- **Images**: upload JPG/PNG, auto-converted to grayscale, with a warning
  when the image drops below ~150 DPI at its current on-canvas size.
- **Manipulation**: drag, resize, rotate, delete, layer order
  (forward/backward). Elements that extend past the safe zone trigger a
  non-blocking visual warning (the safe-zone outline turns red + a banner
  appears) rather than being clamped.
- **Canvas controls**: undo/redo, clear/start over, zoom in/out.
- **Save design** (`src/utils/exportCanvas.js`, `src/utils/api.js`): on
  confirm, generates a high-res (~300 DPI) preview PNG and a
  production-oriented SVG (design elements only, no mockup/guides — see
  code comments for the vector-export limitation around raster images),
  then uploads both to the backend. Shows a loading state while saving, a
  large on-screen reference code on success, and a retry-friendly error
  banner on failure — the design is never lost if the save fails.

### Backend (`/server`)
- Express + `better-sqlite3`, files stored on local disk under
  `server/storage/{reference_code}/`. Own `package.json` so it can be
  deployed independently of the frontend later.
- `POST /api/designs` — multipart upload (`preview`, `production` files +
  `product_type` field). Generates a 6-character reference code (checked
  against the DB for collisions, regenerating if needed), saves the files,
  inserts a `designs` row, returns `{ reference_code }`.
- `GET /api/designs/:code` — returns the stored record (paths + metadata).
  Not used by the frontend yet — this is for the Phase 4 review workflow.
- `designs` table: `reference_code` (PK), `product_type`, `preview_path`,
  `production_path`, `status` (defaults `pending_review`), `created_at`.
- **Storage is local disk**, fine for a single always-on dev/host box. If
  this ever moves to a host with an ephemeral filesystem (serverless,
  most container platforms' default deploys), saved files will disappear
  on restart/redeploy — see the comment in `server/src/config.js`. Not a
  concern yet, just flagged before it bites someone.

### Verifying a save independently
```bash
# from server/
node -e "console.log(require('better-sqlite3')('./data/designs.db').prepare('SELECT * FROM designs').all())"
curl http://localhost:3001/api/designs/<CODE>
```

## Calculator

Open `http://localhost:5173/calculator.html` (or use the link in the
designer header). All data is saved in the browser's localStorage. Export a
JSON backup from Settings to move it to another computer.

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
  band, and the same product compared across sales channels (webshop, Etsy,
  bol.com, market, direct).
- **B2B quote**: quantity, list price, automatic volume-discount tiers,
  setup and design fees, and shipping. Gives order profit and margin, a
  volume price list (1–250 pcs) with the price needed for your target margin,
  and Dutch quote text ready to paste.
- **Market check**: comparable products from other shops, normalised to
  your set size (e.g. a set of 6 counts as 4/6 of its price when you sell
  sets of 4). B2B prices excl. VAT are grossed up, and shipping can
  optionally be included. Shows min/P25/median/P75/max, where your price
  ranks, a verdict (below market / in line / premium / loss-making / costs
  too high) and three suggested price points (competitive, market, premium).
  Each price point is never below your break-even and shows its profit.
  Search links (Google Shopping, bol.com, Etsy, Marktplaats) help you find
  more comparables. Tick off outliers instead of deleting them.
  - **Reading prices from URLs**: `POST /api/market/fetch-price` (backend)
    fetches a product page and reads its schema.org JSON-LD, Open Graph
    product meta, or microdata price. "Get price from page" and "Refresh
    prices from websites" need the backend running. Some shops block
    automated visits; enter those prices by hand. The endpoint only fetches
    public http(s) addresses (private/loopback IPs are refused, redirects
    are re-checked).
- **Settings**: VAT rate and the KOR (kleineondernemersregeling) switch,
  hourly rate, laser attendance %, machine costs, fixed costs, channel fees,
  volume tiers, backup import/export, and reset.

**Seed data**: product costs and prices are *example values*. Replace them
with real numbers. The ~35 market comparables were collected from Dutch and
Belgian webshops on 2026-12-09 (`src/calculator/data/marketSeed.js`, each
with a source URL). Prices change, so refresh them before relying on them.
Channel fees are approximations. Check them against your own statements.

**Tests**: `npm test` (calculation maths) and `cd server && npm test`
(price extraction + SSRF guard). Both use the built-in `node:test`, with no
extra dependencies.

## Notes

- Fonts load from Google Fonts (`index.html`); without network access they
  fall back to the generic sans-serif/serif/cursive stack, which is fine for
  local dev without internet.
- The coaster designer is still one product, with no e-commerce, cart,
  checkout or admin UI. Those are later phases.
