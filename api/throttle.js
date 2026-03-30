/**
 * Host1Top – Server-Side Throttle Endpoint (Vercel Serverless Function)
 * -----------------------------------------------------------------------
 * Route:  /api/throttle   (POST)
 * Called by the client before any form submission / API request.
 *
 * Logic:
 *  • Uses an in-memory Map (reset on cold-start) – suitable for single-region
 *    deployments. For multi-region, swap the store for Upstash Redis or
 *    Vercel KV in 5 lines.
 *  • 60 requests / 60-second window per IP.
 *  • Returns { allowed: true } or { allowed: false, retryAfter: <seconds> }
 *    with HTTP 200 / 429 respectively.
 *  • X-H1T-Session header is logged so server logs can correlate sessions.
 *
 * Fallback (JS disabled):
 *  If the client never calls this endpoint the server still won't process
 *  abusive traffic – the rate-limit check is also wired into .htaccess (Apache)
 *  and vercel.json (Edge) headers.  Forms that need server processing should
 *  call this endpoint first, then bail out on { allowed: false }.
 */

'use strict';

// ─── In-memory rate-limit store ────────────────────────────────────────────────
// Map<ip, { count: number, windowStart: number }>
const store = new Map();

const WINDOW_MS   = 60_000;  // 1-minute sliding window
const MAX_REQUESTS = 60;     // requests per window per IP

/**
 * getClientIp – extract the real IP, respecting Vercel / Cloudflare headers.
 */
function getClientIp(req) {
  return (
    req.headers['cf-connecting-ip'] ||       // Cloudflare
    req.headers['x-real-ip'] ||              // nginx proxy
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    (req.socket && req.socket.remoteAddress) ||
    '0.0.0.0'
  );
}

/**
 * Periodically purge stale entries so the Map doesn't grow unbounded.
 * In serverless this runs opportunistically (not on a timer).
 */
function maybePurge() {
  if (store.size < 1000) return;
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.windowStart > WINDOW_MS) store.delete(key);
  }
}

// ─── Vercel Edge-compatible handler ────────────────────────────────────────────
export default function handler(req, res) {
  // CORS – allow the same origin only
  res.setHeader('Access-Control-Allow-Origin', 'https://host1top.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-H1T-Session');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  maybePurge();

  const ip      = getClientIp(req);
  const session = req.headers['x-h1t-session'] || 'unknown';
  const now     = Date.now();

  let entry = store.get(ip);

  // Start a new window if expired or first visit
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    entry = { count: 0, windowStart: now };
  }

  entry.count++;
  store.set(ip, entry);

  if (entry.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((WINDOW_MS - (now - entry.windowStart)) / 1000);
    res.setHeader('Retry-After', retryAfter);
    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
    res.setHeader('X-RateLimit-Remaining', 0);
    res.setHeader('X-RateLimit-Reset', Math.ceil((entry.windowStart + WINDOW_MS) / 1000));

    console.warn(`[throttle] 429 – ip=${ip} session=${session} count=${entry.count}`);
    return res.status(429).json({
      allowed: false,
      retryAfter,
      message: 'Too many requests. Please wait before trying again.'
    });
  }

  const remaining = MAX_REQUESTS - entry.count;
  res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
  res.setHeader('X-RateLimit-Remaining', remaining);
  res.setHeader('X-RateLimit-Reset', Math.ceil((entry.windowStart + WINDOW_MS) / 1000));

  return res.status(200).json({ allowed: true, remaining });
}
