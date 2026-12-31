// ─────────────────────────────────────────────────────────────────────────
// Config: constants used across the app
// ─────────────────────────────────────────────────────────────────────────

// Your personal Cloudflare Worker proxy
export const PROXY_BASE = 'https://iptv-proxy-1.server1ga808.workers.dev/proxy';

// iptv-org playlist base URL
export const IPTV_ORG_BASE = 'https://iptv-org.github.io/iptv';

// Pagination
export const ITEMS_PER_PAGE = 100;

// Maximum channels to keep in memory per playlist (protects low-end devices)
export const MAX_CHANNELS = 5000;

// Default category to load on first visit
export const DEFAULT_CATEGORY_ID = 'in';

// Fallback ClearKey map — used only when manifest auto-extract fails.
// Keys are hex KID:KEY pairs, as before. Existing entries preserved.
export const DRM_KEY_MAP = {
  'discovery channel (india)':          '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'discovery channel (india) hd':       '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'discovery kids':                     '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'discovery science (india)':          '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'discovery turbo (india)':            '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'investigation discovery (india)':    '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
  'investigation discovery (india) hd': '5458f45efedb4d6f8aa6ac76c85b621b:dbf8a0a306a64525ba3012fd225370c0',
};

// Fallback channel logo (inline SVG — TV icon)
export const FALLBACK_LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ' +
    'stroke="#6b7280" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="2" y="7" width="20" height="15" rx="2"/>' +
    '<polyline points="17 2 12 7 7 2"/>' +
    '</svg>'
  );

// ─────────────────────────────────────────────────────────────────────────
// Categories
// ─────────────────────────────────────────────────────────────────────────

// The 14 compulsory categories — shown first, in this exact order.
export const COMPULSORY_CATEGORIES = [
  { id: 'in',            label: 'India TV & News',  icon: 'flag',         url: 'countries/in.m3u' },
  { id: 'news',          label: 'World News',       icon: 'newspaper',    url: 'categories/news.m3u' },
  { id: 'sports',        label: 'Live Sports',      icon: 'trophy',       url: 'categories/sports.m3u' },
  { id: 'movies',        label: 'Movies & Cinema',  icon: 'film',         url: 'categories/movies.m3u' },
  { id: 'music',         label: 'Music',            icon: 'music',        url: 'categories/music.m3u' },
  { id: 'kids',          label: 'Kids & Animation', icon: 'smile',        url: 'categories/kids.m3u' },
  { id: 'documentary',   label: 'Documentary',      icon: 'book-open',    url: 'categories/documentary.m3u' },
  { id: 'entertainment', label: 'Entertainment',    icon: 'clapperboard', url: 'categories/entertainment.m3u' },
  { id: 'comedy',        label: 'Comedy',           icon: 'laugh',        url: 'categories/comedy.m3u' },
  { id: 'lifestyle',     label: 'Lifestyle',        icon: 'leaf',         url: 'categories/lifestyle.m3u' },
  { id: 'religious',     label: 'Religious',        icon: 'sun',          url: 'categories/religious.m3u' },
  { id: 'us',            label: 'USA Free Streams', icon: 'flag',         url: 'countries/us.m3u' },
  { id: 'uk',            label: 'UK Freeview',      icon: 'flag',         url: 'countries/uk.m3u' },
  { id: 'global',        label: 'Global Index',     icon: 'globe',        url: 'index.m3u' },
];

// The 17 additional iptv-org categories — shown after the compulsory ones.
export const ADDITIONAL_CATEGORIES = [
  { id: 'animation',   label: 'Animation',   icon: 'clapperboard',  url: 'categories/animation.m3u' },
  { id: 'auto',        label: 'Auto',        icon: 'car',           url: 'categories/auto.m3u' },
  { id: 'business',    label: 'Business',    icon: 'briefcase',     url: 'categories/business.m3u' },
  { id: 'classic',     label: 'Classic',     icon: 'star',          url: 'categories/classic.m3u' },
  { id: 'cooking',     label: 'Cooking',     icon: 'chef-hat',      url: 'categories/cooking.m3u' },
  { id: 'culture',     label: 'Culture',     icon: 'palette',       url: 'categories/culture.m3u' },
  { id: 'education',   label: 'Education',   icon: 'graduation-cap', url: 'categories/education.m3u' },
  { id: 'family',      label: 'Family',      icon: 'users',         url: 'categories/family.m3u' },
  { id: 'general',     label: 'General',     icon: 'tv',            url: 'categories/general.m3u' },
  { id: 'legislative', label: 'Legislative', icon: 'landmark',      url: 'categories/legislative.m3u' },
  { id: 'outdoor',     label: 'Outdoor',     icon: 'mountain',      url: 'categories/outdoor.m3u' },
  { id: 'relax',       label: 'Relax',       icon: 'waves',         url: 'categories/relax.m3u' },
  { id: 'science',     label: 'Science',     icon: 'flask-conical', url: 'categories/science.m3u' },
  { id: 'series',      label: 'Series',      icon: 'list-video',    url: 'categories/series.m3u' },
  { id: 'shop',        label: 'Shop',        icon: 'shopping-bag',  url: 'categories/shop.m3u' },
  { id: 'travel',      label: 'Travel',      icon: 'plane',         url: 'categories/travel.m3u' },
  { id: 'weather',     label: 'Weather',     icon: 'cloud-sun',     url: 'categories/weather.m3u' },
];

// Full list
export const ALL_CATEGORIES = [...COMPULSORY_CATEGORIES, ...ADDITIONAL_CATEGORIES];
