import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  b2bPriceForMargin,
  b2bQuote,
  charmPrice,
  consumerSale,
  machineCostPerHour,
  monthlySummary,
  overheadPerUnit,
  priceForMargin,
  tierDiscountPct,
  unitCost,
} from './calc.js';
import { assessPricing, normalisedPrice, percentile, percentileRank, stats } from './market.js';

const settings = {
  vatRatePct: 21,
  korEnabled: false,
  labourRatePerHour: 30,
  operatorAttendancePct: 50,
  machinePrice: 3000,
  machineLifetimeHours: 3000,
  machinePowerKw: 0.5,
  electricityPerKwh: 0.4,
  machineMaintenancePerHour: 0.8,
  monthlyFixedCosts: 200,
  allocateOverhead: true,
  overheadUnitsOverride: 0,
  volumeTiers: [
    { minQty: 10, pct: 5 },
    { minQty: 50, pct: 15 },
  ],
};

const product = {
  id: 'p',
  materials: [{ cost: 2, qty: 2, wastePct: 10 }],
  packagingCost: 1,
  consumablesCost: 0.5,
  designMinutes: 6,
  setupMinutes: 6,
  engraveMinutes: 12,
  handlingMinutes: 6,
  priceGross: 24.2,
  shippingCharged: 0,
  shippingCost: 0,
  expectedMonthlyUnits: 10,
};

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test('machine cost per hour = depreciation + power + maintenance', () => {
  close(machineCostPerHour(settings), 1 + 0.2 + 0.8);
});

test('unit cost adds up and spreads per-order time over quantity', () => {
  const c1 = unitCost(product, settings, { qty: 1 });
  close(c1.materials, 4.4);
  close(c1.packaging, 1.5);
  // labour: (6 + 12*0.5)/60*30 = 6 ; per-order (12 min)/60*30 = 6
  close(c1.labour, 12);
  close(c1.machine, 0.4); // 12 min of €2/h
  close(c1.total, 4.4 + 1.5 + 12 + 0.4);
  const c10 = unitCost(product, settings, { qty: 10 });
  close(c10.labour, 6 + 0.6);
});

test('consumer sale removes VAT and fees', () => {
  const channel = { feePct: 10, feeFixed: 0.5 };
  const s = consumerSale(product, settings, channel);
  close(s.netPrice, 20);
  close(s.vatAmount, 4.2);
  close(s.fees, 2.42 + 0.5);
  close(s.profit, 20 - 18.3 - 2.92);
});

test('KOR means no VAT is deducted', () => {
  const s = consumerSale(product, { ...settings, korEnabled: true }, { feePct: 0, feeFixed: 0 });
  close(s.netPrice, 24.2);
  close(s.vatAmount, 0);
});

test('priceForMargin inverts consumerSale', () => {
  const channel = { feePct: 10.5, feeFixed: 0.5 };
  const p = { ...product, shippingCharged: 4.95, shippingCost: 4.6 };
  for (const m of [0, 25, 40]) {
    const price = priceForMargin(p, settings, channel, m);
    const s = consumerSale(p, settings, channel, { priceGross: price });
    close(s.marginPct, m, 1e-6);
  }
  assert.equal(priceForMargin(p, settings, { feePct: 90, feeFixed: 0 }, 40), Infinity);
});

test('charm pricing rounds up to .95', () => {
  assert.equal(charmPrice(23.12), 23.95);
  assert.equal(charmPrice(23.95), 23.95);
  assert.equal(charmPrice(23.97), 24.95);
});

test('volume tiers pick the highest applicable discount', () => {
  assert.equal(tierDiscountPct(settings.volumeTiers, 5), 0);
  assert.equal(tierDiscountPct(settings.volumeTiers, 10), 5);
  assert.equal(tierDiscountPct(settings.volumeTiers, 60), 15);
});

test('b2b quote and target price agree', () => {
  const q = b2bQuote(product, settings, { qty: 50, unitPrice: 20, setupFee: 25 });
  close(q.unitPrice, 17);
  close(q.revenue, 17 * 50 + 25);
  close(q.vat, q.revenue * 0.21);
  const need = b2bPriceForMargin(product, settings, 50, 40);
  const check = b2bQuote(product, settings, { qty: 50, unitPrice: need, discountPct: 0 });
  close(check.marginPct, 40, 1e-6);
});

test('overhead per unit and monthly summary', () => {
  close(overheadPerUnit(settings, 40), 5);
  close(overheadPerUnit({ ...settings, overheadUnitsOverride: 100 }, 40), 2);
  assert.equal(overheadPerUnit({ ...settings, allocateOverhead: false }, 40), 0);
  const channels = [{ id: 'x', feePct: 0, feeFixed: 0 }];
  const sum = monthlySummary([{ ...product, channelId: 'x' }], settings, channels);
  const per = consumerSale(product, settings, channels[0]).profit;
  close(sum.contribution, per * 10);
  close(sum.profit, per * 10 - 200);
});

test('market normalisation, percentiles and verdicts', () => {
  close(normalisedPrice({ price: 30, qty: 6 }, 4), 20);
  close(normalisedPrice({ price: 10, qty: 1, vatIncluded: false }, 1, { vatRatePct: 21 }), 12.1);
  close(normalisedPrice({ price: 10, qty: 1, shipping: 5 }, 1, { includeShipping: true }), 15);
  close(percentile([10, 20, 30, 40], 0.5), 25);
  const st = stats([10, 15, 20, 25, 30]);
  assert.equal(st.median, 20);
  assert.equal(st.p25, 15);
  close(percentileRank(st.sorted, 20), 50);
  assert.equal(assessPricing({ yourPrice: 20, breakEven: 12, targetPrice: 18, st }).level, 'good');
  assert.equal(assessPricing({ yourPrice: 11, breakEven: 12, targetPrice: 18, st }).level, 'critical');
  assert.equal(assessPricing({ yourPrice: 13, breakEven: 9, targetPrice: 12, st }).level, 'warning');
  assert.equal(assessPricing({ yourPrice: 28, breakEven: 9, targetPrice: 12, st }).level, 'serious');
  assert.equal(assessPricing({ yourPrice: 28, breakEven: 26, targetPrice: 30, st }).level, 'critical');
  assert.equal(assessPricing({ yourPrice: 20, breakEven: 9, targetPrice: 12, st: stats([1, 2]) }).level, 'unknown');
});
