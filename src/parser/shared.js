// Shared aggregation & dataset finalization helpers used by both htmlParser and jsonParser.
import {
  addBucket,
  aggregateBucketsForTz,
  formatDateInTz,
  getBrowserTimezone,
  serializeBuckets,
} from './time.js';
import { redactPiiStrings } from './piiGuard.js';

export function topN(mapObj, n = 20) {
  return Object.entries(mapObj)
    .filter(([k]) => k && k.trim())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([key, count]) => ({ key, count }));
}

export function toSortedMonths(mapObj) {
  return Object.keys(mapObj).sort().map((month) => ({ month, count: mapObj[month] }));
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

  const activeMinutes = mins.length;
  const itemsPerActiveMin = +(tsList.length / activeMinutes).toFixed(2);
  const estActiveHoursPerYear = Math.round((activeMinutes / 60 / elapsedDays) * 365);
  return {
    items: tsList.length,
    elapsedDays: +elapsedDays.toFixed(2),
    activeMinutes,
    activeHours: +(activeMinutes / 60).toFixed(1),
    sessionSpanMin,
    sessionHours: +(sessionSpanMin / 60).toFixed(1),
    sessions,
    avgSessionMin: +(sessionSpanMin / sessions).toFixed(1),
    longestSessionMin,
    itemsPerActiveMin,
    avgSecPerItem: +(60 / itemsPerActiveMin).toFixed(1),
    activeHoursPerDay: +(activeMinutes / 60 / elapsedDays).toFixed(2),
    estActiveHoursPerYear,
    estSessionHoursPerYear: Math.round((sessionSpanMin / 60 / elapsedDays) * 365),
    estActiveDaysPerYear: +(estActiveHoursPerYear / 24).toFixed(1),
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
  if (days >= 330) return '1 yr';
  if (days >= 80 && days <= 105) return '90d';
  if (days >= 25 && days <= 36) return '30d';
  if (days >= 5 && days <= 10) return '7d';
  return `${days}d`;
}

export function makeUnifiedCreators(viewedCreators, likedCreators, savedCreators, storyLikesCreators, dmSharedTop) {
  const creatorTotals = {};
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
    byLiked: [...all].sort((a, b) => b.liked - a.liked).slice(0, 25),
    bySaved: [...all].sort((a, b) => b.saved - a.saved).slice(0, 25),
    byViewed: [...all].sort((a, b) => b.viewed - a.viewed).slice(0, 25),
    byStoryLiked: [...all].sort((a, b) => b.storyLiked - a.storyLiked).slice(0, 25),
    byDmShared: [...all].sort((a, b) => b.dmShared - a.dmShared).slice(0, 25),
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

export function computeOwnerCandidates({ profileName, markerConfirmed, threadSendersList }) {
  // Returns sorted list of candidate owner display names + confidence score.
  const scores = new Map();
  const add = (name, weight) => {
    const clean = String(name || '').trim();
    if (!clean || clean === 'Unknown' || clean === 'Meta AI') return;
    scores.set(clean, (scores.get(clean) || 0) + weight);
  };
  if (profileName) add(profileName, 1000);
  for (const name of markerConfirmed || []) add(name, 500);

  // Heuristic: count in how many distinct 1:1 threads each sender appears
  const threadAppearances = new Map();
  for (const t of threadSendersList || []) {
    if (t.isGroup) continue;
    for (const s of t.senders) {
      if (!s || s === 'Unknown') continue;
      threadAppearances.set(s, (threadAppearances.get(s) || 0) + 1);
    }
  }
  const sortedAppearances = [...threadAppearances.entries()].sort((a, b) => b[1] - a[1]);
  if (sortedAppearances.length) {
    const [topName, topCount] = sortedAppearances[0];
    const secondCount = sortedAppearances[1]?.[1] || 0;
    if (topCount >= 2 && topCount > secondCount) {
      add(topName, Math.min(400, topCount * 20));
    }
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const ownerSet = new Set();
  if (profileName) ownerSet.add(profileName);
  for (const m of markerConfirmed || []) ownerSet.add(m);
  if (!ownerSet.size && ranked.length) ownerSet.add(ranked[0][0]);

  const confidence =
    (markerConfirmed?.size > 0 || profileName) ? 'high' :
    ranked.length && ranked[0][1] >= 40 ? 'medium' :
    'low';

  return {
    ownerSet,
    candidates: ranked.slice(0, 6).map(([name]) => name),
    confidence,
  };
}

// Builds final sanitized dataset + attaches TZ-derived views for `defaultTz`.
export function finalizeDataset(raw, defaultTz) {
  const tz = defaultTz || getBrowserTimezone() || 'UTC';
  const msgTotal = raw.timeBuckets.messagesTotal;
  const msgSent = raw.timeBuckets.messagesSent;
  const msgRecv = raw.timeBuckets.messagesRecv;
  const reelsB = raw.timeBuckets.reelsViewed;
  const likedB = raw.timeBuckets.liked;
  const savedB = raw.timeBuckets.saved;
  const storyLikesB = raw.timeBuckets.storyLikes;
  const loginsB = raw.timeBuckets.logins;

  const msgAgg = aggregateBucketsForTz(msgTotal, tz);
  const sentAgg = aggregateBucketsForTz(msgSent, tz);
  const recvAgg = aggregateBucketsForTz(msgRecv, tz);
  const reelsAgg = aggregateBucketsForTz(reelsB, tz);
  const likedAgg = aggregateBucketsForTz(likedB, tz);
  const savedAgg = aggregateBucketsForTz(savedB, tz);
  const slAgg = aggregateBucketsForTz(storyLikesB, tz);
  const loginAgg = aggregateBucketsForTz(loginsB, tz);

  // Derive requested year dynamically
  const endStr = raw.meta.requestedEnd || formatDateInTz(raw.messages.maxUtcMs || raw.engagement.liked.maxUtcMs, tz) || '';
  const detectedYear = endStr.slice(0, 4) || String(new Date().getFullYear());
  raw.meta.detectedYear = detectedYear;

  const dataset = {
    ...raw,
    timeBuckets: {
      messagesTotal: msgTotal,
      messagesSent: msgSent,
      messagesRecv: msgRecv,
      reelsViewed: reelsB,
      liked: likedB,
      saved: savedB,
      storyLikes: storyLikesB,
      logins: loginsB,
    },
  };

  // Pre-populate default timezone projections
  applyTimezoneProjection(dataset, tz);

  // Final PII sanity redaction pass
  const redaction = redactPiiStrings(dataset);
  dataset.meta.redactedEmails = redaction.redactedEmails;
  dataset.meta.redactedIps = redaction.redactedIps;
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
  dataset.messages.monthly = Object.keys(msgAgg.monthly).sort().map((month) => ({
    month,
    total: msgAgg.monthly[month] || 0,
    sent: sentAgg.monthly[month] || 0,
    received: recvAgg.monthly[month] || 0,
  }));

  dataset.engagement.reelsViewed.heat = reelsAgg.heat;
  dataset.engagement.reelsViewed.daily = Object.keys(reelsAgg.daily).sort().map((date) => ({
    date,
    count: reelsAgg.daily[date],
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
  dataset.overview.combinedMonthly = [...monthKeys].sort().map((month) => ({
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
