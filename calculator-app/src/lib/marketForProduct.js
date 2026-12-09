import { normalisedPrice, stats } from './market';

/** Comparable list for a product, with normalised prices and stats. */
export function marketForProduct(product, comparables, settings, { includeShipping = false } = {}) {
  const list = (comparables?.[product.id] || []).map((c) => ({
    ...c,
    norm: normalisedPrice(c, product.unitsPerSet, { includeShipping, vatRatePct: settings.vatRatePct }),
  }));
  const included = list.filter((c) => !c.excluded && Number.isFinite(c.norm) && c.norm > 0);
  return { list, included, st: stats(included.map((c) => c.norm)) };
}
