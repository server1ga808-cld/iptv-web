// ─────────────────────────────────────────────────────────────────────────
// Fetch + parse M3U playlists from iptv-org
// ─────────────────────────────────────────────────────────────────────────

import { IPTV_ORG_BASE, MAX_CHANNELS } from '../config.js';

const FETCH_TIMEOUT_MS = 30000;

/**
 * Fetch the M3U for a given category URL (relative to IPTV_ORG_BASE)
 * and return the parsed channel array.
 */
export async function fetchPlaylist(categoryUrl) {
  const url = `${IPTV_ORG_BASE}/${categoryUrl}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let resp;
  try {
    resp = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!resp.ok) {
    throw new Error(`Playlist fetch failed: ${resp.status}`);
  }

  const text = await resp.text();
  return parseM3U(text);
}

// ─────────────────────────────────────────────────────────────────────────
// M3U parser
// ─────────────────────────────────────────────────────────────────────────

/**
 * Parse an M3U playlist into an array of channel objects:
 *   { name, url, logo, group, tvgId, headers }
 *
 * Handles:
 *   - #EXTINF: attributes (tvg-logo, tvg-id, group-title)
 *   - #EXTVLCOPT:http-user-agent / http-referrer / http-origin  → headers
 *   - #EXTGRP: fallback group name
 *   - Duplicate URLs (deduped by URL string)
 *   - Hard cap at MAX_CHANNELS to protect low-end devices
 */
export function parseM3U(text) {
  const lines = text.split(/\r?\n/);
  const channels = [];
  const seenUrls = new Set();

  let current = null;
  let pendingHeaders = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // ── Channel metadata ──
    if (line.startsWith('#EXTINF:')) {
      current = parseExtInf(line);
      pendingHeaders = null;
      continue;
    }

    // ── VLC options → headers ──
    if (line.startsWith('#EXTVLCOPT:')) {
      const opt = line.substring('#EXTVLCOPT:'.length);
      const eqIdx = opt.indexOf('=');
      if (eqIdx > 0) {
        const key = opt.substring(0, eqIdx).trim().toLowerCase();
        const value = opt.substring(eqIdx + 1).trim();
        if (value) {
          if (!pendingHeaders) pendingHeaders = {};
          if (key === 'http-user-agent') pendingHeaders['User-Agent'] = value;
          else if (key === 'http-referrer') pendingHeaders['Referer'] = value;
          else if (key === 'http-origin') pendingHeaders['Origin'] = value;
        }
      }
      continue;
    }

    // ── Alternative group directive ──
    if (line.startsWith('#EXTGRP:')) {
      if (current && !current.group) {
        current.group = line.substring('#EXTGRP:'.length).trim();
      }
      continue;
    }

    // Other # directives → ignore
    if (line.startsWith('#')) continue;

    // ── URL line ──
    if (current && /^https?:\/\//i.test(line)) {
      if (seenUrls.has(line)) {
        current = null;
        pendingHeaders = null;
        continue;
      }
      seenUrls.add(line);

      current.url = line;
      if (pendingHeaders) current.headers = pendingHeaders;

      channels.push(current);
      current = null;
      pendingHeaders = null;

      if (channels.length >= MAX_CHANNELS) break;
    }
  }

  return channels;
}

function parseExtInf(line) {
  const channel = {
    name: '',
    url: '',
    logo: '',
    group: '',
    tvgId: '',
    headers: null,
  };

  const logoMatch = line.match(/tvg-logo="([^"]*)"/);
  if (logoMatch) channel.logo = logoMatch[1];

  const idMatch = line.match(/tvg-id="([^"]*)"/);
  if (idMatch) channel.tvgId = idMatch[1];

  const groupMatch = line.match(/group-title="([^"]*)"/);
  if (groupMatch) channel.group = groupMatch[1];

  const commaIdx = line.lastIndexOf(',');
  if (commaIdx >= 0) {
    channel.name = line.substring(commaIdx + 1).trim();
  }
  if (!channel.name) channel.name = 'Unknown';

  return channel;
}
