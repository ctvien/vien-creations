import { useRef } from 'react';
import { machineCostPerHour } from '../lib/calc';
import { money, uid } from '../lib/format';
import { downloadFile, normaliseState } from '../lib/storage';
import { NumField, Toggle } from './Fields';

export default function SettingsPanel({ state, setState, resetAll }) {
  const { settings, channels } = state;
  const fileRef = useRef(null);
  const set = (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const setChannel = (id, patch) => setState((s) => ({ ...s, channels: s.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const setTier = (i, patch) => set({ volumeTiers: settings.volumeTiers.map((t, j) => (j === i ? { ...t, ...patch } : t)) });

  const importFile = async (file) => {
    try {
      const parsed = JSON.parse(await file.text());
      setState(normaliseState(parsed));
      alert('Data imported.');
    } catch {
      alert('That file could not be read as calculator data.');
    }
  };

  return (
    <div className="settings">
      <div className="two-col">
        <section className="card">
          <h2>Tax</h2>
          <NumField label="VAT rate (btw)" suffix="%" value={settings.vatRatePct} min={0} onChange={(v) => set({ vatRatePct: v })} />
          <Toggle
            label="KOR (kleineondernemersregeling): I don't charge VAT"
            checked={settings.korEnabled}
            onChange={(v) => set({ korEnabled: v })}
            hint="With KOR the full consumer price is revenue, but you can't reclaim VAT on purchases: enter material costs incl. VAT."
          />
          <p className="note">Without KOR, enter purchase costs excl. VAT (you reclaim it).</p>
        </section>

        <section className="card">
          <h2>Labour</h2>
          <NumField label="Your hourly rate" prefix="€" suffix="/h" value={settings.labourRatePerHour} min={0} onChange={(v) => set({ labourRatePerHour: v })} hint="What your time is worth. Counted as a cost, so profit is on top of it." />
          <NumField
            label="Time you attend the laser while it runs"
            suffix="%"
            value={settings.operatorAttendancePct}
            min={0}
            onChange={(v) => set({ operatorAttendancePct: v })}
            hint="100% = you stand next to it the whole time; 0% = you do other work meanwhile"
          />
        </section>

        <section className="card">
          <h2>Laser machine</h2>
          <div className="grid-2">
            <NumField label="Purchase price" prefix="€" value={settings.machinePrice} min={0} onChange={(v) => set({ machinePrice: v })} />
            <NumField label="Expected lifetime" suffix="hours" value={settings.machineLifetimeHours} min={1} onChange={(v) => set({ machineLifetimeHours: v })} />
            <NumField label="Power use (laser + extraction)" suffix="kW" value={settings.machinePowerKw} min={0} onChange={(v) => set({ machinePowerKw: v })} />
            <NumField label="Electricity price" prefix="€" suffix="/kWh" value={settings.electricityPerKwh} min={0} onChange={(v) => set({ electricityPerKwh: v })} />
            <NumField label="Maintenance & parts" prefix="€" suffix="/h" value={settings.machineMaintenancePerHour} min={0} onChange={(v) => set({ machineMaintenancePerHour: v })} hint="Lenses, filters, tube/module wear" />
          </div>
          <p className="result-line">
            Machine cost: <strong>{money(machineCostPerHour(settings))} per laser hour</strong>
          </p>
        </section>

        <section className="card">
          <h2>Fixed costs</h2>
          <NumField
            label="Fixed costs per month"
            prefix="€"
            value={settings.monthlyFixedCosts}
            min={0}
            onChange={(v) => set({ monthlyFixedCosts: v })}
            hint="Website, hosting, software, insurance, KVK, bank, workshop rent…"
          />
          <Toggle label="Spread fixed costs over each product's cost price" checked={settings.allocateOverhead} onChange={(v) => set({ allocateOverhead: v })} />
          <NumField
            label="Spread over (items / month)"
            value={settings.overheadUnitsOverride}
            min={0}
            onChange={(v) => set({ overheadUnitsOverride: v })}
            hint="0 = use total expected sales of all products"
          />
          <NumField label="Default target margin" suffix="%" value={settings.defaultTargetMarginPct} min={0} onChange={(v) => set({ defaultTargetMarginPct: v })} />
        </section>
      </div>

      <section className="card">
        <h2>Sales channels</h2>
        <p className="note">Fees are charged on what the customer pays (item + shipping, incl. VAT). Defaults are approximate: check them against your own statements.</p>
        <table className="ctable">
          <thead>
            <tr>
              <th>Channel</th>
              <th>Fee %</th>
              <th>Fixed fee / order</th>
              <th>Note</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {channels.map((c) => (
              <tr key={c.id}>
                <td>
                  <input type="text" value={c.name} aria-label="Channel name" onChange={(e) => setChannel(c.id, { name: e.target.value })} />
                </td>
                <td>
                  <NumField compact label="Fee percent" suffix="%" value={c.feePct} min={0} onChange={(v) => setChannel(c.id, { feePct: v })} />
                </td>
                <td>
                  <NumField compact label="Fixed fee" prefix="€" value={c.feeFixed} min={0} onChange={(v) => setChannel(c.id, { feeFixed: v })} />
                </td>
                <td className="small muted">{c.note}</td>
                <td>
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${c.name}`}
                    disabled={channels.length <= 1}
                    onClick={() => setState((s) => ({ ...s, channels: s.channels.filter((x) => x.id !== c.id) }))}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn btn-small" onClick={() => setState((s) => ({ ...s, channels: [...s.channels, { id: uid('ch'), name: 'New channel', feePct: 0, feeFixed: 0, note: '' }] }))}>
          + Add channel
        </button>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>B2B volume discounts</h2>
          <table className="ctable">
            <thead>
              <tr>
                <th>From quantity</th>
                <th>Discount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {settings.volumeTiers.map((t, i) => (
                <tr key={i}>
                  <td>
                    <NumField compact label="From quantity" value={t.minQty} min={1} onChange={(v) => setTier(i, { minQty: v })} />
                  </td>
                  <td>
                    <NumField compact label="Discount" suffix="%" value={t.pct} min={0} onChange={(v) => setTier(i, { pct: v })} />
                  </td>
                  <td>
                    <button className="icon-btn" aria-label="Remove tier" onClick={() => set({ volumeTiers: settings.volumeTiers.filter((_, j) => j !== i) })}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="btn btn-small" onClick={() => set({ volumeTiers: [...settings.volumeTiers, { minQty: 500, pct: 25 }] })}>
            + Add tier
          </button>
        </section>

        <section className="card">
          <h2>Your data</h2>
          <p className="note">Everything is saved automatically in this browser. Export a backup to move it to another computer.</p>
          <div className="btn-row">
            <button className="btn" onClick={() => downloadFile(`vien-calculator-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2))}>
              Export backup (JSON)
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              Import backup
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          </div>
          <div className="btn-row mt">
            <button
              className="btn btn-danger"
              onClick={() => {
                if (confirm('Reset all products, comparables and settings to the examples? Your changes will be lost.')) resetAll();
              }}
            >
              Reset to example data
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
