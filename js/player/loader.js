// ─────────────────────────────────────────────────────────────────────────
// Channel loader — orchestrates probe → DRM extract → player.src
//
// Flow:
//   1. Build proxied URL (through Cloudflare Worker)
//   2. Probe manifest for type + ClearKey (HLS/DASH only)
//   3. Fallback to DRM_KEY_MAP if no ClearKey found
//   4. Set player.src with appropriate type + keySystems
//   5. Arm load timeout (25s)
//
// Uses navToken (state.isCurrent) to abort stale loads on rapid channel switch.
// ─────────────────────────────────────────────────────────────────────────

import { state } from '../state.js';
import { buildProxyUrl } from '../api/proxy.js';
import { DRM_KEY_MAP } from '../config.js';
import { detectTypeFromUrl, detectTypeFromContent, typeToMime } from './type.js';
import { extractClearKeyHLS, extractClearKeyDASH, buildFallbackKeySystems } from './drm.js';
import { getPlayer, hideErrorUI, armLoadTimer } from './index.js';
import { showToast } from '../ui/toast.js';

const PROBE_TIMEOUT_MS = 8000;

export async function loadChannel(channel) {
  if (!channel || !channel.url) return;

  const navToken = state.newNav();
  state.currentChannel = channel;
  state.currentUrl = channel.url;
  state.error = null;
  state.isLoading = true;

  // Update title to show loading
  const titleEl = document.getElementById('playingTitle');
  const descEl = document.getElementById('playingDesc');
  if (titleEl) titleEl.textContent = `Loading ${channel.name}…`;
  if (descEl) descEl.textContent = channel.group || 'Live broadcast';

  // Show overlay
  showOverlay(channel.name);

  hideErrorUI();

  // Build proxy URL
  let proxiedUrl;
  try {
    proxiedUrl = buildProxyUrl(channel.url, channel.headers);
  } catch (err) {
    console.error('Proxy URL build failed:', err);
    failChannel(navToken, 'Invalid URL', 'The channel URL could not be processed.');
    return;
  }

  // Detect type from URL first
  let type = detectTypeFromUrl(channel.url);

  // Probe manifest for HLS/DASH/unknown — MP4 skipped (rarely DRM)
  let keySystems = {};
  if (type !== 'mp4') {
    const probe = await probeManifest(proxiedUrl, navToken);
    if (!state.isCurrent(navToken)) return; // aborted

    if (probe) {
      const detected = detectTypeFromContent(probe.contentType, probe.body);
      if (detected !== 'unknown') type = detected;

      if (type === 'hls') {
        keySystems = extractClearKeyHLS(probe.body);
      } else if (type === 'dash') {
        keySystems = extractClearKeyDASH(probe.body);
      }
    }
  }

  if (!state.isCurrent(navToken)) return;

  // Fallback to DRM_KEY_MAP
  if (Object.keys(keySystems).length === 0) {
    const fallbackKey = DRM_KEY_MAP[channel.name.toLowerCase().trim()];
    if (fallbackKey) {
      keySystems = buildFallbackKeySystems(fallbackKey);
    }
  }

  // Final fallback type
  if (type === 'unknown') type = 'hls';

  state.currentType = type;

  // Load into player
  const player = getPlayer();
  if (!player) {
    failChannel(navToken, 'Player not ready', 'Player failed to initialize.');
    return;
  }

  const mimeType = typeToMime(type);
  const srcObj = { src: proxiedUrl, type: mimeType };
  if (Object.keys(keySystems).length > 0) {
    srcObj.keySystems = keySystems;
  }

  try {
    player.src(srcObj);
    player.load();
    const playPromise = player.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(err => {
        // Autoplay blocked — user interaction needed; not a fatal error
        if (err && err.name !== 'NotAllowedError') {
          console.warn('play() rejected:', err);
        }
      });
    }
    armLoadTimer(navToken);
  } catch (err) {
    console.error('player.src() failed:', err);
    failChannel(navToken, 'Playback init failed', String(err && err.message || err));
  }
}

async function probeManifest(url, navToken) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const resp = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!state.isCurrent(navToken)) return null;
    if (!resp.ok) {
      console.warn('Probe non-OK:', resp.status);
      return null;
    }

    const contentType = resp.headers.get('content-type') || '';
    const body = await resp.text();
    return { contentType, body };
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.warn('Probe failed:', err);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function showOverlay(name) {
  const overlay = document.getElementById('playerOverlay');
  const nameEl = document.getElementById('channelNameOverlay');
  if (overlay) overlay.classList.remove('hidden');
  if (nameEl) nameEl.textContent = name;
}

function failChannel(navToken, title, desc) {
  if (!state.isCurrent(navToken)) return;
  state.error = { title, desc };
  state.isLoading = false;

  const card = document.getElementById('errorCard');
  const titleEl = document.getElementById('errorTitle');
  const descEl = document.getElementById('errorDesc');
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  if (card) card.classList.remove('hidden');

  showToast(desc, 'error');
}
