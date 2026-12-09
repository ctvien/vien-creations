import { useState } from 'react';
import { charmPrice, consumerSale, priceForMargin } from '../lib/calc';
import { money, pct, todayIso, uid } from '../lib/format';
import { assessPricing, pricePoints, searchLinks } from '../lib/market';
import { marketForProduct } from '../lib/marketForProduct';
import { fetchPrice } from '../lib/priceApi';
import { MarketStrip } from './Charts';
import { NumField, Stat, StatusPill, TextField, Toggle } from './Fields';

const EMPTY_FORM = { url: '', seller: '', title: '', price: 0, qty: 1, shipping: 0, vatIncluded: true, notes: '' };

export default function MarketCheck({ product, settings, channels, overhead, comparables, setList, updateProduct }) {
  const [includeShipping, setIncludeShipping] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fetchState, setFetchState] = useState({ status: 'idle', message: '' });
  const [refreshState, setRefreshState] = useState({ status: 'idle', message: '' });
  const [query, setQuery] = useState(product.marketQuery || product.name);
  const [queryFor, setQueryFor] = useState(product.id);

  // Reset the search box when switching product (derived-state pattern).
  if (queryFor !== product.id) {
    setQueryFor(product.id);
    setQuery(product.marketQuery || product.name);
  }

  const channel = channels.find((c) => c.id === product.channelId) || channels[0];
  const list = comparables[product.id] || [];
  const { list: withNorm, included, st } = marketForProduct(product, comparables, settings, { includeShipping });

  const yourPrice = product.priceGross + (includeShipping ? product.shippingCharged : 0);
  const shipAdj = includeShipping ? product.shippingCharged : 0;
  const breakEven = priceForMargin(product, settings, channel, 0, { overhead }) + shipAdj;
  const target = priceForMargin(product, settings, channel, product.targetMarginPct ?? 40, { overhead }) + shipAdj;
  const verdict = assessPricing({ yourPrice, breakEven, targetPrice: target, st });
  const points = pricePoints(st, breakEven).map((pt) => {
    const itemPrice = charmPrice(pt.value - shipAdj);
    const sale = consumerSale(product, settings, channel, { overhead, priceGross: itemPrice });
    return { ...pt, itemPrice, sale };
  });

  const setComp = (id, patch) => setList(product.id, list.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const doFetch = async () => {
    setFetchState({ status: 'loading', message: 'Reading the page…' });
    try {
      const r = await fetchPrice(form.url);
      setForm((f) => ({
        ...f,
        title: f.title || r.title || '',
        seller: f.seller || r.seller || '',
        price: r.price ?? f.price,
      }));
      setFetchState({
        status: r.price != null ? 'ok' : 'warn',
        message: r.price != null ? `Found ${money(r.price)} (${r.source}). Check it matches the variant you mean.` : 'Page read, but no price found. Enter it by hand.',
      });
    } catch (e) {
      setFetchState({ status: 'error', message: e.message });
    }
  };

  const addComparable = () => {
    if (!(form.price > 0)) return;
    setList(product.id, [
      ...list,
      { ...form, id: uid('c'), excluded: false, checkedAt: todayIso(), seller: form.seller || hostOf(form.url) || 'Unknown', title: form.title || product.name },
    ]);
    setForm(EMPTY_FORM);
    setFetchState({ status: 'idle', message: '' });
  };

  const refreshAll = async () => {
    const targets = list.filter((c) => c.url);
    if (!targets.length) return;
    setRefreshState({ status: 'loading', message: `Checking ${targets.length} pages…` });
    let updated = 0;
    let failed = 0;
    const next = [...list];
    for (const c of targets) {
      try {
        const r = await fetchPrice(c.url);
        if (r.price != null) {
          const i = next.findIndex((x) => x.id === c.id);
          next[i] = { ...next[i], price: r.price, checkedAt: todayIso(), previousPrice: c.price !== r.price ? c.price : c.previousPrice };
          updated += 1;
        } else failed += 1;
      } catch (e) {
        failed += 1;
        if (e.offline) {
          setRefreshState({ status: 'error', message: e.message });
          return;
        }
      }
    }
    setList(product.id, next);
    setRefreshState({
      status: failed ? 'warn' : 'ok',
      message: `Updated ${updated} price${updated === 1 ? '' : 's'}${failed ? `; ${failed} page${failed === 1 ? '' : 's'} had no readable price (check by hand)` : ''}.`,
    });
  };

  return (
    <div className="market">
      <section className="card">
        <div className="card-head">
          <h2>Market check · {product.name}</h2>
          <Toggle label="Compare including shipping" checked={includeShipping} onChange={setIncludeShipping} />
        </div>
        <div className="verdict">
          <StatusPill level={verdict.level}>{verdict.title}</StatusPill>
          <p>{verdict.detail}</p>
        </div>
        <div className="stats">
          <Stat label={`Your price${includeShipping ? ' + shipping' : ''}`} value={money(yourPrice)} sub={Number.isFinite(verdict.rank) ? `cheaper than ${Math.round(100 - verdict.rank)}% of the market` : undefined} />
          <Stat label="Market median" value={st ? money(st.median) : '–'} sub={st ? `${st.count} comparables` : 'no data'} />
          <Stat label="Market range" value={st ? `${money(st.min)} – ${money(st.max)}` : '–'} sub={st ? `middle 50%: ${money(st.p25)} – ${money(st.p75)}` : undefined} />
          <Stat label="Your break-even" value={money(breakEven)} sub={`target ${product.targetMarginPct}%: ${money(target)}`} />
        </div>
        {included.length > 0 ? (
          <MarketStrip items={included} st={st} yourPrice={yourPrice} breakEven={breakEven} />
        ) : (
          <p className="empty">No comparables yet: add some below.</p>
        )}
        {product.unitsPerSet > 1 && (
          <p className="note">Competitor prices are scaled to your set of {product.unitsPerSet} (e.g. a set of 6 is counted at 4/6 of its price).</p>
        )}
      </section>

      {st && (
        <section className="card">
          <h2>Suggested price points</h2>
          <p className="note">Based on the market, never below your break-even, rounded to a .95 price. Profit through {channel.name}.</p>
          <div className="points">
            {points.map((pt) => (
              <div key={pt.id} className={`point ${Math.abs(pt.itemPrice - product.priceGross) < 0.005 ? 'point-active' : ''}`}>
                <div className="point-label">{pt.label}</div>
                <div className="point-value">{money(pt.itemPrice)}</div>
                <div className="muted small">{pt.hint}</div>
                <div className="point-profit">
                  Profit {money(pt.sale.profit)} · margin {pct(pt.sale.marginPct, 0)}
                </div>
                <div className="muted small">
                  At {product.expectedMonthlyUnits} pcs/month: {money(pt.sale.profit * product.expectedMonthlyUnits)}
                </div>
                <button className="btn btn-small" onClick={() => updateProduct({ ...product, priceGross: pt.itemPrice })} disabled={Math.abs(pt.itemPrice - product.priceGross) < 0.005}>
                  Use this price
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Comparable products ({list.length})</h2>
          <button className="btn" onClick={refreshAll} disabled={refreshState.status === 'loading' || !list.some((c) => c.url)}>
            {refreshState.status === 'loading' ? 'Refreshing…' : 'Refresh prices from websites'}
          </button>
        </div>
        {refreshState.message && <p className={`msg msg-${refreshState.status}`}>{refreshState.message}</p>}
        <div className="table-scroll">
          <table className="ctable comps">
            <thead>
              <tr>
                <th>Use</th>
                <th>Seller / product</th>
                <th className="num">Price</th>
                <th>Incl. VAT</th>
                <th className="num">Pcs</th>
                <th className="num">Shipping</th>
                <th className="num">Per your set</th>
                <th>Checked</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {[...withNorm]
                .sort((a, b) => a.norm - b.norm)
                .map((c) => (
                  <tr key={c.id} className={c.excluded ? 'row-excluded' : undefined}>
                    <td>
                      <input type="checkbox" checked={!c.excluded} aria-label="Include in market stats" onChange={(e) => setComp(c.id, { excluded: !e.target.checked })} />
                    </td>
                    <td className="comp-name">
                      <strong>{c.seller}</strong>
                      <br />
                      {c.url ? (
                        <a href={c.url} target="_blank" rel="noreferrer noopener">
                          {c.title}
                        </a>
                      ) : (
                        c.title
                      )}
                      {c.notes && <div className="muted small">{c.notes}</div>}
                    </td>
                    <td className="num">
                      <NumField compact label="Price" prefix="€" value={c.price} min={0} onChange={(v) => setComp(c.id, { price: v })} />
                      {c.previousPrice != null && c.previousPrice !== c.price && <div className="muted small">was {money(c.previousPrice)}</div>}
                    </td>
                    <td>
                      <input type="checkbox" checked={c.vatIncluded !== false} aria-label="Price includes VAT" onChange={(e) => setComp(c.id, { vatIncluded: e.target.checked })} />
                    </td>
                    <td className="num">
                      <NumField compact label="Pieces" value={c.qty} min={1} onChange={(v) => setComp(c.id, { qty: v })} />
                    </td>
                    <td className="num">
                      <NumField compact label="Shipping" prefix="€" value={c.shipping} min={0} onChange={(v) => setComp(c.id, { shipping: v })} />
                    </td>
                    <td className="num">
                      <strong>{money(c.norm)}</strong>
                      {st && !c.excluded && <div className="muted small">{c.norm < yourPrice ? `${pct(((yourPrice - c.norm) / c.norm) * 100, 0)} below you` : `${pct(((c.norm - yourPrice) / yourPrice) * 100, 0)} above you`}</div>}
                    </td>
                    <td className="small">{c.checkedAt}</td>
                    <td>
                      <button className="icon-btn" aria-label={`Remove ${c.seller}`} onClick={() => setList(product.id, list.filter((x) => x.id !== c.id))}>
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Add a comparable</h2>
          <div className="url-row">
            <TextField label="Product page URL" value={form.url} onChange={(v) => setForm({ ...form, url: v })} placeholder="https://…" />
            <button className="btn" onClick={doFetch} disabled={!/^https?:\/\//i.test(form.url) || fetchState.status === 'loading'}>
              {fetchState.status === 'loading' ? 'Reading…' : 'Get price from page'}
            </button>
          </div>
          {fetchState.message && <p className={`msg msg-${fetchState.status}`}>{fetchState.message}</p>}
          <div className="grid-2">
            <TextField label="Seller" value={form.seller} onChange={(v) => setForm({ ...form, seller: v })} />
            <TextField label="Product title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
            <NumField label="Price" prefix="€" value={form.price} min={0} onChange={(v) => setForm({ ...form, price: v })} />
            <NumField label="Pieces in this listing" value={form.qty} min={1} onChange={(v) => setForm({ ...form, qty: v })} />
            <NumField label="Their shipping cost" prefix="€" value={form.shipping} min={0} onChange={(v) => setForm({ ...form, shipping: v })} />
            <TextField label="Notes" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} placeholder="e.g. includes gift box" />
          </div>
          <Toggle label="Price includes VAT" checked={form.vatIncluded} onChange={(v) => setForm({ ...form, vatIncluded: v })} hint="Untick for B2B shops that list prices excl. btw" />
          <button className="btn btn-primary" onClick={addComparable} disabled={!(form.price > 0)}>
            Add to comparison
          </button>
        </section>

        <section className="card">
          <h2>Find more comparables online</h2>
          <TextField label="Search for" value={query} onChange={setQuery} />
          <div className="search-links">
            {searchLinks(query).map((l) => (
              <a key={l.label} className="btn" href={l.url} target="_blank" rel="noreferrer noopener">
                {l.label} ↗
              </a>
            ))}
          </div>
          <button className="btn btn-small mt" onClick={() => updateProduct({ ...product, marketQuery: query })} disabled={query === product.marketQuery}>
            Save as this product's search
          </button>
          <p className="note">
            Open a search, pick listings that are really comparable (same material, similar size, personalised), then paste the URL on the left. Aim for 6–10 comparables
            and tick off outliers instead of deleting them.
          </p>
        </section>
      </div>
    </div>
  );
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
