import { ALL_CATEGORIES, DEFAULT_CATEGORY_ID } from './config.js';
import { state } from './state.js';
import { fetchPlaylist } from './api/playlist.js';
import { initSidebar } from './ui/sidebar.js';
import { initChannelList, showChannelListLoading, showChannelListEmpty, renderNextBatch } from './ui/channel-list.js';
import { showToast } from './ui/toast.js';
import { debounce, renderIcons } from './utils/helpers.js';
import { initPlayer, hideErrorUI } from './player/index.js';
import { loadChannel } from './player/loader.js';

// ─────────────────────────────────────────────────────────────────────────
// Category loading
// ─────────────────────────────────────────────────────────────────────────

async function loadCategory(cat) {
  if (!cat || !cat.url) return;
  if (state.currentCategory && state.currentCategory.id === cat.id) return;

  state.currentCategory = cat;
  state.emit('category:changed', cat);

  const searchInput = document.getElementById('searchBar');
  if (searchInput) searchInput.value = '';
  state.searchQuery = '';

  showChannelListLoading(`Loading ${cat.label}…`);

  try {
    const channels = await fetchPlaylist(cat.url);

    state.channels = channels;
    state.filteredChannels = channels;
    state.displayedChannels = [];
    state.emit('channels:updated');

    if (channels.length === 0) {
      showChannelListEmpty('No channels in this category');
    } else {
      showToast(`Loaded ${channels.length} channels`, 'success', 2000);
    }
  } catch (err) {
    console.error('Playlist load failed:', err);
    state.channels = [];
    state.filteredChannels = [];
    state.displayedChannels = [];
    showChannelListEmpty('Failed to load playlist');
    showToast('Failed to load playlist', 'error');
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Search
// ─────────────────────────────────────────────────────────────────────────

function applySearch(query) {
  const q = (query || '').toLowerCase().trim();
  if (!q) {
    state.filteredChannels = state.channels;
  } else {
    state.filteredChannels = state.channels.filter(ch => {
      if (ch.name && ch.name.toLowerCase().includes(q)) return true;
      if (ch.group && ch.group.toLowerCase().includes(q)) return true;
      return false;
    });
  }
  state.displayedChannels = [];
  renderNextBatch();
}

// ─────────────────────────────────────────────────────────────────────────
// Channel selection
// ─────────────────────────────────────────────────────────────────────────

function onChannelClick(ch) {
  state.currentChannel = ch;
  state.emit('channel:selected', ch);
  loadChannel(ch);
}

// ─────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────

function init() {
  initSidebar();
  initChannelList();

  // Player must be initialized before any loadChannel call
  initPlayer();

  // Search box
  const searchInput = document.getElementById('searchBar');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      state.searchQuery = e.target.value;
      applySearch(e.target.value);
    }, 150));
  }

  // Retry button
  const retryBtn = document.getElementById('errorRetry');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      hideErrorUI();
      if (state.currentChannel) {
        loadChannel(state.currentChannel);
      }
    });
  }

  // Events
  state.on('category:clicked', loadCategory);
  state.on('channel:click', onChannelClick);

  renderIcons();

  // Auto-load default category
  const def = ALL_CATEGORIES.find(c => c.id === DEFAULT_CATEGORY_ID);
  if (def) loadCategory(def);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
