// Privacy & sanitization helpers shared across Node and browser parsers.
// Only allowlisted non-PII fields are ever emitted; this module also guards URLs and scans outputs.

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

export function safeInstagramUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    const host = u.hostname.toLowerCase();
    if (
      host === 'www.instagram.com' ||
      host === 'instagram.com' ||
      host === 'www.threads.com' ||
      host === 'threads.com' ||
      host === 'www.threads.net' ||
      host === 'threads.net'
    ) {
      return `https://${host}${u.pathname}`;
    }
    return '';
  } catch {
    return '';
  }
}

export function stripUrlQuery(url) {
  if (!url) return '';
  return String(url).split('?')[0].split('#')[0];
}

export function extractShortcode(url) {
  if (!url) return null;
  const m = String(url).match(/instagram\.com\/(?:reel|p|video)\/([^/?#]+)/i);
  return m ? m[1] : null;
}

export function extractUrlType(url) {
  if (!url) return 'other';
  if (/instagram\.com\/reel\//i.test(url)) return 'reel';
  if (/instagram\.com\/p\//i.test(url)) return 'post';
  if (/instagram\.com\/video\//i.test(url)) return 'video';
  if (/instagram\.com\/stories\//i.test(url)) return 'story';
  if (/instagram\.com\/_u\//i.test(url)) return 'profile';
  return 'other';
}

export function sanitizeHandle(raw) {
  return String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 60);
}

// Meta JSON exports encode UTF-8 bytes as Latin-1 code units (\u00xx).
export function fixMetaMojibake(str) {
  if (typeof str !== 'string' || !str) return '';
  // Fast path: pure ASCII needs no decoding.
  if (!/[\u0080-\u00ff]/.test(str)) return str;
  // If string already contains code points > 0xff, it is already decoded Unicode.
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) > 0xff) return str;
  }
  try {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return str;
  }
}

export function redactPiiStrings(obj) {
  let redactedEmails = 0;
  let redactedIps = 0;
  const walk = (val) => {
    if (typeof val === 'string') {
      let out = val;
      if (EMAIL_RE.test(out)) {
        out = out.replace(EMAIL_RE, () => {
          redactedEmails++;
          return '[redacted-email]';
        });
      }
      if (IPV4_RE.test(out)) {
        // Avoid touching normal version-like strings that aren't valid IPv4 octets.
        out = out.replace(IPV4_RE, (m) => {
          const parts = m.split('.').map(Number);
          if (parts.every((p) => p >= 0 && p <= 255)) {
            redactedIps++;
            return '[redacted-ip]';
          }
          return m;
        });
      }
      return out;
    }
    if (Array.isArray(val)) return val.map(walk);
    if (val && typeof val === 'object') {
      for (const k of Object.keys(val)) {
        val[k] = walk(val[k]);
      }
    }
    return val;
  };
  walk(obj);
  return { redactedEmails, redactedIps };
}

export const SENSITIVE_SKIPPED_PATTERNS = [
  /synced_contacts/i,
  /confirmed_emails/i,
  /unconfirmed_mobile_numbers/i,
  /checkout_payment_information/i,
  /last_known_location/i,
  /device_camera_effects_support/i,
  /profile_activity/i,
  /ai_conversations/i,
  /meta_account\.(html|json)$/i,
];
