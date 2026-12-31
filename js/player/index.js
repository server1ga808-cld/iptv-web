// ─────────────────────────────────────────────────────────────────────────
// Video.js instance + events + error handling
// ─────────────────────────────────────────────────────────────────────────

import { state } from '../state.js';
import { showToast } from '../ui/toast.js';

let playerInstance = null;
let loadTimeoutTimer = null;
const LOAD_TIMEOUT_MS = 25000;

export function initPlayer() {
  if (playerInstance) return playerInstance;

  playerInstance = videojs('my-player', {
    controls: true,
    autoplay: true,
    preload: 'auto',
    fluid: false,
    responsive: true,
    playbackRates: [1],
    html5: {
      vhs: {
        overrideNative: true,
        fastQualityChange: true,
        customBackBufferLength: 60,
      },
    },
  });

  if (typeof playerInstance.eme === 'function') {
    playerInstance.eme();
  }

  playerInstance.on('error', handlePlayerError);
  playerInstance.on('loadedmetadata', handleLoadedMetadata);
  playerInstance.on('playing', handlePlaying);
  playerInstance.on('waiting', handleWaiting);

  return playerInstance;
}

export function getPlayer() {
  return playerInstance;
}

export function hideErrorUI() {
  const card = document.getElementById('errorCard');
  if (card) card.classList.add('hidden');
  state.error = null;
}

function clearLoadTimer() {
  if (loadTimeoutTimer) {
    clearTimeout(loadTimeoutTimer);
    loadTimeoutTimer = null;
  }
}

export function armLoadTimer(navToken) {
  clearLoadTimer();
  loadTimeoutTimer = setTimeout(() => {
    loadTimeoutTimer = null;
    if (!state.isCurrent(navToken)) return;
    if (state.error) return;
    // Only fire if we're still loading (no playing event yet)
    if (state.isLoading) {
      const err = { title: 'Load timeout', desc: 'The stream did not start within 25 seconds.' };
      state.error = err;
      state.isLoading = false;
      showErrorUI(err.title, err.desc);
    }
  }, LOAD_TIMEOUT_MS);
}

function handleLoadedMetadata() {
  clearLoadTimer();
  state.isLoading = false;
  hideErrorUI();
}

function handlePlaying() {
  clearLoadTimer();
  state.isLoading = false;
  hideErrorUI();

  // Update title: remove "Loading…" prefix if present
  const titleEl = document.getElementById('playingTitle');
  if (titleEl && state.currentChannel) {
    titleEl.textContent = state.currentChannel.name;
  }
}

function handleWaiting() {
  // Buffering — Video.js shows its own spinner
}

function handlePlayerError() {
  if (!playerInstance) return;
  const err = playerInstance.error();
  if (!err) return;

  clearLoadTimer();
  console.error('Player error:', err);

  const { title, desc } = categorizeError(err);
  state.error = { title, desc };
  state.isLoading = false;

  showErrorUI(title, desc);
  showToast(desc, 'error');
}

function categorizeError(err) {
  const code = err.code;
  const message = String(err.message || '').toLowerCase();

  if (code === 1) {
    return { title: 'Playback aborted', desc: 'The stream was aborted before it could play.' };
  }

  if (code === 2 || message.includes('network')) {
    return {
      title: 'Network error',
      desc: 'Could not reach the stream. The channel may be offline or blocked.',
    };
  }

  if (code === 3 || message.includes('decode') || message.includes('codec')) {
    return {
      title: 'Codec not supported',
      desc: 'Your browser cannot decode this stream. Try another channel or browser.',
    };
  }

  if (message.includes('drm') || message.includes('key') || message.includes('eme')) {
    return {
      title: 'DRM error',
      desc: 'This channel needs DRM that is not available in your browser.',
    };
  }

  if (code === 4 || message.includes('not supported') || message.includes('source')) {
    return {
      title: 'Cannot play stream',
      desc: 'The stream is offline, blocked, or in an unsupported format.',
    };
  }

  return {
    title: 'Playback error',
    desc: err.message || 'An unknown error occurred.',
  };
}

function showErrorUI(title, desc) {
  const card = document.getElementById('errorCard');
  const titleEl = document.getElementById('errorTitle');
  const descEl = document.getElementById('errorDesc');

  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  if (card) card.classList.remove('hidden');
}
