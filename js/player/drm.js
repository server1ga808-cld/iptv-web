// ─────────────────────────────────────────────────────────────────────────
// ClearKey DRM — auto-extract from HLS / DASH manifests
//
// Providers embed ClearKey data URIs inside manifests:
//   HLS:  #EXT-X-KEY:METHOD=SAMPLE-AES,URI="data:text/plain;base64,..."
//   DASH: <ContentProtection ...><Laurl licenseUrl="data:..."/></...>
//
// The base64 payload decodes to JSON: {"keys":[{"kty":"octet","kid":"...","key":"..."}]}
//
// Returns a `keySystems` object suitable for videojs-contrib-eme, or {} if
// no ClearKey data URI is present.
// ─────────────────────────────────────────────────────────────────────────

export function extractClearKeyHLS(manifestText) {
  if (!manifestText || typeof manifestText !== 'string') return {};

  const lines = manifestText.split(/\r?\n/);
  for (const line of lines) {
    if (!line.startsWith('#EXT-X-KEY')) continue;
    const uriMatch = line.match(/URI="([^"]+)"/);
    if (!uriMatch) continue;
    const uri = uriMatch[1];
    if (!uri.startsWith('data:')) continue;

    const keys = parseClearKeyDataUri(uri);
    if (keys && keys.length > 0) {
      return buildKeySystems(keys);
    }
  }

  return {};
}

export function extractClearKeyDASH(mpdText) {
  if (!mpdText || typeof mpdText !== 'string') return {};

  // Look for licenseUrl="data:..."
  const regex = /licenseUrl="(data:[^"]+)"/g;
  let match;
  while ((match = regex.exec(mpdText)) !== null) {
    const uri = match[1];
    const keys = parseClearKeyDataUri(uri);
    if (keys && keys.length > 0) {
      return buildKeySystems(keys);
    }
  }

  return {};
}

function parseClearKeyDataUri(uri) {
  try {
    const commaIdx = uri.indexOf(',');
    if (commaIdx < 0) return null;

    const meta = uri.slice(0, commaIdx);
    const data = uri.slice(commaIdx + 1);
    const isBase64 = /;base64/i.test(meta);

    let jsonStr;
    if (isBase64) {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      jsonStr = decodeURIComponent(data);
    }

    const obj = JSON.parse(jsonStr);
    if (obj && Array.isArray(obj.keys)) {
      return obj.keys.filter(k => k && typeof k.kid === 'string' && typeof k.key === 'string');
    }
  } catch (err) {
    console.warn('ClearKey data URI parse failed:', err);
  }
  return null;
}

function buildKeySystems(keys) {
  const clearKeys = {};
  for (const k of keys) {
    clearKeys[toBase64Url(k.kid)] = toBase64Url(k.key);
  }
  if (Object.keys(clearKeys).length === 0) return {};

  return {
    'org.w3.clearkey': {
      clearkeys: clearKeys,
    },
  };
}

function toBase64Url(b64) {
  return String(b64).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ─────────────────────────────────────────────────────────────────────────
// Fallback — DRM_KEY_MAP entries are "kid_hex:key_hex"
// ─────────────────────────────────────────────────────────────────────────

export function buildFallbackKeySystems(drmKeyString) {
  const parts = String(drmKeyString).split(':');
  if (parts.length !== 2) return {};

  const kidHex = parts[0].trim();
  const keyHex = parts[1].trim();
  if (!/^[0-9a-fA-F]+$/.test(kidHex) || !/^[0-9a-fA-F]+$/.test(keyHex)) return {};

  const kidB64Url = hexToBase64Url(kidHex);
  const keyB64Url = hexToBase64Url(keyHex);

  return {
    'org.w3.clearkey': {
      clearkeys: {
        [kidB64Url]: keyB64Url,
      },
    },
  };
}

function hexToBase64Url(hex) {
  const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)));
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
