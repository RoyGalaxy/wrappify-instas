// Shared aggregation & dataset finalization helpers used by both htmlParser and jsonParser.
import {
  addBucket,
  aggregateBucketsForTz,
  formatDateInTz,
  getBrowserTimezone,
  serializeBuckets,
} from './time.js';
import { redactPiiStrings } from './piiGuard.js';

export function parseCount(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '').replace(/[\s,\u00a0]/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function topN(mapObj, n = 20) {
  return Object.entries(mapObj)
    .filter(([k]) => k && k.trim())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([key, count]) => ({ key, count }));
}

function fillMonthKeys(keys) {
  if (!keys.length) return [];
  const sorted = [...keys].sort();
  const [sy, sm] = sorted[0].split('-').map(Number);
  const [ey, em] = sorted[sorted.length - 1].split('-').map(Number);
  if (!sy || !sm || !ey || !em) return sorted;
  const totalMonths = (ey - sy) * 12 + (em - sm) + 1;
  if (totalMonths <= 0 || totalMonths > 120) return sorted;
  const out = [];
  let y = sy;
  let m = sm;
  for (let i = 0; i < totalMonths; i++) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return out;
}

function fillDayKeys(keys) {
  if (!keys.length) return [];
  const sorted = [...keys].sort();
  const startMs = Date.parse(`${sorted[0]}T00:00:00Z`);
  const endMs = Date.parse(`${sorted[sorted.length - 1]}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return sorted;
  const totalDays = Math.round((endMs - startMs) / 86400000) + 1;
  if (totalDays <= 0 || totalDays > 730) return sorted;
  const out = [];
  for (let i = 0; i < totalDays; i++) {
    out.push(new Date(startMs + i * 86400000).toISOString().slice(0, 10));
  }
  return out;
}

export function toSortedMonths(mapObj) {
  return fillMonthKeys(Object.keys(mapObj)).map((month) => ({ month, count: mapObj[month] || 0 }));
}

export function peakCell(heatmap) {
  let best = { day: 0, hour: 0, count: 0 };
  if (!Array.isArray(heatmap)) return best;
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const v = heatmap[d]?.[h] || 0;
      if (v > best.count) best = { day: d, hour: h, count: v };
    }
  }
  return best;
}

export function computeWatchTimeFromUtc(utcTsList) {
  const tsList = utcTsList.filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  if (!tsList.length) return null;
  // Minute-level deduplication (Meta exports minute precision)
  const mins = [];
  let lastMin = -1;
  for (let i = 0; i < tsList.length; i++) {
    const m = Math.floor(tsList[i] / 60000);
    if (m !== lastMin) { mins.push(m); lastMin = m; }
  }
  const elapsedDays = Math.max(0.05, (tsList[tsList.length - 1] - tsList[0]) / (86400 * 1000));
  let sessions = 1;
  let sessionSpanMin = 0;
  let longestSessionMin = 0;
  let curStart = mins[0];
  let curEnd = mins[0];
  for (let i = 1; i < mins.length; i++) {
    const t = mins[i];
    if (t - curEnd <= 5) {
      curEnd = t;
    } else {
      const dur = curEnd - curStart + 1;
      sessionSpanMin += dur;
      if (dur > longestSessionMin) longestSessionMin = dur;
      sessions++;
      curStart = t;
      curEnd = t;
    }
  }
  const lastDur = curEnd - curStart + 1;
  sessionSpanMin += lastDur;
  if (lastDur > longestSessionMin) longestSessionMin = lastDur;

  return {
    items: tsList.length,
    elapsedDays: +elapsedDays.toFixed(2),
    sessionSpanMin,
    sessionHours: +(sessionSpanMin / 60).toFixed(1),
    sessions,
    avgSessionMin: +(sessionSpanMin / sessions).toFixed(1),
    longestSessionMin,
    estSessionHoursPerYear: Math.round((sessionSpanMin / 60 / elapsedDays) * 365),
    minUtcMs: tsList[0],
    maxUtcMs: tsList[tsList.length - 1],
  };
}

export function formatShortRange(minUtcMs, maxUtcMs, tz = 'UTC') {
  if (!Number.isFinite(minUtcMs) || !Number.isFinite(maxUtcMs)) return '';
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const a = fmt.format(new Date(minUtcMs));
  const b = fmt.format(new Date(maxUtcMs));
  return a === b ? a : `${a} – ${b}`;
}

export function formatWindowBadge(minUtcMs, maxUtcMs) {
  if (!Number.isFinite(minUtcMs) || !Number.isFinite(maxUtcMs)) return '';
  const days = Math.max(1, Math.round((maxUtcMs - minUtcMs) / (86400 * 1000)));
  if (days >= 548) return `${Math.round(days / 365)} yrs`;
  if (days >= 330) return '1 yr';
  if (days >= 80 && days <= 105) return '90d';
  if (days >= 25 && days <= 36) return '30d';
  if (days >= 5 && days <= 10) return '7d';
  return `${days}d`;
}

export function makeUnifiedCreators(viewedCreators, likedCreators, savedCreators, storyLikesCreators, dmSharedTop) {
  const creatorTotals = Object.create(null);
  const addMap = (mapObj, field) => {
    for (const [u, c] of Object.entries(mapObj || {})) {
      if (!u) continue;
      if (!creatorTotals[u]) {
        creatorTotals[u] = { username: u, viewed: 0, liked: 0, saved: 0, storyLiked: 0, dmShared: 0 };
      }
      creatorTotals[u][field] += c;
    }
  };
  addMap(viewedCreators, 'viewed');
  addMap(likedCreators, 'liked');
  addMap(savedCreators, 'saved');
  addMap(storyLikesCreators, 'storyLiked');
  for (const { key, count } of dmSharedTop || []) {
    if (!key) continue;
    if (!creatorTotals[key]) {
      creatorTotals[key] = { username: key, viewed: 0, liked: 0, saved: 0, storyLiked: 0, dmShared: 0 };
    }
    creatorTotals[key].dmShared += count;
  }
  const all = Object.values(creatorTotals);
  return {
    byLiked: all.filter((c) => c.liked > 0).sort((a, b) => b.liked - a.liked).slice(0, 25),
    bySaved: all.filter((c) => c.saved > 0).sort((a, b) => b.saved - a.saved).slice(0, 25),
    byViewed: all.filter((c) => c.viewed > 0).sort((a, b) => b.viewed - a.viewed).slice(0, 25),
    byStoryLiked: all.filter((c) => c.storyLiked > 0).sort((a, b) => b.storyLiked - a.storyLiked).slice(0, 25),
    byDmShared: all.filter((c) => c.dmShared > 0).sort((a, b) => b.dmShared - a.dmShared).slice(0, 25),
    byAll: all
      .map((c) => ({
        ...c,
        score: c.liked * 3 + c.saved * 4 + c.storyLiked * 2 + c.dmShared * 2 + Math.round(c.viewed * 0.25),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 25),
  };
}

export function buildEmptyBucketMap() {
  return {
    messagesTotal: new Map(),
    messagesSent: new Map(),
    messagesRecv: new Map(),
    reelsViewed: new Map(),
    liked: new Map(),
    saved: new Map(),
    storyLikes: new Map(),
    logins: new Map(),
  };
}

export function recordBucketUtc(bucketMap, utcMs) {
  if (Number.isFinite(utcMs)) addBucket(bucketMap, utcMs, 1);
}

export function extractHandleFromFilename(label) {
  if (!label) return '';
  const m = String(label).match(/instagram-([a-zA-Z0-9._]+)-\d{4}-\d{2}-\d{2}/i);
  return m ? m[1] : '';
}

export function computeOwnerCandidates({ profileName, markerConfirmed, threadSendersList, senderCounts }) {
  // Returns sorted list of candidate owner display names + confidence score.
  const scores = new Map();
  const seenSenders = new Set();
  const add = (name, weight) => {
    const clean = String(name || '').trim();
    if (!clean || clean === 'Unknown' || clean === 'Meta AI') return;
    scores.set(clean, (scores.get(clean) || 0) + weight);
  };

  // Heuristic: count in how many distinct 1:1 threads each sender appears
  const threadAppearances = new Map();
  for (const t of threadSendersList || []) {
    for (const s of t.senders) {
      if (s && s !== 'Unknown' && s !== 'Meta AI') seenSenders.add(s);
    }
    if (t.isGroup) continue;
    for (const s of t.senders) {
      if (!s || s === 'Unknown' || s === 'Meta AI') continue;
      threadAppearances.set(s, (threadAppearances.get(s) || 0) + 1);
    }
  }

  const profileClean = String(profileName || '').trim();
  const profileMatched = Boolean(profileClean && seenSenders.has(profileClean));
  if (profileMatched) add(profileClean, 1000);
  else if (profileClean && !seenSenders.size) add(profileClean, 1000);

  for (const name of markerConfirmed || []) add(name, 500);

  const sortedAppearances = [...threadAppearances.entries()].sort((a, b) => b[1] - a[1]);
  if (sortedAppearances.length) {
    const [topName, topCount] = sortedAppearances[0];
    const secondCount = sortedAppearances[1]?.[1] || 0;
    if (topCount >= 2 && topCount > secondCount) {
      add(topName, Math.min(400, topCount * 20));
    }
  }

  // Always offer the most frequent senders as fallback candidates so the user can pick their own name.
  const byFreq = Object.entries(senderCounts || {})
    .filter(([s]) => s && s !== 'Unknown' && s !== 'Meta AI')
    .sort((a, b) => b[1] - a[1]);
  for (const [s] of byFreq.slice(0, 6)) {
    if (!scores.has(s)) scores.set(s, 0);
  }
  for (const [s] of sortedAppearances.slice(0, 6)) {
    if (!scores.has(s)) scores.set(s, 0);
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const ownerSet = new Set();
  if (profileMatched) ownerSet.add(profileClean);
  for (const m of markerConfirmed || []) ownerSet.add(m);
  if (!ownerSet.size && profileClean && !seenSenders.size) ownerSet.add(profileClean);
  if (!ownerSet.size && ranked.length) ownerSet.add(ranked[0][0]);

  const confidence =
    (markerConfirmed?.size > 0 || profileMatched) ? 'high' :
    (profileClean && seenSenders.size > 0) ? 'low' :
    ranked.length && ranked[0][1] >= 40 ? 'medium' :
    'low';

  return {
    ownerSet,
    candidates: ranked.slice(0, 6).map(([name]) => name),
    confidence,
  };
}

function dominantYearFromBuckets(bucketList, tz) {
  const counts = Object.create(null);
  for (const buckets of bucketList) {
    if (!Array.isArray(buckets) || !buckets.length) continue;
    const agg = aggregateBucketsForTz(buckets, tz);
    for (const [monthKey, cnt] of Object.entries(agg.monthly)) {
      const yr = monthKey.slice(0, 4);
      counts[yr] = (counts[yr] || 0) + cnt;
    }
    if (Object.keys(counts).length) break;
  }
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return ranked.length ? ranked[0][0] : '';
}

// Builds final sanitized dataset + attaches TZ-derived views for `defaultTz`.
export function finalizeDataset(raw, defaultTz) {
  const tz = defaultTz || getBrowserTimezone() || 'UTC';
  const msgTotal = raw.timeBuckets.messagesTotal;
  const likedB = raw.timeBuckets.liked;
  const savedB = raw.timeBuckets.saved;
  const reelsB = raw.timeBuckets.reelsViewed;
  const loginsB = raw.timeBuckets.logins;

  // Derive year from the dominant year of activity (avoids Jan 2 exports saying next year).
  const endStr = raw.meta.requestedEnd || formatDateInTz(raw.messages.maxUtcMs || raw.engagement.liked.maxUtcMs, tz) || '';
  const detectedYear =
    (raw.meta.filterYear ? String(raw.meta.filterYear) : '') ||
    dominantYearFromBuckets([msgTotal, likedB, savedB, reelsB, loginsB], tz) ||
    endStr.slice(0, 4) ||
    String(new Date().getFullYear());
  raw.meta.detectedYear = detectedYear;

  const dataset = {
    ...raw,
    timeBuckets: {
      messagesTotal: msgTotal,
      messagesSent: raw.timeBuckets.messagesSent,
      messagesRecv: raw.timeBuckets.messagesRecv,
      reelsViewed: reelsB,
      liked: likedB,
      saved: savedB,
      storyLikes: raw.timeBuckets.storyLikes,
      logins: loginsB,
    },
  };

  // Pre-populate default timezone projections
  applyTimezoneProjection(dataset, tz);

  // Final PII sanity redaction pass
  const redaction = redactPiiStrings(dataset);
  dataset.meta.redactedEmails = redaction.redactedEmails;
  dataset.meta.redactedIps = redaction.redactedIps;
  dataset.meta.redactedPhones = redaction.redactedPhones;
  return dataset;
}

// Instant UI helper: recomputes heatmaps, monthly series, and daily reels chart for ANY IANA timezone.
export function applyTimezoneProjection(dataset, tz) {
  const b = dataset.timeBuckets;
  if (!b) return dataset;

  const msgAgg = aggregateBucketsForTz(b.messagesTotal, tz);
  const sentAgg = aggregateBucketsForTz(b.messagesSent, tz);
  const recvAgg = aggregateBucketsForTz(b.messagesRecv, tz);
  const reelsAgg = aggregateBucketsForTz(b.reelsViewed, tz);
  const likedAgg = aggregateBucketsForTz(b.liked, tz);
  const savedAgg = aggregateBucketsForTz(b.saved, tz);
  const slAgg = aggregateBucketsForTz(b.storyLikes, tz);
  const loginAgg = aggregateBucketsForTz(b.logins, tz);

  dataset.messages.heat = msgAgg.heat;
  dataset.messages.monthly = fillMonthKeys(Object.keys(msgAgg.monthly)).map((month) => ({
    month,
    total: msgAgg.monthly[month] || 0,
    sent: sentAgg.monthly[month] || 0,
    received: recvAgg.monthly[month] || 0,
  }));

  dataset.engagement.reelsViewed.heat = reelsAgg.heat;
  dataset.engagement.reelsViewed.daily = fillDayKeys(Object.keys(reelsAgg.daily)).map((date) => ({
    date,
    count: reelsAgg.daily[date] || 0,
  }));

  dataset.engagement.liked.heat = likedAgg.heat;
  dataset.engagement.liked.monthly = toSortedMonths(likedAgg.monthly);
  dataset.engagement.saved.heat = savedAgg.heat;
  dataset.engagement.saved.monthly = toSortedMonths(savedAgg.monthly);
  dataset.engagement.storyLikes.monthly = toSortedMonths(slAgg.monthly);

  dataset.account.security.loginsHeat = loginAgg.heat;
  dataset.account.security.loginsMonthly = toSortedMonths(loginAgg.monthly);

  const monthKeys = new Set([
    ...Object.keys(msgAgg.monthly),
    ...Object.keys(likedAgg.monthly),
    ...Object.keys(savedAgg.monthly),
    ...Object.keys(slAgg.monthly),
  ]);
  dataset.overview.combinedMonthly = fillMonthKeys([...monthKeys]).map((month) => ({
    month,
    messages: msgAgg.monthly[month] || 0,
    sent: sentAgg.monthly[month] || 0,
    received: recvAgg.monthly[month] || 0,
    liked: likedAgg.monthly[month] || 0,
    saved: savedAgg.monthly[month] || 0,
    storyLikes: slAgg.monthly[month] || 0,
  }));

  dataset.overview.peakDm = peakCell(msgAgg.heat);
  dataset.overview.peakReel = peakCell(reelsAgg.heat);
  dataset.meta.displayTz = tz;
  return dataset;
}

export { serializeBuckets };
