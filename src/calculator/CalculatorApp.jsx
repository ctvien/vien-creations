import { useEffect, useState } from 'react';
import { overheadPerUnit } from './lib/calc';
import { uid } from './lib/format';
import { defaultState, usePersistentState } from './lib/storage';
import Dashboard from './components/Dashboard';
import ProductCosting from './components/ProductCosting';
import QuoteBuilder from './components/QuoteBuilder';
import MarketCheck from './components/MarketCheck';
import SettingsPanel from './components/SettingsPanel';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'costing', label: 'Cost & profit' },
  { id: 'quote', label: 'B2B quote' },
  { id: 'market', label: 'Market check' },
  { id: 'settings', label: 'Settings' },
];

const PRODUCT_TABS = new Set(['costing', 'market']);

function tabFromHash() {
  const id = location.hash.slice(1);
  return TABS.some((t) => t.id === id) ? id : 'dashboard';
}

export default function CalculatorApp() {
  const [state, setState] = usePersistentState();
  const [tab, setTab] = useState(tabFromHash);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [productId, setProductId] = useState(state.products[0]?.id);

  const { settings, channels, products, comparables } = state;
  const product = products.find((p) => p.id === productId) || products[0];
  const totalUnits = products.reduce((s, p) => s + (Number(p.expectedMonthlyUnits) || 0), 0);
  const overhead = overheadPerUnit(settings, totalUnits);

  const go = (id) => {
    setTab(id);
    history.replaceState(null, '', `#${id}`);
  };

  const updateProduct = (p) => setState((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? p : x)) }));
  const setList = (pid, list) => setState((s) => ({ ...s, comparables: { ...s.comparables, [pid]: list } }));

  const addProduct = () => {
    const id = uid('p');
    setState((s) => ({
      ...s,
      products: [
        ...s.products,
        {
          id,
          name: 'New product',
          category: '',
          unitsPerSet: 1,
          materials: [{ id: uid('m'), name: 'Blank', cost: 0, qty: 1, wastePct: 0 }],
          packagingCost: 0,
          consumablesCost: 0,
          designMinutes: 3,
          setupMinutes: 3,
          engraveMinutes: 5,
          handlingMinutes: 3,
          priceGross: 0,
          b2bPrice: 0,
          channelId: s.channels[0]?.id,
          shippingCharged: 0,
          shippingCost: 0,
          expectedMonthlyUnits: 0,
          targetMarginPct: s.settings.defaultTargetMarginPct,
          marketQuery: '',
        },
      ],
      comparables: { ...s.comparables, [id]: [] },
    }));
    setProductId(id);
    go('costing');
  };

  const duplicateProduct = () => {
    const id = uid('p');
    setState((s) => ({
      ...s,
      products: [...s.products, { ...structuredClone(product), id, name: `${product.name} (copy)` }],
      comparables: { ...s.comparables, [id]: structuredClone(s.comparables[product.id] || []) },
    }));
    setProductId(id);
  };

  const deleteProduct = () => {
    if (!confirm(`Delete "${product.name}" and its comparables?`)) return;
    setState((s) => {
      const rest = { ...s.comparables };
      delete rest[product.id];
      return { ...s, products: s.products.filter((p) => p.id !== product.id), comparables: rest };
    });
    setProductId(products.find((p) => p.id !== product.id)?.id);
  };

  return (
    <div className="calc">
      <header className="calc-header">
        <div className="brand">
          <h1>Vien Creations</h1>
          <span className="subtitle">Cost, profit & market price calculator</span>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'tab-active' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
        <a className="header-link" href="/">
          Coaster designer →
        </a>
      </header>

      {PRODUCT_TABS.has(tab) && (
        <div className="product-bar">
          <span className="muted small">Product:</span>
          {products.map((p) => (
            <button key={p.id} className={`chip ${p.id === product?.id ? 'chip-active' : ''}`} onClick={() => setProductId(p.id)}>
              {p.name}
            </button>
          ))}
          <button className="chip chip-add" onClick={addProduct}>
            + New product
          </button>
        </div>
      )}

      <main className="calc-main">
        {tab === 'dashboard' && (
          <Dashboard
            products={products}
            settings={settings}
            channels={channels}
            comparables={comparables}
            openProduct={(id, t) => {
              setProductId(id);
              go(t);
            }}
          />
        )}
        {PRODUCT_TABS.has(tab) && !product && (
          <p className="empty">
            No products yet. <button className="link-btn" onClick={addProduct}>Add one</button>.
          </p>
        )}
        {tab === 'costing' && product && (
          <ProductCosting
            key={product.id}
            product={product}
            update={updateProduct}
            settings={settings}
            channels={channels}
            overhead={overhead}
            comparables={comparables}
            onDuplicate={duplicateProduct}
            onDelete={deleteProduct}
          />
        )}
        {tab === 'market' && product && (
          <MarketCheck
            key={product.id}
            product={product}
            settings={settings}
            channels={channels}
            overhead={overhead}
            comparables={comparables}
            setList={setList}
            updateProduct={updateProduct}
          />
        )}
        {tab === 'quote' && <QuoteBuilder products={products} settings={settings} overhead={overhead} />}
        {tab === 'settings' && <SettingsPanel state={state} setState={setState} resetAll={() => setState(defaultState())} />}
      </main>
      <footer className="calc-footer muted small">
        Example figures are placeholders: replace them with your own costs. Market prices are a snapshot from Dutch/Belgian webshops (Dec 2026); refresh them before
        deciding.
      </footer>
    </div>
  );
}
