import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractFromHtml, isPublicAddress, parsePrice } from './priceExtractor.js';

test('parsePrice handles Dutch and English formats', () => {
  assert.equal(parsePrice('€ 12,95'), 12.95);
  assert.equal(parsePrice('1.234,50'), 1234.5);
  assert.equal(parsePrice('1,234.50'), 1234.5);
  assert.equal(parsePrice(19.99), 19.99);
  assert.equal(parsePrice('gratis'), null);
});

test('reads JSON-LD Product offers, including @graph', () => {
  const html = `<html><head><meta property="og:site_name" content="Shop">
  <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebPage"},
  {"@type":"Product","name":"Snijplank &amp; naam","offers":{"@type":"Offer","price":"27.99","priceCurrency":"EUR"}}]}</script>
  </head></html>`;
  const r = extractFromHtml(html);
  assert.equal(r.price, 27.99);
  assert.equal(r.currency, 'EUR');
  assert.equal(r.title, 'Snijplank & naam');
  assert.equal(r.seller, 'Shop');
});

test('falls back to meta tags and microdata', () => {
  assert.equal(extractFromHtml('<meta property="product:price:amount" content="14,95">').price, 14.95);
  assert.equal(extractFromHtml('<span itemprop="price" content="9.50">').price, 9.5);
  assert.equal(extractFromHtml('<p>no price</p>').price, null);
});

test('SSRF guard rejects private and loopback addresses', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  assert.equal(isPublicAddress('93.184.216.34'), true);
});
