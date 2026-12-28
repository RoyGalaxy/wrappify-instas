// Timezone detection & UTC 30-minute bucket helpers for exact re-bucketing in any IANA timezone.

export const MONTH_MAP = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

export const HALF_HOUR_MS = 30 * 60 * 1000;

export function makeHeatmap() {
  return Array.from({ length: 7 }, () => Array(24).fill(0));
}

// Parses Meta HTML displayed timestamp ("Dec 26, 2026 6:21 am" or 24-hour "Dec 26, 2026 18:21") as naive epoch ms.
export function parseDisplayedTs(str) {
  if (!str) return null;
  const cleaned = String(str).trim().replace(/\s+/g, ' ');
  const m = cleaned.match(
    /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2}),\s+(\d{4})\s+(\d{1,2}):(\d{2})(?:\s*([ap]m))?$/i
  );
  if (!m) return null;
  const mon = MONTH_MAP[m[1].toLowerCase()];
  let hr = Number(m[4]);
  const ap = m[6] ? m[6].toLowerCase() : '';
  if (ap === 'pm' && hr !== 12) hr += 12;
  if (ap === 'am' && hr === 12) hr = 0;
  if (hr < 0 || hr > 23) return null;
  return Date.UTC(Number(m[3]), mon, Number(m[2]), hr, Number(m[5]));
}

export function getYearInTz(utcMs, tz = 'UTC') {
  if (!Number.isFinite(utcMs)) return null;
  const d = formatDateInTz(utcMs, tz);
  return d ? Number(d.slice(0, 4)) : null;
}

// Auto-detects the export's fixed HTML display offset (e.g. -480 min for UTC-8) by comparing
// ISO-8601 UTC <h2> headers in login_activity.html with their corresponding Time table cell.
export function detectHtmlSourceOffsetMin(loginHtmlMain) {
  const DEFAULT_OFFSET = -8 * 60; // Verified Meta HTML export default: fixed UTC-8 year-round
  if (!loginHtmlMain) return { offsetMin: DEFAULT_OFFSET, detected: false, sampleCount: 0 };

  const offsets = new Map();
  const h2Re = /<h2[^>]*>(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))<\/h2>/gi;
  let m;
  let samples = 0;
  while ((m = h2Re.exec(loginHtmlMain)) !== null && samples < 30) {
    const utcMs = Date.parse(m[1]);
    if (!Number.isFinite(utcMs)) continue;
    const chunk = loginHtmlMain.slice(m.index, m.index + 1600);
    const timeM = chunk.match(/>Time<\/td>\s*<td[^>]*>([^<]+)<\/td>/i)
      || chunk.match(/>Time<div>([^<]+)<\/div>/i);
    if (!timeM) continue;
    const dispMs = parseDisplayedTs(timeM[1]);
    if (dispMs === null) continue;
    // Truncate UTC to minute for clean comparison
    const utcMinMs = Math.floor(utcMs / 60000) * 60000;
    const diffMin = Math.round((dispMs - utcMinMs) / 60000);
    if (diffMin >= -14 * 60 && diffMin <= 14 * 60) {
      // Snap to nearest 15 minutes
      const snapped = Math.round(diffMin / 15) * 15;
      offsets.set(snapped, (offsets.get(snapped) || 0) + 1);
      samples++;
    }
  }
  if (!samples) return { offsetMin: DEFAULT_OFFSET, detected: false, sampleCount: 0 };

  let bestOffset = DEFAULT_OFFSET;
  let bestCount = -1;
  for (const [off, cnt] of offsets.entries()) {
    if (cnt > bestCount) { bestOffset = off; bestCount = cnt; }
  }
  return { offsetMin: bestOffset, detected: true, sampleCount: samples };
}

export function formatOffset(offsetMin) {
  const sign = offsetMin >= 0 ? '+' : '−';
  const abs = Math.abs(offsetMin);
  const hh = Math.floor(abs / 60);
  const mm = abs % 60;
  return `UTC${sign}${hh}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`;
}

export function formatShift(shiftMin) {
  const sign = shiftMin >= 0 ? '+' : '−';
  const abs = Math.abs(shiftMin);
  const hh = Math.floor(abs / 60);
  const mm = abs % 60;
  return `${sign}${hh}:${String(mm).padStart(2, '0')}`;
}

export function toHalfHourBucket(utcMs) {
  return Math.floor(utcMs / HALF_HOUR_MS);
}

export function addBucket(map, utcMs, n = 1) {
  const k = toHalfHourBucket(utcMs);
  map.set(k, (map.get(k) || 0) + n);
}

export function serializeBuckets(map) {
  // Compact sorted array of [halfHourBucket, count]
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

export function getBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getTimezonePartsFormatter(tz) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
  }
}

const WEEKDAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function utcMsToLocalDateParts(utcMs, fmt) {
  const parts = fmt.formatToParts(new Date(utcMs));
  let year = 0, month = 0, day = 0, hour = 0, weekday = 0;
  for (const p of parts) {
    if (p.type === 'year') year = Number(p.value);
    else if (p.type === 'month') month = Number(p.value);
    else if (p.type === 'day') day = Number(p.value);
    else if (p.type === 'hour') hour = Number(p.value) % 24;
    else if (p.type === 'weekday') weekday = WEEKDAY_MAP[p.value] ?? 0;
  }
  return {
    year,
    month,
    day,
    hour,
    weekday,
    monthKey: `${year}-${String(month).padStart(2, '0')}`,
    dateKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

export function formatDateInTz(utcMs, tz = 'UTC') {
  if (!Number.isFinite(utcMs)) return null;
  const fmt = getTimezonePartsFormatter(tz);
  return utcMsToLocalDateParts(utcMs, fmt).dateKey;
}

export function getOffsetMinutesForTz(tz, refUtcMs = Date.now()) {
  if (tz === 'UTC') return 0;
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const parts = Object.fromEntries(fmt.formatToParts(new Date(refUtcMs)).map((p) => [p.type, p.value]));
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour) % 24,
      Number(parts.minute),
      Number(parts.second)
    );
    return Math.round((asUtc - refUtcMs) / 60000);
  } catch {
    return 0;
  }
}

export function getShortTzLabel(tz) {
  if (tz === 'UTC') return 'UTC';
  if (tz === 'Asia/Kolkata') return 'IST';
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch {
    return tz;
  }
}

// Re-buckets a compact [[halfHourBucket, count], ...] array into heatmap, monthly, and daily aggregates
// for any IANA timezone. Fast: ~1–5 ms for an entire year of activity.
export function aggregateBucketsForTz(buckets, tz = 'UTC') {
  const heat = makeHeatmap();
  const monthly = {};
  const daily = {};
  if (!Array.isArray(buckets) || !buckets.length) {
    return { heat, monthly, daily };
  }
  const fmt = getTimezonePartsFormatter(tz);
  for (let i = 0; i < buckets.length; i++) {
    const [b, count] = buckets[i];
    const utcMs = b * HALF_HOUR_MS + 15 * 60 * 1000;
    const parts = utcMsToLocalDateParts(utcMs, fmt);
    heat[parts.weekday][parts.hour] += count;
    monthly[parts.monthKey] = (monthly[parts.monthKey] || 0) + count;
    daily[parts.dateKey] = (daily[parts.dateKey] || 0) + count;
  }
  return { heat, monthly, daily };
}

export function buildTzOptions(browserTz) {
  const preset = [
    { value: browserTz, label: `Local (${getShortTzLabel(browserTz)})` },
    { value: 'UTC', label: 'UTC' },
    { value: 'Asia/Kolkata', label: 'India (IST)' },
    { value: 'America/New_York', label: 'US East (ET)' },
    { value: 'America/Los_Angeles', label: 'US West (PT)' },
    { value: 'Europe/London', label: 'London (GMT/BST)' },
    { value: 'Europe/Berlin', label: 'Central Europe (CET)' },
    { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
    { value: 'Australia/Sydney', label: 'Sydney (AET)' },
  ];
  const seen = new Set();
  return preset.filter((p) => {
    if (!p.value || seen.has(p.value)) return false;
    seen.add(p.value);
    return true;
  });
}
