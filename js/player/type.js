// ─────────────────────────────────────────────────────────────────────────
// Stream type detection — HLS / DASH / MP4
// ─────────────────────────────────────────────────────────────────────────

export function detectTypeFromUrl(url) {
  if (!url) return 'unknown';
  const clean = String(url).toLowerCase().split('?')[0].split('#')[0];
  if (clean.endsWith('.m3u8') || clean.endsWith('.m3u')) return 'hls';
  if (clean.endsWith('.mpd')) return 'dash';
  if (clean.endsWith('.mp4') || clean.endsWith('.m4v') || clean.endsWith('.webm')) return 'mp4';
  return 'unknown';
}

export function detectTypeFromContent(contentType, body) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('mpegurl') || ct.includes('vnd.apple.mpegurl')) return 'hls';
  if (ct.includes('dash+xml')) return 'dash';
  if (ct.startsWith('video/')) return 'mp4';

  if (typeof body === 'string') {
    const head = body.slice(0, 256).trimStart();
    if (head.startsWith('#EXTM3U')) return 'hls';
    if (head.startsWith('<?xml') || /<MPD[\s>]/i.test(head)) return 'dash';
  }

  return 'unknown';
}

export function typeToMime(type) {
  if (type === 'hls') return 'application/x-mpegURL';
  if (type === 'dash') return 'application/dash+xml';
  if (type === 'mp4') return 'video/mp4';
  return 'application/x-mpegURL';
}
