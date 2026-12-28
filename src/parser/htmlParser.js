// Isomorphic HTML parser for Meta's Instagram HTML export.
// Runs identically in Node.js (tests/CLI) and inside a browser Web Worker (user ZIP uploads).
// Strictly parses messages/inbox/ only (ignores message_requests/filtered_threads).
// Never emits emails, phone numbers, IPs, cookies, device IDs, GPS coords, synced contacts, or DM text bodies.

import {
  detectHtmlSourceOffsetMin,
  formatDateInTz,
  formatOffset,
  getYearInTz,
  parseDisplayedTs,
  serializeBuckets,
} from './time.js';
import {
  extractShortcode,
  extractUrlType,
  safeInstagramUrl,
  sanitizeHandle,
  stripUrlQuery,
} from './piiGuard.js';
import {
  buildEmptyBucketMap,
  computeOwnerCandidates,
  computeWatchTimeFromUtc,
  extractHandleFromFilename,
  formatWindowBadge,
  makeUnifiedCreators,
  parseCount,
  recordBucketUtc,
  topN,
} from './shared.js';

function decodeHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function stripTags(s) {
  return decodeHtml(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function extractMain(html) {
  if (!html) return '';
  const m = html.match(/<main[^>]*>([\s\S]*)<\/main>/i);
  return m ? m[1] : '';
}

function extractTitle(html) {
  if (!html) return '';
  return stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
}

function extractAsideMeta(html) {
  if (!html) return { generatedAtUtc: null, requestedStart: null, requestedEnd: null };
  const asideM = html.match(/<aside[^>]*>([\s\S]*?)<\/aside>/i);
  if (!asideM) return { generatedAtUtc: null, requestedAtUtc: null, requestedStart: null, requestedEnd: null };
  const aside = asideM[1];
  const timeM = aside.match(/<time[^>]*datetime="([^"]+)"/i);
  const generatedAtUtc = timeM ? timeM[1] : null;
  const text = stripTags(aside);
  // Look for date range like "Dec 26, 2025 - Dec 26, 2026" or ISO dates
  const isoDates = [...text.matchAll(/\b(\d{4}-\d{2}-\d{2})\b/g)].map((m) => m[1]);
  let requestedStart = null;
  let requestedEnd = null;
  if (isoDates.length >= 2) {
    requestedStart = isoDates[0];
    requestedEnd = isoDates[1];
  } else {
    const monDates = [...text.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b/gi)];
    const parsed = monDates.map((m) => {
      const d = new Date(`${m[1].slice(0, 3)} ${m[2]}, ${m[3]} UTC`);
      return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : null;
    }).filter(Boolean);
    if (parsed.length >= 2) {
      requestedStart = parsed[parsed.length - 2];
      requestedEnd = parsed[parsed.length - 1];
    }
  }
  return { generatedAtUtc, requestedStart, requestedEnd };
}

function getTopLevelDivs(mainHtml) {
  const results = [];
  let i = 0;
  const len = mainHtml.length;
  while (i < len) {
    const openIdx = mainHtml.indexOf('<div', i);
    if (openIdx === -1) break;
    const ch = mainHtml[openIdx + 4];
    if (ch !== ' ' && ch !== '>') { i = openIdx + 4; continue; }
    let depth = 0;
    let j = openIdx;
    let tagEnd = -1;
    while (j < len) {
      const nextOpen = mainHtml.indexOf('<div', j);
      const nextClose = mainHtml.indexOf('</div>', j);
      if (nextClose === -1) { j = len; break; }
      if (
        nextOpen !== -1 &&
        nextOpen < nextClose &&
        (mainHtml[nextOpen + 4] === ' ' || mainHtml[nextOpen + 4] === '>')
      ) {
        if (depth === 0) tagEnd = mainHtml.indexOf('>', nextOpen);
        depth++;
        j = nextOpen + 4;
      } else {
        depth--;
        if (depth === 0) {
          results.push(mainHtml.slice(tagEnd + 1, nextClose));
          i = nextClose + 6;
          break;
        }
        j = nextClose + 6;
      }
    }
    if (depth !== 0) break;
  }
  return results;
}

function getCardTimestamp(card) {
  const m = card.match(/class="_3-94 _a6-o">([^<]+)</);
  return m ? parseDisplayedTs(stripTags(m[1])) : null;
}

function extractField(html, label) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const r1 = new RegExp(`<td[^>]*class="[^"]*_a6_q[^"]*"[^>]*>${esc}</td>\\s*<td[^>]*>([\\s\\S]*?)</td>`, 'i');
  const m1 = html.match(r1);
  if (m1) return stripTags(m1[1]);
  const r2 = new RegExp(`<td[^>]*class="[^"]*_a6_q[^"]*"[^>]*>${esc}<div>([\\s\\S]*?)</div>\\s*</td>`, 'i');
  const m2 = html.match(r2);
  if (m2) return stripTags(m2[1]);
  return '';
}

function extractOwner(card) {
  const ownerIdx = card.indexOf('>Owner</h2>');
  if (ownerIdx === -1) return { username: '', name: '' };
  const slice = card.slice(ownerIdx, ownerIdx + 1600);
  return {
    username: sanitizeHandle(extractField(slice, 'Username')),
    name: extractField(slice, 'Name'),
  };
}

function extractHashtags(card) {
  const hIdx = card.indexOf('>Hashtags</h2>');
  if (hIdx === -1) return [];
  const endIdx = card.indexOf('>Owner</h2>', hIdx);
  const slice = endIdx > hIdx ? card.slice(hIdx, endIdx) : card.slice(hIdx, hIdx + 3000);
  return [...slice.matchAll(/class="_a6-p">([^<]+)</g)]
    .map((m) => stripTags(m[1]).toLowerCase())
    .filter(Boolean);
}

function extractMediaCard(card, toUtcMs) {
  const urlM = card.match(/href="(https?:\/\/www\.instagram\.com\/[^"]+)"/i);
  const rawUrl = urlM ? decodeHtml(urlM[1]) : '';
  const url = safeInstagramUrl(stripUrlQuery(rawUrl));
  const shortcode = extractShortcode(url);
  const type = extractUrlType(url);
  const captionM = card.match(/>Caption<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/i);
  const caption = captionM ? stripTags(captionM[1]).slice(0, 220) : '';
  const owner = extractOwner(card);
  const hashtags = extractHashtags(card);
  const dispTs = getCardTimestamp(card);
  const utcMs = dispTs !== null ? dispTs + toUtcMs : null;
  return { url, shortcode, type, caption, username: owner.username, name: owner.name, hashtags, utcMs };
}

function parseKvTableFromMain(main) {
  const out = {};
  if (!main) return out;
  for (const m of main.matchAll(/<td[^>]*class="[^"]*_a6_q[^"]*"[^>]*>([^<]+)(?:<div>([\s\S]*?)<\/div>)?<\/td>(?:\s*<td[^>]*>([\s\S]*?)<\/td>)?/gi)) {
    const k = stripTags(m[1]);
    const v = stripTags(m[2] || m[3] || '');
    if (k && !out[k]) out[k] = v;
  }
  return out;
}

function parsePctString(str) {
  if (!str) return [];
  return str.split(',').map((part) => {
    const m = part.trim().match(/^(.+?):\s*([\d.]+)%$/);
    return m ? { label: m[1].trim(), value: Number(m[2]) } : null;
  }).filter(Boolean);
}

function basenameOf(p) {
  const s = String(p || '').replace(/\\/g, '/');
  const i = s.lastIndexOf('/');
  return i >= 0 ? s.slice(i + 1) : s;
}

function dirnameOf(p) {
  const s = String(p || '').replace(/\\/g, '/');
  const i = s.lastIndexOf('/');
  return i >= 0 ? s.slice(0, i) : '';
}

function parseIndexLinks(mainHtml) {
  const out = new Set();
  if (!mainHtml) return out;
  for (const m of mainHtml.matchAll(/href="([^"]+message_\d+\.html)"/gi)) {
    const folder = basenameOf(dirnameOf(decodeHtml(m[1])));
    if (folder) out.add(folder);
  }
  return out;
}

export async function parseHtmlExport(vfs, detection, opts = {}) {
  const { onProgress = () => {}, defaultTz = 'UTC', overrideOwnerName = null, filterYear = null } = opts;
  const buckets = buildEmptyBucketMap();
  const warnings = [];
  let filteredOutCount = 0;
  const inYear = (utcMs) => {
    if (!filterYear) return true;
    if (!Number.isFinite(utcMs)) return false;
    const yr = getYearInTz(utcMs, defaultTz);
    if (yr === filterYear) return true;
    filteredOutCount++;
    return false;
  };

  onProgress({ stage: 'profile', detail: 'Reading profile & timezone metadata…', current: 0, total: 1 });

  // Detect source offset from login_activity.html first so every timestamp is converted accurately.
  const loginHtml = await vfs.getText('security_and_login_information/login_and_profile_creation/login_activity.html');
  const loginMain = extractMain(loginHtml);
  const offsetInfo = detectHtmlSourceOffsetMin(loginMain);
  const toUtcMs = -offsetInfo.offsetMin * 60 * 1000;

  const startHtml = await vfs.getText('start_here.html');
  const asideMeta = extractAsideMeta(startHtml || loginHtml);

  const profileHtml = await vfs.getText('personal_information/personal_information/personal_information.html');
  const profileMain = extractMain(profileHtml);
  const profileKv = parseKvTableFromMain(profileMain);
  const profileMeta = parseKvTableFromMain(extractMain(
    await vfs.getText('personal_information/personal_information/instagram_profile_information.html')
  ));
  const signupKv = parseKvTableFromMain(extractMain(
    await vfs.getText('security_and_login_information/login_and_profile_creation/signup_details.html')
  ));
  const threadsProfile = parseKvTableFromMain(extractMain(
    await vfs.getText('your_instagram_activity/threads/personal_information.html')
  ));

  const profilePhotoMatch = profileMain.match(/src="(media\/[^"]+\.(?:jpg|jpeg|png|webp))"/i);
  const profilePhotoPath = profilePhotoMatch && vfs.has(profilePhotoMatch[1]) ? profilePhotoMatch[1] : null;

  // Resolve handle
  const handle = sanitizeHandle(
    profileKv.Username ||
    signupKv.Username ||
    threadsProfile.Username ||
    extractHandleFromFilename(vfs.sourceLabel) ||
    'instagram_user'
  ) || 'instagram_user';

  // Messages (strictly messages/inbox/ only!)
  const igSet = parseIndexLinks(extractMain(await vfs.getText('your_instagram_activity/messages/chats.html')));
  const threadsAppSet = parseIndexLinks(extractMain(await vfs.getText('your_instagram_activity/messages/threads_app_chats.html')));
  const inboxThreads = vfs.listInboxThreads('html');

  // Two-pass-free sender attribution: collect lightweight per-message sender records?
  // NO — we only keep per-thread senderCounts + a tiny "markerConfirmed" set so RAM stays minimal!
  // For any message whose sender wasn't known before processing that thread, we resolve sent/received
  // per-thread immediately after scanning all threads using detected ownerSet.
  const markerConfirmed = new Set();
  if (overrideOwnerName) markerConfirmed.add(overrideOwnerName);
  const markerSendersByThread = new Map();
  const globalSenderCounts = Object.create(null);
  const dmSharedCreators = Object.create(null);
  const dmSharedShortcodes = Object.create(null);
  const dmSharedMeta = Object.create(null);
  const reactionEmojis = Object.create(null);
  const emojiRegex = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})|\uFE0F)*/gu;

  let totalMessages = 0;
  let totalMetaCards = 0;
  let totalSharedLinks = 0;
  let totalReactions = 0;
  let totalImages = 0;
  let totalVideos = 0;
  let totalAudio = 0;
  let totalPdf = 0;
  let msgMinUtc = null;
  let msgMaxUtc = null;
  let rawMessageCards = 0;
  let parsedDatedCards = 0;

  // Temporary lightweight per-thread sender breakdown for exact sent/recv attribution after owner detection
  const threadRecords = [];
  const threadSendersForHeuristic = [];

  for (let tIdx = 0; tIdx < inboxThreads.length; tIdx++) {
    const { folder, parts } = inboxThreads[tIdx];
    if (tIdx === 0 || (tIdx + 1) % 5 === 0 || tIdx === inboxThreads.length - 1) {
      onProgress({
        stage: 'messages',
        detail: `Parsing inbox threads (${tIdx + 1} / ${inboxThreads.length})…`,
        current: tIdx + 1,
        total: Math.max(1, inboxThreads.length),
      });
    }

    let title = folder;
    let isGroup = false;
    let participants = [];
    let msgCount = 0;
    let sharedLinks = 0;
    let reactions = 0;
    let images = 0;
    let videos = 0;
    let audio = 0;
    let pdfs = 0;
    let tMin = null;
    let tMax = null;
    const senderCounts = Object.create(null);
    const senderBuckets = new Map(); // sender -> Map(halfHourBucket, count)
    const threadSendersSet = new Set();

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const html = await vfs.getText(parts[pIdx]);
      if (pIdx === 0) title = extractTitle(html) || folder;
      const cards = getTopLevelDivs(extractMain(html));
      rawMessageCards += cards.length;

      for (const c of cards) {
        const dispTs = getCardTimestamp(c);
        if (dispTs === null) {
          totalMetaCards++;
          const pm = c.match(/<h2 class="_a6-h">Participants:\s*([^<]+)<\/h2>/);
          if (pm) {
            isGroup = true;
            participants = stripTags(pm[1]).split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter(Boolean);
          }
          continue;
        }
        parsedDatedCards++;

        const utcMs = dispTs + toUtcMs;
        if (!inYear(utcMs)) continue;
        msgCount++;
        totalMessages++;
        if (msgMinUtc === null || utcMs < msgMinUtc) msgMinUtc = utcMs;
        if (msgMaxUtc === null || utcMs > msgMaxUtc) msgMaxUtc = utcMs;
        if (tMin === null || utcMs < tMin) tMin = utcMs;
        if (tMax === null || utcMs > tMax) tMax = utcMs;

        const senderM = c.match(/<h2[^>]*class="[^"]*_a6-h[^"]*"[^>]*>([\s\S]*?)<\/h2>/i);
        const sender = senderM ? stripTags(senderM[1]) : 'Unknown';
        senderCounts[sender] = (senderCounts[sender] || 0) + 1;
        globalSenderCounts[sender] = (globalSenderCounts[sender] || 0) + 1;
        threadSendersSet.add(sender);

        if (!senderBuckets.has(sender)) senderBuckets.set(sender, new Map());
        recordBucketUtc(senderBuckets.get(sender), utcMs);
        recordBucketUtc(buckets.messagesTotal, utcMs);

        if (/<div>You sent an attachment\.<\/div>/.test(c) && sender !== 'Unknown') {
          if (!markerSendersByThread.has(sender)) markerSendersByThread.set(sender, new Set());
          markerSendersByThread.get(sender).add(folder);
        }

        // Shared IG posts/reels/stories
        for (const sm of c.matchAll(/href="(https:\/\/www\.instagram\.com\/(?:reel|p|stories)\/[^"]+)"/gi)) {
          const cleanUrl = safeInstagramUrl(stripUrlQuery(decodeHtml(sm[1])));
          if (!cleanUrl) continue;
          sharedLinks++;
          totalSharedLinks++;
          const code = extractShortcode(cleanUrl);
          if (code) {
            dmSharedShortcodes[code] = (dmSharedShortcodes[code] || 0) + 1;
            if (!dmSharedMeta[code]) {
              const before = c.slice(0, sm.index);
              const creatorM = before.match(/<div>([^<]{1,60})<\/div>\s*<div><a[^>]*$/i);
              const creator = creatorM ? stripTags(creatorM[1]) : '';
              const validCreator = creator && !creator.includes(' ') && /^[a-zA-Z0-9._]{2,35}$/.test(creator)
                ? creator
                : '';
              if (validCreator) dmSharedCreators[validCreator] = (dmSharedCreators[validCreator] || 0) + 1;
              dmSharedMeta[code] = { url: cleanUrl, type: extractUrlType(cleanUrl), creator: validCreator };
            } else if (dmSharedMeta[code].creator) {
              dmSharedCreators[dmSharedMeta[code].creator] = (dmSharedCreators[dmSharedMeta[code].creator] || 0) + 1;
            }
          }
        }

        // Media attachments (counts only — never reads media files!)
        const imgN = (c.match(/<img\b/gi) || []).length;
        const vidN = (c.match(/<video\b/gi) || []).length;
        const audN = (c.match(/<audio\b/gi) || []).length;
        const pdfN = (c.match(/href="[^"]*\.pdf"/gi) || []).length;
        images += imgN; totalImages += imgN;
        videos += vidN; totalVideos += vidN;
        audio += audN; totalAudio += audN;
        pdfs += pdfN; totalPdf += pdfN;

        // Reactions
        for (const rm of c.matchAll(/<ul class="_a6-q">([\s\S]*?)<\/ul>/g)) {
          for (const li of rm[1].matchAll(/<li>([\s\S]*?)<\/li>/g)) {
            reactions++;
            totalReactions++;
            const txt = stripTags(li[1]);
            const em = txt.match(emojiRegex);
            if (em && em[0]) {
              reactionEmojis[em[0]] = (reactionEmojis[em[0]] || 0) + 1;
            }
          }
        }
      }
    }

    if (filterYear && msgCount === 0) continue;
    const source = threadsAppSet.has(folder) ? 'threads' : (igSet.has(folder) ? 'instagram' : (inboxThreads.length && igSet.size === 0 ? 'instagram' : 'other'));
    threadSendersForHeuristic.push({ isGroup, senders: [...threadSendersSet] });
    threadRecords.push({
      id: folder,
      name: title,
      source,
      isGroup,
      participantCount: isGroup ? participants.length : Math.max(threadSendersSet.size, 2),
      messages: msgCount,
      sharedLinks,
      reactions,
      images,
      videos,
      audio,
      pdfs,
      tMin,
      tMax,
      senderCounts,
      senderBuckets,
    });
  }

  if (rawMessageCards > 0 && parsedDatedCards === 0) {
    warnings.push(
      `Found ${rawMessageCards} message card(s) in HTML inbox files, but none had a readable English date. Make sure your Instagram language is set to English before exporting.`
    );
  }

  // Only trust "You sent an attachment." if the same sender triggers it across multiple threads.
  for (const [sender, folders] of markerSendersByThread.entries()) {
    if (folders.size >= 2) markerConfirmed.add(sender);
  }

  // Resolve owner display name(s) accurately
  const ownerInfo = computeOwnerCandidates({
    profileName: overrideOwnerName || profileKv.Name || '',
    markerConfirmed,
    threadSendersList: threadSendersForHeuristic,
    senderCounts: globalSenderCounts,
  });
  const ownerSet = ownerInfo.ownerSet;

  let totalSent = 0;
  let totalReceived = 0;
  const threadList = threadRecords.map((tr) => {
    let sent = 0;
    let received = 0;
    for (const [sender, cnt] of Object.entries(tr.senderCounts)) {
      if (ownerSet.has(sender)) sent += cnt;
      else received += cnt;
    }
    totalSent += sent;
    totalReceived += received;

    for (const [sender, bMap] of tr.senderBuckets.entries()) {
      const target = ownerSet.has(sender) ? buckets.messagesSent : buckets.messagesRecv;
      for (const [bk, cnt] of bMap.entries()) {
        target.set(bk, (target.get(bk) || 0) + cnt);
      }
    }

    return {
      id: tr.id,
      name: tr.name,
      source: tr.source,
      isGroup: tr.isGroup,
      participantCount: tr.participantCount,
      messages: tr.messages,
      sent,
      received,
      sharedLinks: tr.sharedLinks,
      reactions: tr.reactions,
      images: tr.images,
      videos: tr.videos,
      audio: tr.audio,
      pdfs: tr.pdfs,
      firstDate: tr.tMin ? formatDateInTz(tr.tMin, defaultTz) : null,
      lastDate: tr.tMax ? formatDateInTz(tr.tMax, defaultTz) : null,
      lastUtcMs: tr.tMax || null,
    };
  });
  threadList.sort((a, b) => b.messages - a.messages);

  const topSharedReels = Object.entries(dmSharedShortcodes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([code, count]) => ({ code, count, ...(dmSharedMeta[code] || {}) }));

  // Helper to parse engagement files (liked, saved, viewed, storyLikes, postsViewed, videosWatched, adsViewed, notInterested)
  async function parseEngagement(rel, bucketMap, keepShortcodes = true, keepUtcList = false) {
    const html = await vfs.getText(rel);
    const creators = Object.create(null);
    const hashtags = Object.create(null);
    const types = { reel: 0, post: 0, video: 0, story: 0, profile: 0, other: 0 };
    const codes = keepShortcodes ? new Set() : null;
    const utcList = keepUtcList ? [] : null;
    const urlSet = new Set();
    const recent = [];
    const codeLookup = new Map();
    let count = 0;
    let minUtc = null;
    let maxUtc = null;
    if (!html) {
      return { count, creators, hashtags, types, codes, utcList, urlSet, recent, codeLookup, minUtc, maxUtc };
    }
    const cards = getTopLevelDivs(extractMain(html));
    let datedCount = 0;
    for (const c of cards) {
      const item = extractMediaCard(c, toUtcMs);
      if (item.utcMs !== null) {
        datedCount++;
        if (!inYear(item.utcMs)) continue;
      } else if (filterYear) {
        continue;
      }
      count++;
      types[item.type] = (types[item.type] || 0) + 1;
      if (item.username) creators[item.username] = (creators[item.username] || 0) + 1;
      for (const h of item.hashtags) hashtags[h] = (hashtags[h] || 0) + 1;
      if (item.url) urlSet.add(item.url);
      if (codes && item.shortcode) codes.add(item.shortcode);
      if (item.utcMs !== null) {
        if (minUtc === null || item.utcMs < minUtc) minUtc = item.utcMs;
        if (maxUtc === null || item.utcMs > maxUtc) maxUtc = item.utcMs;
        if (bucketMap) recordBucketUtc(bucketMap, item.utcMs);
        if (utcList) utcList.push(item.utcMs);
      }
      if (recent.length < 12) {
        recent.push({ url: item.url, username: item.username, type: item.type, caption: item.caption });
      }
      if (item.shortcode && (keepShortcodes && rel.includes('liked') || rel.includes('saved')) && !codeLookup.has(item.shortcode)) {
        codeLookup.set(item.shortcode, { url: item.url, username: item.username, caption: item.caption.slice(0, 100) });
      }
    }
    if (cards.length > 0 && datedCount === 0) {
      warnings.push(`Found ${cards.length} item(s) in ${basenameOf(rel)} with no readable English timestamps.`);
    }
    return { count, creators, hashtags, types, codes, utcList, urlSet, recent, codeLookup, minUtc, maxUtc };
  }

  onProgress({ stage: 'engagement', detail: 'Parsing likes, saves & story interactions…', current: 1, total: 4 });
  const liked = await parseEngagement('your_instagram_activity/likes/liked_posts.html', buckets.liked, true, false);
  const saved = await parseEngagement('your_instagram_activity/saved/saved_posts.html', buckets.saved, true, false);
  const storyLikes = await parseEngagement('your_instagram_activity/story_interactions/story_likes.html', buckets.storyLikes, false, false);

  onProgress({ stage: 'reels', detail: 'Parsing Reels & watch history (can be large)…', current: 2, total: 4 });
  const viewed = await parseEngagement('your_instagram_activity/story_interactions/stories_viewed.html', buckets.reelsViewed, true, true);
  const postsViewed = await parseEngagement('ads_information/ads_and_topics/posts_viewed.html', null, false, true);
  const videosWatched = await parseEngagement('ads_information/ads_and_topics/videos_watched.html', null, false, true);
  const adsViewed = await parseEngagement('ads_information/ads_and_topics/ads_viewed.html', null, false, true);
  const notInterested = await parseEngagement("ads_information/ads_and_topics/posts_you're_not_interested_in.html", null, false, false);

  onProgress({ stage: 'insights', detail: 'Parsing audience, stories & account footprint…', current: 3, total: 4 });

  // Threads viewed overlap check
  const tvMain = extractMain(await vfs.getText('your_instagram_activity/threads/threads_viewed.html'));
  const tvUrls = [...tvMain.matchAll(/href="(https:\/\/www\.instagram\.com\/[^"]+)"/gi)].map((m) =>
    safeInstagramUrl(stripUrlQuery(decodeHtml(m[1])))
  ).filter(Boolean);
  const tvOverlap = new Set(tvUrls.filter((u) => postsViewed.urlSet.has(u))).size;

  // Cross-file shortcode overlap
  const dmCodes = new Set(Object.keys(dmSharedShortcodes));
  const countOverlap = (a, b) => [...a].filter((x) => b.has(x)).length;
  const overlap = {
    viewedAndLiked: countOverlap(viewed.codes, liked.codes),
    viewedAndSaved: countOverlap(viewed.codes, saved.codes),
    viewedAndShared: countOverlap(viewed.codes, dmCodes),
    likedAndSaved: countOverlap(liked.codes, saved.codes),
    likedAndShared: countOverlap(liked.codes, dmCodes),
    savedAndShared: countOverlap(saved.codes, dmCodes),
    allFour: [...liked.codes].filter((c) => saved.codes.has(c) && dmCodes.has(c) && viewed.codes.has(c)).length,
    likedSavedShared: [...liked.codes]
      .filter((c) => saved.codes.has(c) && dmCodes.has(c))
      .slice(0, 12)
      .map((code) => ({ code, ...(liked.codeLookup.get(code) || saved.codeLookup.get(code) || {}) })),
  };

  // Saved collections
  const collCards = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/saved/saved_collections.html')));
  const collections = collCards.map((c) => {
    const outerTable = c.match(/<table[^>]*>([\s\S]*?)<tr><td[^>]*colspan="2"[^>]*><div>/i)?.[1] || c.slice(0, 600);
    const updateTs = parseDisplayedTs(extractField(outerTable, 'Update time'));
    const urls = [...c.matchAll(/href="(https:\/\/www\.instagram\.com\/[^"]+)"/gi)];
    return {
      name: extractField(outerTable, 'Name') || 'Untitled',
      type: extractField(outerTable, 'Type'),
      privacy: extractField(outerTable, 'Privacy'),
      updated: updateTs ? formatDateInTz(updateTs + toUtcMs, defaultTz) : null,
      itemCount: urls.length,
    };
  }).sort((a, b) => b.itemCount - a.itemCount);

  // Audience insights
  const audKv = parseKvTableFromMain(extractMain(await vfs.getText('logged_information/past_instagram_insights/audience_insights.html')));
  const reachKv = parseKvTableFromMain(extractMain(await vfs.getText('logged_information/past_instagram_insights/profiles_reached.html')));
  const interKv = parseKvTableFromMain(extractMain(await vfs.getText('logged_information/past_instagram_insights/content_interactions.html')));

  // Story insights joined by filename (plus track archive paths for lazy Blob URL extraction!)
  const storyMediaCards = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/media/stories.html')));
  const storyInsightCards = getTopLevelDivs(extractMain(await vfs.getText('logged_information/past_instagram_insights/stories.html')));
  const insightByFile = {};
  for (const c of storyInsightCards) {
    const srcM = c.match(/src="([^"]+\.(?:mp4|mov|jpg|jpeg|png|webp|gif|heic))"/i);
    const key = srcM ? basenameOf(srcM[1]) : '';
    if (!key) continue;
    insightByFile[key] = {
      reached: parseCount(extractField(c, 'Accounts reached')),
      impressions: parseCount(extractField(c, 'Impressions')),
      replies: parseCount(extractField(c, 'Replies')),
      shares: parseCount(extractField(c, 'Shares')),
      reactions: parseCount(extractField(c, 'Reactions')),
      forward: parseCount(extractField(c, 'Forward')),
      back: parseCount(extractField(c, 'Back')),
      nextStory: parseCount(extractField(c, 'Next story')),
      exited: parseCount(extractField(c, 'Exited')),
      profileVisits: parseCount(extractField(c, 'Profile visits')),
    };
  }
  const stories = [];
  const storyMediaPaths = {};
  for (const c of storyMediaCards) {
    const srcM = c.match(/src="([^"]+\.(?:mp4|mov|jpg|jpeg|png|webp|gif|heic))"/i);
    const relPath = srcM ? decodeHtml(srcM[1]) : '';
    const file = relPath ? basenameOf(relPath) : '';
    if (file && relPath && vfs.has(relPath)) storyMediaPaths[file] = relPath;
    const captionM = c.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const caption = captionM ? stripTags(captionM[1]) : '';
    const dispTs = getCardTimestamp(c);
    const storyUtc = dispTs !== null ? dispTs + toUtcMs : null;
    if (filterYear && storyUtc !== null && !inYear(storyUtc)) continue;
    stories.push({
      file,
      mediaKind: /\.(?:jpg|jpeg|png|webp|gif|heic)$/i.test(file) ? 'image' : 'video',
      mediaUrl: null,
      caption: caption || 'Untitled story',
      date: storyUtc !== null ? formatDateInTz(storyUtc, defaultTz) : null,
      dateUtcMs: storyUtc,
      ...(insightByFile[file] || {}),
    });
  }

  // Polls
  const polls = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/story_interactions/polls.html'))).map((c) => {
    const dispTs = getCardTimestamp(c);
    const utcMs = dispTs !== null ? dispTs + toUtcMs : null;
    if (filterYear && utcMs !== null && !inYear(utcMs)) return null;
    const owner = extractOwner(c);
    const options = ['Option 1', 'Option 2', 'Option 3', 'Option 4'].map((k) => extractField(c, k)).filter(Boolean);
    return {
      question: extractField(c, 'Question') || 'Poll',
      options,
      owner: owner.username,
      date: utcMs !== null ? formatDateInTz(utcMs, defaultTz) : null,
    };
  }).filter(Boolean);

  // Multi-part comments
  async function parseCommentsList(paths) {
    const out = [];
    for (const p of paths) {
      const cards = getTopLevelDivs(extractMain(await vfs.getText(p)));
      for (const c of cards) {
        const dispTs = parseDisplayedTs(extractField(c, 'Time'));
        const utcMs = dispTs !== null ? dispTs + toUtcMs : null;
        if (filterYear && utcMs !== null && !inYear(utcMs)) continue;
        out.push({
          comment: extractField(c, 'Comment'),
          mediaOwner: sanitizeHandle(extractField(c, 'Media Owner')),
          date: utcMs !== null ? formatDateInTz(utcMs, defaultTz) : null,
        });
      }
    }
    return out;
  }
  const commentParts = vfs.listMultiPart('your_instagram_activity/comments/', 'post_comments_', 'html');
  const comments = await parseCommentsList(commentParts);
  const hype = await parseCommentsList(vfs.has('your_instagram_activity/comments/hype.html') ? ['your_instagram_activity/comments/hype.html'] : []);

  // Multi-part followers + following
  async function parseAccountList(paths) {
    const dates = [];
    let count = 0;
    for (const p of paths) {
      const cards = getTopLevelDivs(extractMain(await vfs.getText(p)));
      count += cards.length;
      for (const c of cards) {
        const m = c.match(/<div>([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}\s+\d{1,2}:\d{2}\s*[ap]m)<\/div>/i);
        if (m) {
          const dispTs = parseDisplayedTs(m[1]);
          if (dispTs !== null) dates.push(formatDateInTz(dispTs + toUtcMs, defaultTz));
        }
      }
    }
    dates.sort();
    return { count, minDate: dates[0] || null, maxDate: dates[dates.length - 1] || null };
  }
  const followerParts = vfs.listMultiPart('connections/followers_and_following/', 'followers_', 'html');
  const followers = await parseAccountList(followerParts);
  const following = await parseAccountList(vfs.has('connections/followers_and_following/following.html') ? ['connections/followers_and_following/following.html'] : []);

  const unfollowedCount = getTopLevelDivs(extractMain(await vfs.getText('connections/followers_and_following/recently_unfollowed_profiles.html'))).length;
  const blockedCount = getTopLevelDivs(extractMain(await vfs.getText('connections/followers_and_following/blocked_profiles.html'))).length;
  const threadsFollowers = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/threads/followers.html'))).length;
  const threadsFollowing = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/threads/following.html'))).length;

  // Logins / logouts (exact ISO timestamps — zero IPs/cookies kept!)
  function parseLoginIso(main, targetBuckets) {
    let count = 0;
    for (const m of main.matchAll(/<h2[^>]*>(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))<\/h2>/gi)) {
      const utcMs = Date.parse(m[1]);
      if (!Number.isFinite(utcMs)) continue;
      if (filterYear && !inYear(utcMs)) continue;
      count++;
      if (targetBuckets) recordBucketUtc(targetBuckets, utcMs);
    }
    return count;
  }
  const loginsCount = parseLoginIso(loginMain, buckets.logins);
  const logoutsCount = parseLoginIso(extractMain(await vfs.getText('security_and_login_information/login_and_profile_creation/logout_activity.html')), null);

  // Advertisers & ad categories
  const advMain = extractMain(await vfs.getText('ads_information/instagram_ads_and_businesses/advertisers_using_your_activity_or_information.html'));
  const advLeaf = [...advMain.matchAll(/class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><div class="_a6-p">([\s\S]*?)<\/div><\/div>/g)]
    .map((m) => stripTags(m[1]))
    .filter((n) => n && n.length < 120 && !n.includes('uploaded an audience list'));

  const adCatMain = extractMain(await vfs.getText('ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.html'));
  const adCategories = [...adCatMain.matchAll(/class="_a6-p">([^<]+)<\/div>/g)].map((m) => stripTags(m[1])).filter(Boolean);

  const topics = getTopLevelDivs(extractMain(await vfs.getText('preferences/your_topics/your_ads_see_more/see_less_topics.html'))).map((c, idx) => {
    const dispTs = parseDisplayedTs(extractField(c, 'Update time'));
    return {
      topic: `Topic preference update #${idx + 1}`,
      date: dispTs ? formatDateInTz(dispTs + toUtcMs, defaultTz) : null,
    };
  });

  // Off-Meta apps
  const offMetaFiles = vfs.listByPrefix('apps_and_websites_off_of_instagram/apps_and_websites/your_activity_off_meta_technologies/')
    .filter((p) => p.toLowerCase().endsWith('.html'))
    .sort();
  const offEventTypes = {};
  const offApps = [];
  let offTotalEvents = 0;
  for (const fp of offMetaFiles) {
    const s = await vfs.getText(fp);
    const name = extractTitle(s) || stripTags((s.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1] || basenameOf(fp));
    const events = [...s.matchAll(/>Event<\/td><td[^>]*>([^<]+)</g)].map((m) => stripTags(m[1]));
    for (const ev of events) { offEventTypes[ev] = (offEventTypes[ev] || 0) + 1; offTotalEvents++; }
    offApps.push({ name, eventCount: events.length, events: [...new Set(events)] });
  }
  offApps.sort((a, b) => b.eventCount - a.eventCount);

  const statusChanges = getTopLevelDivs(extractMain(await vfs.getText('security_and_login_information/login_and_profile_creation/profile_status_changes.html'))).map((c) => {
    const dispTs = parseDisplayedTs(extractField(c, 'Time'));
    return {
      action: extractField(c, 'Activation Type'),
      date: dispTs ? formatDateInTz(dispTs + toUtcMs, defaultTz) : null,
    };
  });

  const likedCommentsCount = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/likes/liked_comments.html'))).length;
  const digitalItemsCount = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/other_activity/your_ownership_of_digital_items.html'))).length;
  const starsTransfersCount = getTopLevelDivs(extractMain(await vfs.getText('your_instagram_activity/gifts/your_stars_transfers.html'))).length;
  const linkHistoryCount = getTopLevelDivs(extractMain(await vfs.getText('logged_information/link_history/link_history.html'))).length;
  const profileSearchesCount = getTopLevelDivs(extractMain(await vfs.getText('logged_information/recent_searches/profile_searches.html'))).length;

  const reelsWatchTime = computeWatchTimeFromUtc(viewed.utcList);
  const postsWatchTime7d = computeWatchTimeFromUtc(postsViewed.utcList);
  const videosWatchTime7d = computeWatchTimeFromUtc(videosWatched.utcList);
  const adsWatchTime7d = computeWatchTimeFromUtc(adsViewed.utcList);

  const signupTs = parseDisplayedTs(signupKv.Time);
  const signupDate = signupTs ? formatDateInTz(signupTs + toUtcMs, defaultTz) : (following.minDate || '');

  const dmTopCreators = topN(dmSharedCreators, 30);

  return {
    meta: {
      format: 'html',
      handle,
      displayName: overrideOwnerName || profileKv.Name || [...ownerSet][0] || handle,
      ownerCandidates: ownerInfo.candidates,
      ownerConfidence: ownerInfo.confidence,
      bio: profileKv.Bio || '',
      profilePhoto: null,
      privateAccount: profileKv['Private Account'] || '',
      emojiPongHighScore: profileKv['Emoji Pong High Score'] || '',
      signupDate,
      generatedAtUtc: asideMeta.generatedAtUtc,
      requestedStart: filterYear
        ? (msgMinUtc ? formatDateInTz(msgMinUtc, defaultTz) : `${filterYear}-01-01`)
        : (asideMeta.requestedStart || (msgMinUtc ? formatDateInTz(msgMinUtc, defaultTz) : null)),
      requestedEnd: filterYear
        ? (msgMaxUtc ? formatDateInTz(msgMaxUtc, defaultTz) : `${filterYear}-12-31`)
        : (asideMeta.requestedEnd || (msgMaxUtc ? formatDateInTz(msgMaxUtc, defaultTz) : null)),
      filterYear: filterYear || null,
      filteredOutCount,
      warnings,
      failedFiles: [],
      sourceOffsetMin: offsetInfo.offsetMin,
      sourceOffsetDetected: offsetInfo.detected,
      exportTimezoneNote: `Meta HTML displays timestamps at ${formatOffset(offsetInfo.offsetMin)}${offsetInfo.detected ? ' (auto-detected from login activity)' : ' (default Meta HTML offset)'}.`,
      sourceFiles: vfs.totalFiles,
      sourceSizeMb: +(vfs.totalBytes / (1024 * 1024)).toFixed(2),
      htmlFiles: detection.htmlCount,
      emptySections: detection.emptySections,
      sections: detection.sections,
      isSample: false,
    },
    mediaPaths: {
      profilePhotoPath,
      storyMediaPaths,
    },
    windows: {
      messages: formatWindowBadge(msgMinUtc, msgMaxUtc) || '—',
      liked: formatWindowBadge(liked.minUtc, liked.maxUtc) || '—',
      saved: formatWindowBadge(saved.minUtc, saved.maxUtc) || '—',
      reelsViewed: formatWindowBadge(viewed.minUtc, viewed.maxUtc) || '—',
      feed7d: formatWindowBadge(postsViewed.minUtc || videosWatched.minUtc, postsViewed.maxUtc || videosWatched.maxUtc) || '7d',
      insights: audKv['Date Range'] || '90d',
    },
    overview: {
      combinedMonthly: [],
      peakDm: { day: 0, hour: 0, count: 0 },
      peakReel: { day: 0, hour: 0, count: 0 },
      overlap,
    },
    messages: {
      totalThreads: threadList.length,
      instagramThreads: igSet.size || threadList.filter((t) => t.source === 'instagram').length,
      threadsAppThreads: threadsAppSet.size || threadList.filter((t) => t.source === 'threads').length,
      groupThreads: threadList.filter((t) => t.isGroup).length,
      totalMessages,
      totalMetaCards,
      totalSent,
      totalReceived,
      totalSharedLinks,
      totalReactions,
      totalImages,
      totalVideos,
      totalAudio,
      totalPdf,
      minUtcMs: msgMinUtc,
      maxUtcMs: msgMaxUtc,
      heat: [],
      monthly: [],
      threads: threadList,
      topReactionEmojis: topN(reactionEmojis, 16),
      topSharedCreators: dmTopCreators,
      topSharedReels,
    },
    engagement: {
      liked: {
        count: liked.count,
        types: liked.types,
        topCreators: topN(liked.creators, 25),
        topHashtags: topN(liked.hashtags, 25),
        monthly: [],
        heat: [],
        minUtcMs: liked.minUtc,
        maxUtcMs: liked.maxUtc,
        recent: liked.recent,
      },
      saved: {
        count: saved.count,
        types: saved.types,
        topCreators: topN(saved.creators, 25),
        topHashtags: topN(saved.hashtags, 25),
        monthly: [],
        heat: [],
        minUtcMs: saved.minUtc,
        maxUtcMs: saved.maxUtc,
        collections,
        recent: saved.recent,
      },
      reelsViewed: {
        count: viewed.count,
        types: viewed.types,
        topCreators: topN(viewed.creators, 30),
        topHashtags: topN(viewed.hashtags, 30),
        daily: [],
        heat: [],
        minUtcMs: viewed.minUtc,
        maxUtcMs: viewed.maxUtc,
        watchTime: reelsWatchTime,
      },
      storyLikes: {
        count: storyLikes.count,
        topCreators: topN(storyLikes.creators, 20),
        monthly: [],
      },
      polls,
      comments: { count: comments.length, items: comments.slice(0, 30) },
      hype: { count: hype.length, items: hype.slice(0, 20) },
      likedCommentsCount,
      notInterested: {
        count: notInterested.count,
        topCreators: topN(notInterested.creators, 10),
        topHashtags: topN(notInterested.hashtags, 10),
      },
      unifiedCreators: makeUnifiedCreators(
        viewed.creators,
        liked.creators,
        saved.creators,
        storyLikes.creators,
        dmTopCreators
      ),
    },
    audience: {
      hasInsights: Boolean(audKv.Followers || reachKv['Accounts Reached'] || interKv['Content Interactions']),
      dateRange: audKv['Date Range'] || '',
      followersTotal: parseCount(audKv.Followers),
      followersDelta: audKv['Followers Delta'] || '',
      follows90d: parseCount(audKv.Follows),
      unfollows90d: parseCount(audKv.Unfollows),
      overallFollowersDelta: parseCount(audKv['Overall followers']),
      cities: parsePctString(audKv['Follower Percentage by City']),
      countries: parsePctString(audKv['Follower Percentage by Country']),
      ageAll: parsePctString(audKv['Follower Percentage by Age for All Genders']),
      menPct: parseFloat(audKv['Total Follower Percentage for Men'] || '0') || 0,
      womenPct: parseFloat(audKv['Total Follower Percentage for Women'] || '0') || 0,
      reach: {
        accountsReached: parseCount(reachKv['Accounts Reached']),
        delta: reachKv['Accounts Reached Delta'] || '',
        followersPct: parseFloat(reachKv.Followers || '0') || 0,
        nonFollowersPct: parseFloat(reachKv['Non-Followers'] || '0') || 0,
        impressions: parseCount(reachKv.Impressions),
        impressionsDelta: reachKv['Impressions Delta'] || '',
        profileVisits: parseCount(reachKv['Profile visits']),
        profileVisitsDelta: reachKv['Profile Visits Delta'] || '',
      },
      interactions: {
        total: parseCount(interKv['Content Interactions']),
        posts: parseCount(interKv['Post Interactions']),
        stories: parseCount(interKv['Story Interactions']),
        reels: parseCount(interKv['Reels Interactions']),
        reelsLikes: parseCount(interKv['Reels Likes']),
        reelsShares: parseCount(interKv['Reels Shares']),
        storyReplies: parseCount(interKv['Story Replies']),
        accountsEngaged: parseCount(interKv['Accounts engaged']),
      },
      stories,
    },
    account: {
      connections: {
        followingTotal: following.count,
        followingSince: following.minDate,
        newFollowersInExport: followers.count,
        recentlyUnfollowed: unfollowedCount,
        blocked: blockedCount,
        threadsFollowers,
        threadsFollowing,
      },
      security: {
        loginsCount,
        loginsMonthly: [],
        loginsHeat: [],
        logoutsCount,
        statusChanges,
        hasArchivedReels: profileMeta['Do you have any archived Reels?'] || '',
        hasSharedLive: profileMeta['Has Shared Live Video'] || '',
      },
      adsAndTracking: {
        advertisersCount: advLeaf.length,
        advertisersSample: advLeaf.slice(0, 80),
        categories: adCategories,
        topics,
        adsViewed7d: adsViewed.count,
        postsViewed7d: postsViewed.count,
        videosWatched7d: videosWatched.count,
        threadsViewed7d: tvUrls.length,
        threadsViewedOverlapWithPosts: tvOverlap,
        watchTime7d: {
          posts: postsWatchTime7d,
          videos: videosWatchTime7d,
          ads: adsWatchTime7d,
        },
        offMeta: {
          businessCount: offApps.length,
          totalEvents: offTotalEvents,
          eventTypes: offEventTypes,
          apps: offApps,
        },
      },
      extras: {
        digitalItemsCount,
        starsTransfersCount,
        linkHistoryCount,
        profileSearchesCount,
        threadsOnboarded: threadsProfile['Onboarding Time'] || '',
      },
    },
    timeBuckets: {
      messagesTotal: serializeBuckets(buckets.messagesTotal),
      messagesSent: serializeBuckets(buckets.messagesSent),
      messagesRecv: serializeBuckets(buckets.messagesRecv),
      reelsViewed: serializeBuckets(buckets.reelsViewed),
      liked: serializeBuckets(buckets.liked),
      saved: serializeBuckets(buckets.saved),
      storyLikes: serializeBuckets(buckets.storyLikes),
      logins: serializeBuckets(buckets.logins),
    },
  };
}
