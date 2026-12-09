import { useMemo } from 'react';
import { charmPrice, consumerSale, machineCostPerHour, priceForMargin } from '../lib/calc';
import { money, pct, uid } from '../lib/format';
import { marketForProduct } from '../lib/marketForProduct';
import { COST_COLORS, COST_LABELS } from '../lib/costCategories';
import { CostBar, ProfitCurve } from './Charts';
import { NumField, SelectField, Stat, TextField } from './Fields';

export default function ProductCosting({ product, update, settings, channels, overhead, comparables, onDuplicate, onDelete }) {
  const channel = channels.find((c) => c.id === product.channelId) || channels[0];
  const set = (patch) => update({ ...product, ...patch });

  const sale = consumerSale(product, settings, channel, { overhead });
  const breakEven = priceForMargin(product, settings, channel, 0, { overhead });
  const target = priceForMargin(product, settings, channel, product.targetMarginPct ?? settings.defaultTargetMarginPct, { overhead });
  const targetCharm = charmPrice(target);
  const { st } = marketForProduct(product, comparables, settings);

  const curve = useMemo(() => {
    const lo = Math.max(0.5, Math.min(breakEven * 0.7, product.priceGross * 0.6, st?.min ?? Infinity));
    const hiCandidates = [product.priceGross * 1.6, Number.isFinite(target) ? target * 1.2 : 0, st?.max ?? 0];
    const hi = Math.max(...hiCandidates);
    const steps = 80;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const price = lo + ((hi - lo) * i) / steps;
      const s = consumerSale(product, settings, channel, { overhead, priceGross: price });
      return { price, profit: s.profit, margin: s.marginPct };
    });
  }, [product, settings, channel, overhead, breakEven, target, st]);

  const segments = [
    { key: 'materials', value: sale.cost.materials },
    { key: 'packaging', value: sale.cost.packaging },
    { key: 'labour', value: sale.cost.labour },
    { key: 'machine', value: sale.cost.machine },
    { key: 'overhead', value: sale.cost.overhead },
    { key: 'fees', value: sale.fees },
    { key: 'shipping', value: Math.max(0, sale.shipCost - sale.netShipping) },
  ].map((s) => ({ ...s, label: COST_LABELS[s.key], color: COST_COLORS[s.key] }));

  const updateMaterial = (id, patch) =>
    set({ materials: product.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)) });

  const profitTone = sale.profit < 0 ? 'critical' : sale.marginPct < (product.targetMarginPct ?? 40) ? 'warning' : 'good';

  return (
    <div className="costing">
      <section className="card">
        <div className="card-head">
          <h2>Product</h2>
          <div className="btn-row">
            <button className="btn" onClick={onDuplicate}>
              Duplicate
            </button>
            <button className="btn btn-danger" onClick={onDelete}>
              Delete
            </button>
          </div>
        </div>
        <div className="grid-3">
          <TextField label="Name" value={product.name} onChange={(v) => set({ name: v })} />
          <TextField label="Category" value={product.category} onChange={(v) => set({ category: v })} />
          <NumField label="Pieces per set" value={product.unitsPerSet} min={1} onChange={(v) => set({ unitsPerSet: v })} hint="Used to compare with sets of other sizes" />
          <SelectField
            label="Sales channel"
            value={channel.id}
            onChange={(v) => set({ channelId: v })}
            options={channels.map((c) => ({ value: c.id, label: c.name }))}
          />
          <NumField label="Expected sales / month" value={product.expectedMonthlyUnits} min={0} onChange={(v) => set({ expectedMonthlyUnits: v })} suffix="pcs" />
          <NumField label="Target net margin" value={product.targetMarginPct} onChange={(v) => set({ targetMarginPct: v })} suffix="%" />
        </div>
      </section>

      <div className="two-col">
        <div className="col">
          <section className="card">
            <h2>Materials (per sellable item)</h2>
            <table className="ctable">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Cost / pc</th>
                  <th>Qty</th>
                  <th>Waste</th>
                  <th className="num">Line</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {product.materials.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <input type="text" value={m.name} aria-label="Material name" onChange={(e) => updateMaterial(m.id, { name: e.target.value })} />
                    </td>
                    <td>
                      <NumField compact label="Cost per piece" prefix="€" value={m.cost} min={0} onChange={(v) => updateMaterial(m.id, { cost: v })} />
                    </td>
                    <td>
                      <NumField compact label="Quantity" value={m.qty} min={0} onChange={(v) => updateMaterial(m.id, { qty: v })} />
                    </td>
                    <td>
                      <NumField compact label="Waste %" suffix="%" value={m.wastePct} min={0} onChange={(v) => updateMaterial(m.id, { wastePct: v })} />
                    </td>
                    <td className="num">{money(m.cost * m.qty * (1 + (m.wastePct || 0) / 100))}</td>
                    <td>
                      <button
                        className="icon-btn"
                        aria-label={`Remove ${m.name}`}
                        onClick={() => set({ materials: product.materials.filter((x) => x.id !== m.id) })}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              className="btn btn-small"
              onClick={() => set({ materials: [...product.materials, { id: uid('m'), name: 'New material', cost: 0, qty: 1, wastePct: 0 }] })}
            >
              + Add material
            </button>
            <div className="grid-2 mt">
              <NumField label="Packaging (box, bag, card)" prefix="€" value={product.packagingCost} min={0} onChange={(v) => set({ packagingCost: v })} />
              <NumField label="Consumables (tape, cleaner, masking)" prefix="€" value={product.consumablesCost} min={0} onChange={(v) => set({ consumablesCost: v })} />
            </div>
          </section>

          <section className="card">
            <h2>Time</h2>
            <div className="grid-2">
              <NumField label="Engraving time (laser) / item" suffix="min" value={product.engraveMinutes} min={0} onChange={(v) => set({ engraveMinutes: v })} />
              <NumField label="Handling, finishing & packing / item" suffix="min" value={product.handlingMinutes} min={0} onChange={(v) => set({ handlingMinutes: v })} />
              <NumField label="Design / proof per order" suffix="min" value={product.designMinutes} min={0} onChange={(v) => set({ designMinutes: v })} />
              <NumField label="Machine setup per order" suffix="min" value={product.setupMinutes} min={0} onChange={(v) => set({ setupMinutes: v })} />
            </div>
            <p className="note">
              Labour {money(settings.labourRatePerHour)}/h · laser {money(machineCostPerHour(settings))}/h · you attend the laser{' '}
              {settings.operatorAttendancePct}% of engraving time (change in Settings).
            </p>
          </section>

          <section className="card">
            <h2>Selling price (consumer)</h2>
            <div className="grid-2">
              <NumField label={settings.korEnabled ? 'Price (KOR: no VAT)' : 'Price incl. VAT'} prefix="€" value={product.priceGross} min={0} onChange={(v) => set({ priceGross: v })} />
              <NumField label="B2B list price excl. VAT" prefix="€" value={product.b2bPrice} min={0} onChange={(v) => set({ b2bPrice: v })} hint="Used as the default in Quote builder" />
              <NumField label="Shipping charged to customer" prefix="€" value={product.shippingCharged} min={0} onChange={(v) => set({ shippingCharged: v })} />
              <NumField label="Your actual shipping cost" prefix="€" value={product.shippingCost} min={0} onChange={(v) => set({ shippingCost: v })} />
            </div>
          </section>
        </div>

        <div className="col">
          <section className="card sticky">
            <h2>Result per item · {channel.name}</h2>
            <div className="stats">
              <Stat label="Cost to make" value={money(sale.cost.total)} sub={overhead > 0 ? `incl. ${money(overhead)} overhead` : 'excl. overhead'} />
              <Stat label="Profit / item" value={money(sale.profit)} tone={profitTone} sub={`after fees & shipping`} />
              <Stat label="Net margin" value={pct(sale.marginPct)} tone={profitTone} sub={`markup ${pct(sale.markupPct, 0)}`} />
              <Stat label="Break-even price" value={money(breakEven)} sub="incl. VAT" />
            </div>

            <h3>Where the money goes (of {money(sale.revenueNet)} net revenue)</h3>
            <CostBar segments={segments} total={sale.revenueNet} profit={sale.profit} />

            <table className="ctable waterfall">
              <tbody>
                <tr>
                  <td>Customer pays (item + shipping)</td>
                  <td className="num">{money(sale.priceGross + product.shippingCharged)}</td>
                </tr>
                <tr>
                  <td>− VAT {settings.korEnabled ? '(KOR)' : `${settings.vatRatePct}%`}</td>
                  <td className="num">{money(-sale.vatAmount)}</td>
                </tr>
                <tr>
                  <td>− Channel fees</td>
                  <td className="num">{money(-sale.fees)}</td>
                </tr>
                <tr>
                  <td>− Shipping cost</td>
                  <td className="num">{money(-sale.shipCost)}</td>
                </tr>
                <tr>
                  <td>− Cost to make</td>
                  <td className="num">{money(-sale.cost.total)}</td>
                </tr>
                <tr className="total">
                  <td>Profit</td>
                  <td className="num">{money(sale.profit)}</td>
                </tr>
              </tbody>
            </table>

            <div className="suggest">
              <div>
                <div className="suggest-label">
                  Price for {product.targetMarginPct}% margin
                </div>
                <div className="suggest-value">{money(targetCharm)}</div>
                <div className="muted small">exact {money(target)}</div>
              </div>
              <button
                className="btn btn-primary"
                disabled={!Number.isFinite(targetCharm) || Math.abs(targetCharm - product.priceGross) < 0.005}
                onClick={() => set({ priceGross: targetCharm })}
              >
                Use this price
              </button>
            </div>
          </section>
        </div>
      </div>

      <section className="card">
        <h2>Price simulator</h2>
        <p className="note">
          Profit per item at every price, through {channel.name}.
          {st ? ` The shaded band is the middle 50% of comparable products online (${money(st.p25)}–${money(st.p75)}).` : ' Add comparables in Market check to see the market band.'}
        </p>
        <ProfitCurve
          points={curve}
          yourPrice={product.priceGross}
          breakEven={breakEven}
          targetPrice={Number.isFinite(target) ? target : undefined}
          band={st ? [st.p25, st.p75] : null}
        />
        <ChannelCompare product={product} settings={settings} channels={channels} overhead={overhead} />
      </section>
    </div>
  );
}

function ChannelCompare({ product, settings, channels, overhead }) {
  return (
    <>
      <h3>Same price, different channels</h3>
      <table className="ctable">
        <thead>
          <tr>
            <th>Channel</th>
            <th className="num">Fees / item</th>
            <th className="num">Profit / item</th>
            <th className="num">Margin</th>
            <th className="num">Break-even price</th>
          </tr>
        </thead>
        <tbody>
          {channels.map((c) => {
            const s = consumerSale(product, settings, c, { overhead });
            return (
              <tr key={c.id} className={c.id === product.channelId ? 'row-active' : undefined}>
                <td>{c.name}</td>
                <td className="num">{money(s.fees)}</td>
                <td className={`num ${s.profit < 0 ? 'neg' : ''}`}>{money(s.profit)}</td>
                <td className="num">{pct(s.marginPct)}</td>
                <td className="num">{money(priceForMargin(product, settings, c, 0, { overhead }))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
