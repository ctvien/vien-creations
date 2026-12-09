import { useState } from 'react';
import { b2bPriceForMargin, b2bQuote, round2, tierDiscountPct } from '../lib/calc';
import { money, pct } from '../lib/format';
import { NumField, SelectField, Stat, TextField, Toggle } from './Fields';

const VOLUME_STEPS = [1, 5, 10, 25, 50, 100, 250];

export default function QuoteBuilder({ products, settings, overhead }) {
  const [productId, setProductId] = useState(products[0]?.id);
  const product = products.find((p) => p.id === productId) || products[0];
  const [form, setForm] = useState({
    customer: '',
    qty: 25,
    unitPrice: product?.b2bPrice ?? 0,
    autoDiscount: true,
    discountPct: 0,
    setupFee: 0,
    designFee: 0,
    shippingCharged: 0,
    shippingCost: 0,
    extraCost: 0,
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  if (!product) return <p className="empty">Add a product first.</p>;

  const quote = b2bQuote(product, settings, {
    ...form,
    discountPct: form.autoDiscount ? undefined : form.discountPct,
    overhead,
  });
  const target = product.targetMarginPct ?? settings.defaultTargetMarginPct;
  const tone = quote.profit < 0 ? 'critical' : quote.marginPct < target ? 'warning' : 'good';
  const vatLabel = settings.korEnabled ? 'VAT (KOR: none)' : `VAT ${settings.vatRatePct}%`;

  const quoteText = [
    `Offerte – Vien Creations`,
    form.customer ? `Voor: ${form.customer}` : null,
    ``,
    `${quote.qty} × ${product.name}`,
    `Stukprijs: ${money(quote.listUnit)}${quote.discountPct ? ` − ${quote.discountPct}% staffelkorting = ${money(quote.unitPrice)}` : ''} (excl. btw)`,
    `Subtotaal artikelen: ${money(quote.itemsRevenue)}`,
    form.setupFee ? `Instelkosten: ${money(form.setupFee)}` : null,
    form.designFee ? `Ontwerp / logo opmaak: ${money(form.designFee)}` : null,
    form.shippingCharged ? `Verzending: ${money(form.shippingCharged)}` : null,
    `Totaal excl. btw: ${money(quote.revenue)}`,
    settings.korEnabled ? `Btw: vrijgesteld (KOR)` : `Btw ${settings.vatRatePct}%: ${money(quote.vat)}`,
    `Totaal incl. btw: ${money(quote.totalInclVat)}`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  return (
    <div className="two-col">
      <div className="col">
        <section className="card">
          <h2>Business order (B2B)</h2>
          <p className="note">Prices excl. VAT. Design and setup time are spread over the whole order, so larger orders cost less per piece.</p>
          <div className="grid-2">
            <SelectField
              label="Product"
              value={product.id}
              onChange={(id) => {
                setProductId(id);
                const p = products.find((x) => x.id === id);
                set({ unitPrice: p?.b2bPrice ?? 0 });
              }}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
            <TextField label="Customer (optional)" value={form.customer} onChange={(v) => set({ customer: v })} placeholder="e.g. Makelaardij Apeldoorn" />
            <NumField label="Quantity" value={form.qty} min={1} onChange={(v) => set({ qty: Math.round(v) })} suffix="pcs" />
            <NumField label="List price / piece (excl. VAT)" prefix="€" value={form.unitPrice} min={0} onChange={(v) => set({ unitPrice: v })} />
          </div>
          <Toggle
            label={`Automatic volume discount (${tierDiscountPct(settings.volumeTiers, form.qty)}% at this quantity)`}
            checked={form.autoDiscount}
            onChange={(v) => set({ autoDiscount: v })}
            hint="Tiers are set in Settings"
          />
          {!form.autoDiscount && <NumField label="Manual discount" suffix="%" value={form.discountPct} min={0} onChange={(v) => set({ discountPct: v })} />}
          <div className="grid-2 mt">
            <NumField label="Setup fee charged" prefix="€" value={form.setupFee} min={0} onChange={(v) => set({ setupFee: v })} />
            <NumField label="Logo / design fee charged" prefix="€" value={form.designFee} min={0} onChange={(v) => set({ designFee: v })} />
            <NumField label="Shipping charged" prefix="€" value={form.shippingCharged} min={0} onChange={(v) => set({ shippingCharged: v })} />
            <NumField label="Your shipping cost" prefix="€" value={form.shippingCost} min={0} onChange={(v) => set({ shippingCost: v })} />
            <NumField label="Other order costs (gift wrap, travel…)" prefix="€" value={form.extraCost} min={0} onChange={(v) => set({ extraCost: v })} />
          </div>
        </section>

        <section className="card">
          <h2>Volume price list</h2>
          <p className="note">
            Cost per piece falls as setup time is shared. "Price for {target}%" is the per-piece price (after discount) that hits your target margin.
          </p>
          <table className="ctable">
            <thead>
              <tr>
                <th className="num">Qty</th>
                <th className="num">Cost / pc</th>
                <th className="num">Your price / pc</th>
                <th className="num">Profit / pc</th>
                <th className="num">Margin</th>
                <th className="num">Price for {target}%</th>
              </tr>
            </thead>
            <tbody>
              {VOLUME_STEPS.map((q) => {
                const r = b2bQuote(product, settings, { qty: q, unitPrice: form.unitPrice, overhead });
                const need = b2bPriceForMargin(product, settings, q, target, overhead);
                return (
                  <tr key={q} className={q === quote.qty ? 'row-active' : undefined}>
                    <td className="num">{q}</td>
                    <td className="num">{money(r.unitCost)}</td>
                    <td className="num">
                      {money(r.unitPrice)}
                      {r.discountPct ? <span className="muted small"> −{r.discountPct}%</span> : null}
                    </td>
                    <td className={`num ${r.profitPerUnit < 0 ? 'neg' : ''}`}>{money(r.profitPerUnit)}</td>
                    <td className="num">{pct(r.marginPct)}</td>
                    <td className="num">{money(round2(need))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>

      <div className="col">
        <section className="card sticky">
          <h2>Quote result</h2>
          <div className="stats">
            <Stat label="Order total excl. VAT" value={money(quote.revenue)} sub={`${money(quote.totalInclVat)} incl. VAT`} />
            <Stat label="Profit on order" value={money(quote.profit)} tone={tone} sub={`${money(quote.profitPerUnit)} per piece`} />
            <Stat label="Margin" value={pct(quote.marginPct)} tone={tone} sub={`target ${target}%`} />
            <Stat label="Cost / piece" value={money(quote.unitCost)} sub={`total cost ${money(quote.costs)}`} />
          </div>
          <table className="ctable waterfall">
            <tbody>
              <tr>
                <td>
                  {quote.qty} × {money(quote.unitPrice)}
                  {quote.discountPct ? ` (−${quote.discountPct}%)` : ''}
                </td>
                <td className="num">{money(quote.itemsRevenue)}</td>
              </tr>
              <tr>
                <td>+ setup, design & shipping charged</td>
                <td className="num">{money(quote.revenue - quote.itemsRevenue)}</td>
              </tr>
              <tr>
                <td>− production cost ({quote.qty} × {money(quote.unitCost)})</td>
                <td className="num">{money(-quote.unitCost * quote.qty)}</td>
              </tr>
              <tr>
                <td>− shipping & other costs</td>
                <td className="num">{money(-(form.shippingCost + form.extraCost))}</td>
              </tr>
              <tr className="total">
                <td>Profit</td>
                <td className="num">{money(quote.profit)}</td>
              </tr>
              <tr>
                <td className="muted">{vatLabel}</td>
                <td className="num muted">{money(quote.vat)}</td>
              </tr>
            </tbody>
          </table>
          <h3>Quote text (Dutch, ready to paste)</h3>
          <textarea className="quote-text" readOnly value={quoteText} rows={11} />
          <button className="btn" onClick={() => navigator.clipboard?.writeText(quoteText)}>
            Copy quote text
          </button>
        </section>
      </div>
    </div>
  );
}
