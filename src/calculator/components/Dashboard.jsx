import { monthlySummary, priceForMargin } from '../lib/calc';
import { money, number, pct } from '../lib/format';
import { assessPricing } from '../lib/market';
import { marketForProduct } from '../lib/marketForProduct';
import { downloadFile, toCsv } from '../lib/storage';
import { MarginBars } from './Charts';
import { Stat, StatusPill } from './Fields';

export default function Dashboard({ products, settings, channels, comparables, openProduct }) {
  const sum = monthlySummary(products, settings, channels);

  const rows = sum.rows.map((r) => {
    const p = r.product;
    const { st } = marketForProduct(p, comparables, settings);
    const breakEven = priceForMargin(p, settings, r.channel, 0, { overhead: sum.overheadPerUnit });
    const target = priceForMargin(p, settings, r.channel, p.targetMarginPct ?? 40, { overhead: sum.overheadPerUnit });
    const verdict = assessPricing({ yourPrice: p.priceGross, breakEven, targetPrice: target, st });
    return { ...r, st, breakEven, verdict };
  });

  const exportCsv = () => {
    const header = ['Product', 'Channel', 'Price incl. VAT', 'Cost to make', 'Fees', 'Profit/unit', 'Margin %', 'Units/month', 'Contribution/month', 'Market median', 'Market verdict'];
    const lines = rows.map((r) => [
      r.product.name,
      r.channel.name,
      r.product.priceGross.toFixed(2),
      r.sale.cost.total.toFixed(2),
      r.sale.fees.toFixed(2),
      r.sale.profit.toFixed(2),
      r.sale.marginPct.toFixed(1),
      r.units,
      r.contribution.toFixed(2),
      r.st ? r.st.median.toFixed(2) : '',
      r.verdict.title,
    ]);
    downloadFile(`vien-calculator-${new Date().toISOString().slice(0, 10)}.csv`, toCsv([header, ...lines]), 'text/csv;charset=utf-8');
  };

  const tone = sum.profit < 0 ? 'critical' : 'good';

  return (
    <div className="dashboard">
      <section className="card">
        <div className="card-head">
          <h2>Monthly overview</h2>
          <button className="btn" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
        <div className="stats">
          <Stat label="Net revenue / month" value={money(sum.revenueNet)} sub={`${number(sum.totalUnits)} items, excl. VAT`} />
          <Stat label="Contribution" value={money(sum.contribution)} sub="profit before fixed costs" />
          <Stat label="Fixed costs" value={money(sum.fixed)} sub="per month (Settings)" />
          <Stat label="Net profit / month" value={money(sum.profit)} tone={tone} sub={`${pct(sum.marginPct)} of revenue · ${money(sum.profit * 12)}/year`} />
          <Stat
            label="Break-even volume"
            value={Number.isFinite(sum.breakEvenUnits) ? `${Math.ceil(sum.breakEvenUnits)} items` : 'n/a'}
            sub="per month, at current product mix"
          />
        </div>
        <p className="note">
          Based on each product's expected sales per month, price and channel. Excludes income tax. Your own labour is already paid as a cost
          ({money(settings.labourRatePerHour)}/h), so net profit is on top of your wage.
        </p>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Net margin per product</h2>
          <MarginBars rows={rows.map((r) => ({ id: r.product.id, label: r.product.name, value: r.sale.marginPct, profit: r.sale.profit }))} />
        </section>
        <section className="card">
          <h2>Pricing vs. market</h2>
          <ul className="verdict-list">
            {rows.map((r) => (
              <li key={r.product.id}>
                <button className="link-btn" onClick={() => openProduct(r.product.id, 'market')}>
                  {r.product.name}
                </button>
                <StatusPill level={r.verdict.level}>{r.verdict.title}</StatusPill>
                <span className="muted small">
                  you {money(r.product.priceGross)}
                  {r.st ? ` · median ${money(r.st.median)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <h2>All products</h2>
        <div className="table-scroll">
          <table className="ctable">
            <thead>
              <tr>
                <th>Product</th>
                <th>Channel</th>
                <th className="num">Price</th>
                <th className="num">Cost to make</th>
                <th className="num">Fees + shipping</th>
                <th className="num">Profit / item</th>
                <th className="num">Margin</th>
                <th className="num" title="Including overhead share">Break-even*</th>
                <th className="num">Units / mo</th>
                <th className="num">Contribution / mo</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.product.id}>
                  <td>
                    <button className="link-btn" onClick={() => openProduct(r.product.id, 'costing')}>
                      {r.product.name}
                    </button>
                  </td>
                  <td>{r.channel.name}</td>
                  <td className="num">{money(r.product.priceGross)}</td>
                  <td className="num">{money(r.sale.cost.total)}</td>
                  <td className="num">{money(r.sale.fees + r.sale.shipCost - r.sale.netShipping)}</td>
                  <td className={`num ${r.sale.profit < 0 ? 'neg' : ''}`}>{money(r.sale.profit)}</td>
                  <td className="num">{pct(r.sale.marginPct)}</td>
                  <td className="num">{money(r.breakEven)}</td>
                  <td className="num">{r.units}</td>
                  <td className="num">{money(r.contribution)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="total">
                <td colSpan={8}>Total contribution</td>
                <td className="num">{number(sum.totalUnits)}</td>
                <td className="num">{money(sum.contribution)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="note">
          Per-item figures here exclude overhead, because fixed costs are subtracted once at business level above. The product pages show cost
          including overhead ({money(sum.overheadPerUnit)}/item). *Break-even price includes that overhead share.
        </p>
      </section>
    </div>
  );
}
