const eur = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const num1 = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

export function money(v) {
  if (v === Infinity) return '∞';
  if (!Number.isFinite(v)) return '–';
  return eur.format(Math.abs(v) < 0.005 ? 0 : v);
}

export function pct(v, digits = 1) {
  if (!Number.isFinite(v)) return '–';
  return `${v.toFixed(digits).replace('.', ',')}%`;
}

export function number(v) {
  if (v === Infinity) return '∞';
  if (!Number.isFinite(v)) return '–';
  return num1.format(v);
}

/** Accepts Dutch ("12,50") and English ("12.50") decimal input. */
export function parseDecimal(text) {
  if (typeof text === 'number') return text;
  const cleaned = String(text).trim().replace(/\s/g, '').replace(/€/g, '');
  if (cleaned === '') return NaN;
  // "1.234,56" -> "1234.56"; "12,5" -> "12.5"
  const normalised = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned;
  return Number(normalised);
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}
