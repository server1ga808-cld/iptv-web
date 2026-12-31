// ─────────────────────────────────────────────────────────────────────────
// State: lightweight global state with pub/sub
// ─────────────────────────────────────────────────────────────────────────

class AppState {
  constructor() {
    this._listeners = new Map();

    // Channel data
    this.channels = [];            // All channels parsed from current playlist
    this.filteredChannels = [];    // Channels after search filter
    this.displayedChannels = [];   // Channels currently shown in the grid

    // Current selection
    this.currentCategory = null;   // { id, label, url } or null
    this.currentChannel = null;    // { name, url, logo, group } or null

    // Player state
    this.currentUrl = '';          // Original (un-proxied) URL of the active stream
    this.currentType = '';         // 'hls' | 'dash' | 'mp4' | ''
    this.currentHeaders = {};      // Custom headers to send upstream via proxy
    this.navToken = 0;             // Incremented on each channel switch — stale callbacks check this
    this.isLoading = false;
    this.error = null;             // { title, desc } or null

    // Search
    this.searchQuery = '';
  }

  /** Subscribe to an event. Returns an unsubscribe function. */
  on(event, fn) {
    if (!this._listeners.has(event)) this._listeners.set(event, []);
    this._listeners.get(event).push(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const list = this._listeners.get(event);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }

  emit(event, data) {
    const list = this._listeners.get(event);
    if (!list) return;
    for (const fn of list) {
      try { fn(data); }
      catch (err) { console.error('State listener error:', event, err); }
    }
  }

  /** Increment and return the new navigation token. */
  newNav() {
    this.navToken++;
    return this.navToken;
  }

  /** True if `token` is still the current navigation token. */
  isCurrent(token) {
    return token === this.navToken;
  }
}

export const state = new AppState();
