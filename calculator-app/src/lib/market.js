// Market comparison maths: normalise competitor prices to your product's set
// size, compute distribution stats, and position your price within them.

const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/**
 * Competitor price per YOUR set size, incl. VAT.
 * - Prices entered excl. VAT (B2B shops) are grossed up with the VAT rate.
 * - Optionally adds the competitor's shipping, for a "what the customer
 *   actually pays" comparison.
 */
export function normalisedPrice(comp, yourUnitsPerSet, { includeShipping = false, vatRatePct = 21 } = {}) {
  const gross = comp.vatIncluded === false ? n(comp.price) * (1 + n(vatRatePct) / 100) : n(comp.price);
  const shipping = includeShipping ? n(comp.shipping) : 0;
  const compQty = Math.max(1, n(comp.qty) || 1);
  const yourQty = Math.max(1, n(yourUnitsPerSet) || 1);
  return ((gross + shipping) / compQty) * yourQty;
}

/** Linear-interpolated percentile (p in 0..1) of a sorted array. */
export function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function stats(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return {
    count: v.length,
    min: v[0],
    p25: percentile(v, 0.25),
    median: percentile(v, 0.5),
    p75: percentile(v, 0.75),
    max: v[v.length - 1],
    mean,
    sorted: v,
  };
}

/** Share (0..100) of comparables priced at or below `price`. */
export function percentileRank(sorted, price) {
  if (!sorted?.length) return NaN;
  const below = sorted.filter((x) => x < price).length;
  const equal = sorted.filter((x) => x === price).length;
  return ((below + equal / 2) / sorted.length) * 100;
}

/**
 * Verdict on where your price sits and what to do about it.
 * `breakEven` and `targetPrice` are your own floor prices (incl. VAT).
 */
export function assessPricing({ yourPrice, breakEven, targetPrice, st }) {
  if (!st || st.count < 3) {
    return {
      level: 'unknown',
      title: 'Not enough market data',
      detail: 'Add at least 3 comparable products to get a reliable market verdict.',
    };
  }
  const rank = percentileRank(st.sorted, yourPrice);
  const diffMedianPct = ((yourPrice - st.median) / st.median) * 100;
  let level;
  let title;
  let detail;

  if (breakEven > st.p75) {
    level = 'critical';
    title = 'Your costs are above most of the market';
    detail =
      'Your break-even price is higher than 75% of comparable products. Lower your cost (cheaper blanks, faster engraving, batch production) or clearly position this as a premium product.';
  } else if (yourPrice < breakEven) {
    level = 'critical';
    title = 'You are selling at a loss';
    detail = 'Your price is below your break-even price. Raise it to at least the break-even price.';
  } else if (yourPrice < st.p25) {
    level = 'warning';
    title = 'Priced below the market';
    detail = `Cheaper than ${Math.round(100 - rank)}% of comparables. There is likely room to raise your price towards the median without losing competitiveness.`;
  } else if (yourPrice <= st.p75) {
    level = 'good';
    title = 'In line with the market';
    detail = `Your price sits in the middle 50% of the market (${diffMedianPct >= 0 ? '+' : ''}${diffMedianPct.toFixed(0)}% vs. median).`;
  } else if (yourPrice <= st.max) {
    level = 'serious';
    title = 'Premium pricing';
    detail =
      'More expensive than 75% of comparables. Fine if you offer something extra (better material, gift box, faster delivery, local service); otherwise expect lower conversion.';
  } else {
    level = 'serious';
    title = 'Above every comparable found';
    detail = 'Your price is higher than all comparables. Check that the comparison is like-for-like, or justify the premium clearly on your product page.';
  }

  if (targetPrice > yourPrice && level !== 'critical') {
    detail += ' Note: you are below your own target-margin price.';
  }

  return { level, title, detail, rank, diffMedianPct };
}

/**
 * Suggested price points. Each is clamped to at least your break-even price
 * and rounded to a .95 ending by the caller.
 */
export function pricePoints(st, breakEven) {
  if (!st) return [];
  const floor = Number.isFinite(breakEven) ? breakEven : 0;
  const point = (id, label, hint, v) =>
    v >= floor
      ? { id, label, hint, value: v }
      : { id, label, hint: `${hint}, raised to your break-even`, value: floor, raised: true };
  return [
    point('competitive', 'Competitive', '25th percentile: win on price', st.p25),
    point('market', 'Market', 'Median: what most shops charge', st.median),
    point('premium', 'Premium', '75th percentile: justify with quality', st.p75),
  ];
}

/** Search URLs for finding more comparables. */
export function searchLinks(query) {
  const q = encodeURIComponent(query.trim());
  return [
    { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}` },
    { label: 'bol.com', url: `https://www.bol.com/nl/nl/s/?searchtext=${q}` },
    { label: 'Etsy NL', url: `https://www.etsy.com/nl/search?q=${q}` },
    { label: 'Marktplaats', url: `https://www.marktplaats.nl/q/${q}/` },
    { label: 'Google (web)', url: `https://www.google.com/search?q=${q}` },
  ];
}
