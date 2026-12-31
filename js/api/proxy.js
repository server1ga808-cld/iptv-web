// ─────────────────────────────────────────────────────────────────────────
// Proxy URL builder — encodes the original stream URL + custom headers into
// the query string expected by our Cloudflare Worker proxy.
//
// Worker expects:
//   GET /proxy?u=<base64url(originalUrl)>&h=<base64url(JSON headers)>
// ─────────────────────────────────────────────────────────────────────────

import { PROXY_BASE } from '../config.js';

/** base64url-encode a string (UTF-8 safe). No padding. */
export function base64UrlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url-decode a string. */
export function base64UrlDecode(input) {
  let s = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4;
  if (pad === 2) s += '==';
  else if (pad === 3) s += '=';
  else if (pad === 1) throw new Error('Invalid base64url');

  const binary = atob(s);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Build a proxy URL for `originalUrl`.
 * `headers` is an optional object like { Referer, 'User-Agent', Origin }.
 * Empty/undefined headers are omitted.
 */
export function buildProxyUrl(originalUrl, headers) {
  const encodedUrl = base64UrlEncode(originalUrl);
  let url = `${PROXY_BASE}?u=${encodedUrl}`;

  if (headers && typeof headers === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(headers)) {
      if (typeof v === 'string' && v.length > 0) cleaned[k] = v;
    }
    if (Object.keys(cleaned).length > 0) {
      url += `&h=${base64UrlEncode(JSON.stringify(cleaned))}`;
    }
  }

  return url;
}
