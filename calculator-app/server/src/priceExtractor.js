// Reads a product price from a public web shop page.
//
// Most shops (Shopify, WooCommerce, bol.com, Etsy, Lightspeed…) publish
// schema.org Product data as JSON-LD for Google Shopping; that is the most
// reliable source. Fallbacks: Open Graph / product meta tags and itemprop.

import dns from 'node:dns/promises';
import net from 'node:net';

const MAX_BYTES = 3 * 1024 * 1024;
const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 4;

export class PriceFetchError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Blocks loopback, private, link-local and other non-public addresses (SSRF guard). */
export function isPublicAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a >= 224) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === '::1' || v === '::') return false;
    if (v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80')) return false;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    return true;
  }
  return false;
}

async function assertPublicUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new PriceFetchError('That is not a valid URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new PriceFetchError('Only http(s) links are supported.');
  if (url.username || url.password) throw new PriceFetchError('Links with credentials are not supported.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => []);
  if (!addresses.length) throw new PriceFetchError(`Could not find the website ${host}.`, 502);
  if (!addresses.every((a) => isPublicAddress(a.address))) throw new PriceFetchError('That address is not a public website.');
  return url;
}

async function fetchHtml(rawUrl) {
  let url = await assertPublicUrl(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res;
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PriceCheck/1.0)',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'nl-NL,nl;q=0.9,en;q=0.8',
        },
      });
    } catch (e) {
      clearTimeout(timer);
      throw new PriceFetchError(e.name === 'AbortError' ? 'The website took too long to answer.' : 'Could not load the page.', 502);
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      clearTimeout(timer);
      url = await assertPublicUrl(new URL(res.headers.get('location'), url).toString());
      continue;
    }
    if (!res.ok) {
      clearTimeout(timer);
      throw new PriceFetchError(`The website answered with status ${res.status} (it may block automated visits).`, 502);
    }
    const reader = res.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BYTES) break;
        chunks.push(value);
      }
    } finally {
      clearTimeout(timer);
      reader.cancel().catch(() => {});
    }
    return { html: Buffer.concat(chunks).toString('utf8'), finalUrl: url.toString() };
  }
  throw new PriceFetchError('Too many redirects.', 502);
}

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&euro;/g, '€')
    .replace(/&nbsp;/g, ' ')
    .trim();

/** "1.234,56" / "1,234.56" / "12,95" / 12.95 -> number */
export function parsePrice(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (v == null) return null;
  let s = String(v).replace(/[^\d.,]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function walkJsonLd(node, found) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((n) => walkJsonLd(n, found));
    return;
  }
  const type = [].concat(node['@type'] || []).map(String);
  if (type.some((t) => /Product|ProductGroup/i.test(t))) found.products.push(node);
  if (type.some((t) => /Offer/i.test(t))) found.offers.push(node);
  for (const key of ['@graph', 'mainEntity', 'itemListElement', 'item', 'hasVariant']) {
    if (node[key]) walkJsonLd(node[key], found);
  }
}

function offerPrice(offers) {
  for (const o of [].concat(offers || [])) {
    if (!o) continue;
    const price = parsePrice(o.price ?? o.lowPrice ?? o.priceSpecification?.price);
    if (price != null) return { price, currency: o.priceCurrency || o.priceSpecification?.priceCurrency || null };
  }
  return null;
}

export function extractFromHtml(html) {
  const title =
    decode(html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1] || '') ||
    decode(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '');
  const seller = decode(html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)/i)?.[1] || '');

  // 1. JSON-LD
  const found = { products: [], offers: [] };
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walkJsonLd(JSON.parse(m[1].trim()), found);
    } catch {
      // Malformed JSON-LD is common; ignore that block.
    }
  }
  for (const p of found.products) {
    const hit = offerPrice(p.offers) || offerPrice(p.hasVariant?.flatMap?.((v) => v.offers || []));
    if (hit) return { title: decode(String(p.name || title)), seller, ...hit, source: 'structured data' };
  }
  const loose = offerPrice(found.offers);
  if (loose) return { title, seller, ...loose, source: 'structured data' };

  // 2. Meta tags
  const meta = (name) =>
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)`, 'i'))?.[1] ||
    html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, 'i'))?.[1];
  const metaPrice = parsePrice(meta('product:price:amount') || meta('og:price:amount'));
  if (metaPrice != null) {
    return { title, seller, price: metaPrice, currency: meta('product:price:currency') || meta('og:price:currency') || null, source: 'meta tags' };
  }

  // 3. Microdata
  const itemprop = html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)/i)?.[1];
  const microPrice = parsePrice(itemprop);
  if (microPrice != null) return { title, seller, price: microPrice, currency: null, source: 'microdata' };

  return { title, seller, price: null, currency: null, source: null };
}

export async function fetchProductPrice(url) {
  const { html, finalUrl } = await fetchHtml(url);
  const result = extractFromHtml(html);
  if (result.currency && result.currency.toUpperCase() !== 'EUR') {
    result.warning = `Price is in ${result.currency}, not EUR.`;
  }
  return { ...result, url: finalUrl };
}
