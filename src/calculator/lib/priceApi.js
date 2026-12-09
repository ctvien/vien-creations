// Client for the backend price reader (server/src/routes/market.js).
// Browsers can't read other shops' pages directly (CORS), so the backend
// fetches the page and extracts the price from its structured data.

export async function fetchPrice(url) {
  let res;
  try {
    res = await fetch('/api/market/fetch-price', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch {
    const err = new Error('Could not reach the backend. Start it with "npm run dev" in /server to read prices from web pages.');
    err.offline = true;
    throw err;
  }
  let body = {};
  try {
    body = await res.json();
  } catch {
    // Vite answers 404/500 HTML when the backend isn't running behind the proxy.
    const err = new Error('The price reader backend is not running. Start it with "npm run dev" in /server.');
    err.offline = true;
    throw err;
  }
  if (!res.ok) throw new Error(body.error || `Price lookup failed (${res.status})`);
  return body;
}
