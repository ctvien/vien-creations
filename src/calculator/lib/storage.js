import { useEffect, useState } from 'react';
import { DEFAULT_CHANNELS, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../data/defaults';
import { MARKET_SEED } from '../data/marketSeed';

const STORAGE_KEY = 'vien-calculator-v1';

export function defaultState() {
  return structuredClone({
    settings: DEFAULT_SETTINGS,
    channels: DEFAULT_CHANNELS,
    products: DEFAULT_PRODUCTS,
    comparables: MARKET_SEED,
  });
}

/** Fill in anything missing from older saved data or a partial import. */
export function normaliseState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    settings: { ...base.settings, ...(raw.settings || {}) },
    channels: Array.isArray(raw.channels) && raw.channels.length ? raw.channels : base.channels,
    products: Array.isArray(raw.products) ? raw.products : base.products,
    comparables: raw.comparables && typeof raw.comparables === 'object' ? raw.comparables : base.comparables,
  };
}

function load() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? normaliseState(JSON.parse(text)) : defaultState();
  } catch {
    return defaultState();
  }
}

/** App state, saved to this browser's localStorage on every change. */
export function usePersistentState() {
  const [state, setState] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or disabled (private mode): the app keeps working in memory.
    }
  }, [state]);
  return [state, setState];
}

export function downloadFile(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Semicolon CSV (opens correctly in Dutch Excel). */
export function toCsv(rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + rows.map((r) => r.map(esc).join(';')).join('\n');
}
