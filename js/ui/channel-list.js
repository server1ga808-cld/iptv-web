// ─────────────────────────────────────────────────────────────────────────
// Channel grid — paginated rendering + active state + loading / empty states
// ─────────────────────────────────────────────────────────────────────────

import { state } from '../state.js';
import { ITEMS_PER_PAGE, FALLBACK_LOGO } from '../config.js';
import { renderIcons } from '../utils/helpers.js';

let loadMoreBtn = null;

export function initChannelList() {
  loadMoreBtn = document.getElementById('loadMoreBtn');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', renderNextBatch);
  }

  state.on('channels:updated', () => {
    state.displayedChannels = [];
    renderNextBatch();
  });

  state.on('channel:selected', (ch) => {
    highlightChannel(ch);
  });
}

export function showChannelListLoading(message) {
  const list = document.getElementById('channelList');
  if (!list) return;
  list.innerHTML = `
    <div class="loading">
      <div class="spinner" aria-hidden="true"></div>
      <div>${escapeText(message || 'Loading channels…')}</div>
    </div>`;
  if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
  updateCount();
}

export function showChannelListEmpty(message) {
  const list = document.getElementById('channelList');
  if (!list) return;
  list.innerHTML = `
    <div class="empty-state">
      <i data-lucide="tv" class="empty-icon" aria-hidden="true"></i>
      <div>${escapeText(message || 'No channels')}</div>
    </div>`;
  renderIcons();
  if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
  updateCount();
}

export function renderNextBatch() {
  const list = document.getElementById('channelList');
  if (!list) return;

  if (state.displayedChannels.length === 0) {
    list.innerHTML = '';
  }

  const start = state.displayedChannels.length;
  const end = Math.min(start + ITEMS_PER_PAGE, state.filteredChannels.length);
  const batch = state.filteredChannels.slice(start, end);

  if (batch.length === 0 && state.displayedChannels.length === 0) {
    showChannelListEmpty('No channels found');
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const ch of batch) {
    state.displayedChannels.push(ch);
    fragment.appendChild(createChannelCard(ch));
  }
  list.appendChild(fragment);

  updateCount();
  updateLoadMoreBtn();
}

function createChannelCard(ch) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'channel-card';
  card.dataset.url = ch.url;

  if (state.currentChannel && state.currentChannel.url === ch.url) {
    card.classList.add('active');
  }

  const logo = document.createElement('img');
  logo.className = 'channel-logo';
  logo.src = ch.logo || FALLBACK_LOGO;
  logo.alt = '';
  logo.loading = 'lazy';
  logo.decoding = 'async';
  logo.referrerPolicy = 'no-referrer';
  logo.addEventListener('error', () => {
    if (logo.src !== FALLBACK_LOGO) logo.src = FALLBACK_LOGO;
  });

  const name = document.createElement('div');
  name.className = 'channel-name';
  name.textContent = ch.name;
  name.title = ch.name;

  card.appendChild(logo);
  card.appendChild(name);

  card.addEventListener('click', () => {
    state.emit('channel:click', ch);
  });

  return card;
}

function highlightChannel(ch) {
  const list = document.getElementById('channelList');
  if (!list) return;
  list.querySelectorAll('.channel-card').forEach(el => {
    el.classList.toggle('active', el.dataset.url === ch.url);
  });
}

function updateCount() {
  const el = document.getElementById('channelCount');
  if (!el) return;
  const shown = state.displayedChannels.length;
  const total = state.filteredChannels.length;
  el.textContent = shown < total ? `${shown}/${total}` : String(total);
}

function updateLoadMoreBtn() {
  if (!loadMoreBtn) return;
  const hasMore = state.displayedChannels.length < state.filteredChannels.length;
  loadMoreBtn.classList.toggle('hidden', !hasMore);
}

function escapeText(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
