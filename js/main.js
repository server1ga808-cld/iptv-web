import { ALL_CATEGORIES, DEFAULT_CATEGORY_ID } from './config.js';
import { state } from './state.js';
import { fetchPlaylist } from './api/playlist.js';
import { initSidebar } from './ui/sidebar.js';
import { initChannelList, showChannelListLoading, showChannelListEmpty, renderNextBatch } from './ui/channel-list.js';
import { showToast } from './ui/toast.js';
import { debounce, renderIcons } from './utils/helpers.js';

// ─────────────────────────────────────────────────────────────────────────
// Category loading
// ─────────────────────────────────────────────────────────────────────────

async function loadCategory(cat) {
  if (!cat || !cat.url) return;
  if (state.currentCategory && state.currentCategory.id === cat.id) return;

  state.currentCategory = cat;
  state.emit('category:changed', cat);

  // Reset search
  const searchInput = document.getElementById('searchBar');
  if (searchInput) searchInput.value = '';
  state.searchQuery = '';

  // Loading state
  showChannelListLoading(`Loading ${cat.label}…`);

  try {
    const channels = await fetchPlaylist(cat.url);

    state.channels = channels;
    state.filteredChannels = channels;
    state.displayedChannels = [];
    state.currentChannel = null;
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
// Channel selection (Phase C will hook into channel:selected)
// ─────────────────────────────────────────────────────────────────────────

function onChannelClick(ch) {
  state.currentChannel = ch;
  state.emit('channel:selected', ch);

  // Update info panel
  const titleEl = document.getElementById('playingTitle');
  const descEl = document.getElementById('playingDesc');
  if (titleEl) titleEl.textContent = ch.name;
  if (descEl) descEl.textContent = ch.group || 'Live broadcast';
}

// ─────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────

function init() {
  // Sidebar
  initSidebar();

  // Channel list (event subscriptions)
  initChannelList();

  // Search
  const searchInput = document.getElementById('searchBar');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      state.searchQuery = e.target.value;
      applySearch(e.target.value);
    }, 150));
  }

  // Category click → load playlist
  state.on('category:clicked', loadCategory);

  // Channel click
  state.on('channel:click', onChannelClick);

  // Render Lucide icons after initial DOM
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
