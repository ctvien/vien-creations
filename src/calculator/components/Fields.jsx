import { useEffect, useState } from 'react';
import { parseDecimal } from '../lib/format';

/**
 * Number input that accepts Dutch decimal commas and lets you type freely
 * ("12," mid-typing) without the value jumping around. Commits numbers only.
 */
export function NumField({ label, value, onChange, prefix, suffix, step = 'any', min, hint, compact }) {
  const [text, setText] = useState(formatForInput(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(formatForInput(value));
  }, [value, focused]);

  const input = (
    <span className="num-input">
      {prefix && <span className="affix">{prefix}</span>}
      <input
        type="text"
        inputMode="decimal"
        value={text}
        step={step}
        aria-label={compact ? label : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setText(formatForInput(value));
        }}
        onChange={(e) => {
          setText(e.target.value);
          const parsed = parseDecimal(e.target.value);
          if (Number.isFinite(parsed)) onChange(min != null ? Math.max(min, parsed) : parsed);
        }}
      />
      {suffix && <span className="affix">{suffix}</span>}
    </span>
  );

  if (compact) return input;
  return (
    <label className="cfield">
      <span className="cfield-label">{label}</span>
      {input}
      {hint && <span className="cfield-hint">{hint}</span>}
    </label>
  );
}

function formatForInput(v) {
  if (v === '' || v == null || !Number.isFinite(Number(v))) return '';
  return String(Math.round(Number(v) * 10000) / 10000).replace('.', ',');
}

export function TextField({ label, value, onChange, placeholder, hint }) {
  return (
    <label className="cfield">
      <span className="cfield-label">{label}</span>
      <input type="text" value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="cfield-hint">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, value, onChange, options }) {
  return (
    <label className="cfield">
      <span className="cfield-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="ctoggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="cfield-hint">{hint}</span>}
      </span>
    </label>
  );
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className={`stat ${tone ? `stat-${tone}` : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

/** Status pill: icon + label, never colour alone. */
export function StatusPill({ level, children }) {
  const icon = { good: '✓', warning: '!', serious: '▲', critical: '✕', unknown: '?' }[level] || '•';
  return (
    <span className={`pill pill-${level}`}>
      <span aria-hidden="true">{icon}</span> {children}
    </span>
  );
}
