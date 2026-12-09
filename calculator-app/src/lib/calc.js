// Pure cost / price / profit maths for the Vien Creations calculator.
// No React, no DOM: everything here is unit-tested in calc.test.js.
//
// Conventions
// - Consumer prices (B2C) are entered INCLUDING VAT, the way a webshop shows
//   them. B2B quote prices are entered EXCLUDING VAT.
// - When the KOR (kleineondernemersregeling) is on, no VAT is charged, so
//   the VAT rate used is 0 and the price the customer pays is all revenue.
// - Channel fees are charged on the gross amount the customer pays
//   (item + shipping, incl. VAT), which is how Etsy, bol.com and payment
//   providers bill.

const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function effectiveVatRate(settings) {
  return settings.korEnabled ? 0 : n(settings.vatRatePct) / 100;
}

/** Cost of one hour of laser time: depreciation + power + maintenance. */
export function machineCostPerHour(settings) {
  const depreciation = n(settings.machinePrice) / Math.max(1, n(settings.machineLifetimeHours));
  const power = n(settings.machinePowerKw) * n(settings.electricityPerKwh);
  return depreciation + power + n(settings.machineMaintenancePerHour);
}

/** Fixed monthly costs spread over the units you expect to sell. */
export function overheadPerUnit(settings, totalMonthlyUnits) {
  if (!settings.allocateOverhead) return 0;
  const units = n(settings.overheadUnitsOverride) > 0 ? n(settings.overheadUnitsOverride) : n(totalMonthlyUnits);
  if (units <= 0) return 0;
  return n(settings.monthlyFixedCosts) / units;
}

export function materialsCost(product) {
  return (product.materials || []).reduce(
    (sum, m) => sum + n(m.cost) * n(m.qty) * (1 + n(m.wastePct) / 100),
    0
  );
}

/**
 * Cost to make one unit (one sellable item / set) when producing `qty` in
 * one order. Per-order time (design + setup) is spread over the order.
 */
export function unitCost(product, settings, { qty = 1, overhead = 0 } = {}) {
  const q = Math.max(1, n(qty));
  const rate = n(settings.labourRatePerHour);
  const attend = n(settings.operatorAttendancePct) / 100;

  const materials = materialsCost(product);
  const packaging = n(product.packagingCost) + n(product.consumablesCost);
  const labourPerUnitMin = n(product.handlingMinutes) + n(product.engraveMinutes) * attend;
  const perOrderMin = n(product.designMinutes) + n(product.setupMinutes);
  const labour = (labourPerUnitMin / 60) * rate + (perOrderMin / 60) * rate / q;
  const machine = (n(product.engraveMinutes) / 60) * machineCostPerHour(settings);

  const parts = { materials, packaging, labour, machine, overhead: n(overhead) };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { ...parts, total };
}

/**
 * Full per-unit P&L for a consumer sale at `priceGross` (incl. VAT) through a
 * channel. Shipping and per-order fixed fees are per ORDER and divided by
 * `qty` units in that order.
 */
export function consumerSale(product, settings, channel, opts = {}) {
  const qty = Math.max(1, n(opts.qty ?? 1));
  const priceGross = n(opts.priceGross ?? product.priceGross);
  const vat = effectiveVatRate(settings);
  const cost = unitCost(product, settings, { qty, overhead: opts.overhead ?? 0 });

  const shipChargedGross = n(opts.shippingCharged ?? product.shippingCharged) / qty;
  const shipCost = n(opts.shippingCost ?? product.shippingCost) / qty;
  const feePct = n(channel?.feePct) / 100;
  const feeFixed = n(channel?.feeFixed) / qty;

  const grossPaid = priceGross + shipChargedGross;
  const vatAmount = grossPaid - grossPaid / (1 + vat);
  const netPrice = priceGross / (1 + vat);
  const netShipping = shipChargedGross / (1 + vat);
  const fees = grossPaid * feePct + feeFixed;

  const revenueNet = netPrice + netShipping;
  const totalCost = cost.total + fees + shipCost;
  const profit = revenueNet - totalCost;

  return {
    qty,
    priceGross,
    netPrice,
    netShipping,
    vatAmount,
    fees,
    shipCost,
    cost,
    revenueNet,
    totalCost,
    profit,
    marginPct: netPrice > 0 ? (profit / revenueNet) * 100 : 0,
    markupPct: cost.total > 0 ? (profit / cost.total) * 100 : 0,
  };
}

/**
 * Consumer price (incl. VAT) needed to hit a target net margin
 * (profit / net revenue). marginPct = 0 gives the break-even price.
 * Returns Infinity when fees + margin make the target impossible.
 */
export function priceForMargin(product, settings, channel, marginPct, opts = {}) {
  const qty = Math.max(1, n(opts.qty ?? 1));
  const vat = effectiveVatRate(settings);
  const m = n(marginPct) / 100;
  const feePct = n(channel?.feePct) / 100;
  const cost = unitCost(product, settings, { qty, overhead: opts.overhead ?? 0 }).total;

  const shipGross = n(opts.shippingCharged ?? product.shippingCharged) / qty;
  const shipCost = n(opts.shippingCost ?? product.shippingCost) / qty;
  const feeFixed = n(channel?.feeFixed) / qty;

  // profit = (P + S)/(1+v) - fee%(P + S) - feeFixed - cost - shipCost
  // target: profit = m * (P + S)/(1+v)
  // => (P + S) * ((1 - m)/(1+v) - fee%) = cost + shipCost + feeFixed
  const k = (1 - m) / (1 + vat) - feePct;
  if (k <= 0) return Infinity;
  const grossTotal = (cost + shipCost + feeFixed) / k;
  return Math.max(0, grossTotal - shipGross);
}

/** Round up to a "x.95" style price, e.g. 23.12 -> 23.95, 23.97 -> 24.95. */
export function charmPrice(value, ending = 0.95) {
  if (!Number.isFinite(value) || value <= 0) return value;
  const base = Math.floor(value);
  const candidate = base + ending;
  return candidate >= value - 1e-9 ? round2(candidate) : round2(base + 1 + ending);
}

export function round2(v) {
  return Math.round(v * 100) / 100;
}

/** Discount % for a quantity, from tiers like [{minQty: 10, pct: 5}, ...]. */
export function tierDiscountPct(tiers, qty) {
  let pct = 0;
  for (const t of tiers || []) {
    if (n(qty) >= n(t.minQty)) pct = Math.max(pct, n(t.pct));
  }
  return pct;
}

/**
 * B2B order quote. Prices excl. VAT (VAT is neutral for business buyers).
 * `unitPrice` is the list price before the volume discount.
 */
export function b2bQuote(product, settings, input) {
  const qty = Math.max(1, Math.round(n(input.qty)));
  const discountPct = input.discountPct != null ? n(input.discountPct) : tierDiscountPct(settings.volumeTiers, qty);
  const listUnit = n(input.unitPrice);
  const unitPrice = listUnit * (1 - discountPct / 100);
  const cost = unitCost(product, settings, { qty, overhead: input.overhead ?? 0 });

  const itemsRevenue = unitPrice * qty;
  const fees = n(input.setupFee) + n(input.designFee) + n(input.shippingCharged);
  const revenue = itemsRevenue + fees;
  const costs = cost.total * qty + n(input.shippingCost) + n(input.extraCost);
  const profit = revenue - costs;
  const vat = revenue * effectiveVatRate(settings);

  return {
    qty,
    discountPct,
    listUnit,
    unitPrice,
    unitCost: cost.total,
    cost,
    itemsRevenue,
    revenue,
    vat,
    totalInclVat: revenue + vat,
    costs,
    profit,
    profitPerUnit: profit / qty,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
  };
}

/** B2B unit price (excl. VAT, after discount) for a target margin. */
export function b2bPriceForMargin(product, settings, qty, marginPct, overhead = 0) {
  const m = n(marginPct) / 100;
  if (m >= 1) return Infinity;
  return unitCost(product, settings, { qty, overhead }).total / (1 - m);
}

/** Monthly business P&L across all products. */
export function monthlySummary(products, settings, channels) {
  const totalUnits = products.reduce((s, p) => s + n(p.expectedMonthlyUnits), 0);
  const overhead = overheadPerUnit(settings, totalUnits);
  const rows = products.map((p) => {
    const channel = channels.find((c) => c.id === p.channelId) || channels[0];
    // Overhead is accounted for once at business level below, so the per-row
    // contribution excludes it (avoids double counting).
    const sale = consumerSale(p, settings, channel, { overhead: 0 });
    const units = n(p.expectedMonthlyUnits);
    return {
      product: p,
      channel,
      sale,
      units,
      revenueNet: sale.revenueNet * units,
      contribution: sale.profit * units,
    };
  });
  const revenueNet = rows.reduce((s, r) => s + r.revenueNet, 0);
  const contribution = rows.reduce((s, r) => s + r.contribution, 0);
  const fixed = n(settings.monthlyFixedCosts);
  const profit = contribution - fixed;
  const avgContributionPerUnit = totalUnits > 0 ? contribution / totalUnits : 0;
  const breakEvenUnits = avgContributionPerUnit > 0 ? fixed / avgContributionPerUnit : Infinity;
  return {
    rows,
    totalUnits,
    overheadPerUnit: overhead,
    revenueNet,
    contribution,
    fixed,
    profit,
    marginPct: revenueNet > 0 ? (profit / revenueNet) * 100 : 0,
    breakEvenUnits,
  };
}
