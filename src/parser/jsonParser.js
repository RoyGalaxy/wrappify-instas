// Isomorphic JSON parser for Meta's Instagram JSON export.
// Fixes Meta's Latin-1 UTF-8 mojibake and emits the exact same normalized dataset schema as htmlParser.js.
// Strictly parses messages/inbox/ only (ignores message_requests/filtered_threads).

import { formatDateInTz, getYearInTz, serializeBuckets } from './time.js';
import {
  extractShortcode,
  extractUrlType,
  fixMetaMojibake,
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

function deepFix(val) {
  if (typeof val === 'string') return fixMetaMojibake(val);
  if (Array.isArray(val)) return val.map(deepFix);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = deepFix(v);
    return out;
  }
  return val;
}

async function readJson(vfs, rel, failedFiles) {
  const txt = await vfs.getText(rel);
  if (!txt) return null;
  try {
    return deepFix(JSON.parse(txt));
  } catch {
    if (failedFiles) failedFiles.push(rel);
    return null;
  }
}

function getStringMap(node, key) {
  return node?.string_map_data?.[key]?.value ?? '';
}

function getTimestampSec(node, key) {
  const ts = node?.string_map_data?.[key]?.timestamp;
  return Number.isFinite(ts) && ts > 0 ? ts * 1000 : null;
}

function asArray(json, legacyKey) {
  if (Array.isArray(json)) return json;
  if (legacyKey && Array.isArray(json?.[legacyKey])) return json[legacyKey];
  if (json && Array.isArray(json.label_values)) return [json];
  return [];
}

function getLvValue(fields, label) {
  if (!Array.isArray(fields)) return '';
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (f?.label === label && f.value !== undefined && f.value !== null && f.value !== '') {
      return f.value;
    }
  }
  return '';
}

function getLvHref(fields, label) {
  if (!Array.isArray(fields)) return '';
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (f?.label === label) {
      if (f.href) return f.href;
      if (f.value) return f.value;
    }
  }
  return '';
}

function getLvTsMs(fields, label) {
  if (!Array.isArray(fields)) return null;
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (f?.label === label && Number.isFinite(f.timestamp_value) && f.timestamp_value > 0) {
      return f.timestamp_value * 1000;
    }
  }
  return null;
}

function getLvDict(fields, title) {
  if (!Array.isArray(fields)) return null;
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (f?.title === title && Array.isArray(f.dict)) return f.dict;
  }
  return null;
}

function extractMediaEntry(entry) {
  // Meta 2026 label_values schema (top-level arrays or nested dict items)
  const fields = Array.isArray(entry?.label_values)
    ? entry.label_values
    : (Array.isArray(entry?.dict) ? entry.dict : null);

  if (fields) {
    // Some files (e.g., posts_you're_not_interested_in.json) wrap media metadata under a "Media" dict
    const nestedMedia = getLvDict(fields, 'Media');
    const mediaFields =
      nestedMedia && !getLvHref(fields, 'URL') && Array.isArray(nestedMedia[0]?.dict)
        ? nestedMedia[0].dict
        : fields;

    const rawUrl = getLvHref(mediaFields, 'URL') || getLvHref(mediaFields, 'Link');
    const url = safeInstagramUrl(stripUrlQuery(rawUrl));
    const shortcode = extractShortcode(url);
    const type = extractUrlType(url);
    const rawTs = entry?.timestamp;
    const utcMs = Number.isFinite(rawTs) && rawTs > 0 ? rawTs * 1000 : null;

    const ownerDict = getLvDict(mediaFields, 'Owner');
    const ownerFields = Array.isArray(ownerDict?.[0]?.dict) ? ownerDict[0].dict : [];
    const username = sanitizeHandle(
      getLvValue(ownerFields, 'Username') || getLvValue(ownerFields, 'Name') || ''
    );
    const caption = String(getLvValue(mediaFields, 'Caption') || getLvValue(mediaFields, 'Title') || '').slice(0, 220);

    const hashtags = [];
    const hashDict = getLvDict(mediaFields, 'Hashtags');
    if (hashDict) {
      for (let i = 0; i < hashDict.length; i++) {
        const tag = String(getLvValue(hashDict[i]?.dict, 'Name') || '').trim().toLowerCase();
        if (tag) hashtags.push(tag.startsWith('#') ? tag.slice(1) : tag);
      }
    }

    return { url, shortcode, type, utcMs, username, caption, hashtags };
  }

  // Legacy Meta JSON schema (string_list_data / string_map_data)
  const item = entry?.string_list_data?.[0] || {};
  const map = entry?.string_map_data || {};
  const rawUrl = item.href || map.URL?.href || map.Link?.href || '';
  const url = safeInstagramUrl(stripUrlQuery(rawUrl));
  const shortcode = extractShortcode(url);
  const type = extractUrlType(url);
  const rawTs = item.timestamp || map.Time?.timestamp || map['Added Time']?.timestamp || null;
  const utcMs = Number.isFinite(rawTs) && rawTs > 0 ? rawTs * 1000 : null;
  const username = sanitizeHandle(entry?.title || map.Author?.value || map.Owner?.value || '');
  const caption = String(map.Caption?.value || item.value || '').slice(0, 220);
  return { url, shortcode, type, utcMs, username, caption, hashtags: [] };
}

function parsePctString(str) {
  if (!str) return [];
  return String(str).split(',').map((part) => {
    const m = part.trim().match(/^(.+?):\s*([\d.]+)%$/);
    return m ? { label: m[1].trim(), value: Number(m[2]) } : null;
  }).filter(Boolean);
}

export async function parseJsonExport(vfs, detection, opts = {}) {
  const { onProgress = () => {}, defaultTz = 'UTC', overrideOwnerName = null, filterYear = null } = opts;
  const buckets = buildEmptyBucketMap();
  const failedFiles = [];
  const warnings = [];
  let filteredOutCount = 0;
  const loadJson = (rel) => readJson(vfs, rel, failedFiles);
  const inYear = (utcMs) => {
    if (!filterYear) return true;
    if (!Number.isFinite(utcMs)) return false;
    const yr = getYearInTz(utcMs, defaultTz);
    if (yr === filterYear) return true;
    filteredOutCount++;
    return false;
  };

  onProgress({ stage: 'profile', detail: 'Reading JSON profile metadata…', current: 0, total: 1 });

  const profJson = await loadJson('personal_information/personal_information/personal_information.json');
  const profRec = profJson?.profile_user?.[0] || {};
  const profileName = overrideOwnerName || getStringMap(profRec, 'Name') || '';
  const profileHandle = getStringMap(profRec, 'Username') || '';
  const profileBio = getStringMap(profRec, 'Bio') || '';
  const profilePrivate = getStringMap(profRec, 'Private Account') || '';

  const signupJson = await loadJson('security_and_login_information/login_and_profile_creation/signup_details.json');
  const signupRec = signupJson?.account_history_registration_info?.[0] || {};
  const signupUtcMs = getTimestampSec(signupRec, 'Time');
  const handle = sanitizeHandle(
    profileHandle ||
    getStringMap(signupRec, 'Username') ||
    extractHandleFromFilename(vfs.sourceLabel) ||
    'instagram_user'
  ) || 'instagram_user';

  // Profile photo URI if available
  const profMediaUri = profRec?.media_map_data?.['Profile Photo']?.uri || '';
  const profilePhotoPath = profMediaUri && vfs.has(profMediaUri) ? profMediaUri : null;

  // Inbox threads (strictly messages/inbox/ only!)
  const inboxThreads = vfs.listInboxThreads('json');
  const markerConfirmed = new Set();
  if (overrideOwnerName) markerConfirmed.add(overrideOwnerName);
  const globalSenderCounts = Object.create(null);
  const dmSharedCreators = Object.create(null);
  const dmSharedShortcodes = Object.create(null);
  const dmSharedMeta = Object.create(null);
  const reactionEmojis = Object.create(null);

  let totalMessages = 0;
  let totalSharedLinks = 0;
  let totalReactions = 0;
  let totalImages = 0;
  let totalVideos = 0;
  let totalAudio = 0;
  let totalPdf = 0;
  let msgMinUtc = null;
  let msgMaxUtc = null;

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
    const senderBuckets = new Map();
    const threadSendersSet = new Set();

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const data = await loadJson(parts[pIdx]);
      if (!data) continue;
      if (pIdx === 0) {
        title = data.title || folder;
        participants = (data.participants || []).map((p) => p.name).filter(Boolean);
      }
      for (const msg of data.messages || []) {
        const utcMs = Number.isFinite(msg.timestamp_ms) ? msg.timestamp_ms : null;
        if (filterYear && !inYear(utcMs)) continue;
        msgCount++;
        totalMessages++;
        if (utcMs !== null) {
          if (msgMinUtc === null || utcMs < msgMinUtc) msgMinUtc = utcMs;
          if (msgMaxUtc === null || utcMs > msgMaxUtc) msgMaxUtc = utcMs;
          if (tMin === null || utcMs < tMin) tMin = utcMs;
          if (tMax === null || utcMs > tMax) tMax = utcMs;
          recordBucketUtc(buckets.messagesTotal, utcMs);
        }

        const sender = msg.sender_name || 'Unknown';
        senderCounts[sender] = (senderCounts[sender] || 0) + 1;
        globalSenderCounts[sender] = (globalSenderCounts[sender] || 0) + 1;
        threadSendersSet.add(sender);
        if (utcMs !== null) {
          if (!senderBuckets.has(sender)) senderBuckets.set(sender, new Map());
          recordBucketUtc(senderBuckets.get(sender), utcMs);
        }

        if (msg.share?.link) {
          const cleanUrl = safeInstagramUrl(stripUrlQuery(msg.share.link));
          if (cleanUrl) {
            sharedLinks++;
            totalSharedLinks++;
            const code = extractShortcode(cleanUrl);
            if (code) {
              dmSharedShortcodes[code] = (dmSharedShortcodes[code] || 0) + 1;
              const creator = sanitizeHandle(msg.share.original_content_owner || '');
              if (!dmSharedMeta[code]) {
                if (creator) dmSharedCreators[creator] = (dmSharedCreators[creator] || 0) + 1;
                dmSharedMeta[code] = { url: cleanUrl, type: extractUrlType(cleanUrl), creator };
              } else if (dmSharedMeta[code].creator) {
                dmSharedCreators[dmSharedMeta[code].creator] = (dmSharedCreators[dmSharedMeta[code].creator] || 0) + 1;
              }
            }
          }
        }

        const imgN = (msg.photos || []).length;
        const vidN = (msg.videos || []).length;
        const audN = (msg.audio_files || []).length;
        const pdfN = (msg.files || []).filter((f) => /\.pdf$/i.test(f.uri || '')).length;
        images += imgN; totalImages += imgN;
        videos += vidN; totalVideos += vidN;
        audio += audN; totalAudio += audN;
        pdfs += pdfN; totalPdf += pdfN;

        for (const r of msg.reactions || []) {
          reactions++;
          totalReactions++;
          if (r.reaction) reactionEmojis[r.reaction] = (reactionEmojis[r.reaction] || 0) + 1;
        }
      }
    }

    if (filterYear && msgCount === 0) continue;
    const isGroup = participants.length > 2;
    threadSendersForHeuristic.push({ isGroup, senders: [...threadSendersSet] });
    threadRecords.push({
      id: folder,
      name: title,
      source: 'instagram',
      isGroup,
      participantCount: Math.max(participants.length, threadSendersSet.size, 2),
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

  const ownerInfo = computeOwnerCandidates({
    profileName,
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
      for (const [bk, cnt] of bMap.entries()) target.set(bk, (target.get(bk) || 0) + cnt);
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
  }).sort((a, b) => b.messages - a.messages);

  const topSharedReels = Object.entries(dmSharedShortcodes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([code, count]) => ({ code, count, ...(dmSharedMeta[code] || {}) }));

  function summarizeList(items, bucketMap, keepShortcodes = true, keepUtcList = false) {
    const creators = Object.create(null);
    const hashtags = Object.create(null);
    const types = { reel: 0, post: 0, video: 0, story: 0, profile: 0, other: 0 };
    const codes = keepShortcodes ? new Set() : null;
    const utcList = keepUtcList ? [] : null;
    const recent = [];
    const codeLookup = new Map();
    const urlSet = new Set();
    let count = 0;
    let minUtc = null;
    let maxUtc = null;
    for (const raw of items || []) {
      const it = extractMediaEntry(raw);
      if (filterYear && !inYear(it.utcMs)) continue;
      count++;
      types[it.type] = (types[it.type] || 0) + 1;
      if (it.username) creators[it.username] = (creators[it.username] || 0) + 1;
      for (let h = 0; h < it.hashtags.length; h++) {
        const tag = it.hashtags[h];
        hashtags[tag] = (hashtags[tag] || 0) + 1;
      }
      if (it.url) urlSet.add(it.url);
      if (codes && it.shortcode) codes.add(it.shortcode);
      if (it.utcMs !== null) {
        if (minUtc === null || it.utcMs < minUtc) minUtc = it.utcMs;
        if (maxUtc === null || it.utcMs > maxUtc) maxUtc = it.utcMs;
        if (bucketMap) recordBucketUtc(bucketMap, it.utcMs);
        if (utcList) utcList.push(it.utcMs);
      }
      if (recent.length < 12) recent.push({ url: it.url, username: it.username, type: it.type, caption: it.caption });
      if (it.shortcode && !codeLookup.has(it.shortcode)) {
        codeLookup.set(it.shortcode, { url: it.url, username: it.username, caption: it.caption.slice(0, 100) });
      }
    }
    return { count, creators, hashtags, types, codes, utcList, urlSet, recent, codeLookup, minUtc, maxUtc };
  }

  onProgress({ stage: 'engagement', detail: 'Parsing JSON likes, saves & activity…', current: 1, total: 3 });

  const likedJson = await loadJson('your_instagram_activity/likes/liked_posts.json');
  const liked = summarizeList(asArray(likedJson, 'likes_media_likes'), buckets.liked, true, false);

  const likedCommentsJson = await loadJson('your_instagram_activity/likes/liked_comments.json');
  const likedCommentsCount = asArray(likedCommentsJson, 'likes_comment_likes').length;

  const savedJson = await loadJson('your_instagram_activity/saved/saved_posts.json');
  const saved = summarizeList(asArray(savedJson, 'saved_saved_media'), buckets.saved, true, false);

  const slJson = await loadJson('your_instagram_activity/story_interactions/story_likes.json');
  const storyLikes = summarizeList(asArray(slJson, 'story_activities_story_likes'), buckets.storyLikes, false, false);

  onProgress({ stage: 'reels', detail: 'Parsing Reels & watch history…', current: 2, total: 3 });
  const viewedJson = await loadJson('your_instagram_activity/story_interactions/stories_viewed.json');
  const viewedArr = Array.isArray(viewedJson)
    ? viewedJson
    : (viewedJson?.story_activities_stories_viewed || viewedJson?.impressions_history_videos_watched || []);
  const viewed = summarizeList(viewedArr, buckets.reelsViewed, true, true);

  const postsViewedJson = await loadJson('ads_information/ads_and_topics/posts_viewed.json');
  const postsViewed = summarizeList(asArray(postsViewedJson, 'impressions_history_posts_seen'), null, false, true);

  const videosWatchedJson = await loadJson('ads_information/ads_and_topics/videos_watched.json');
  const videosWatched = summarizeList(asArray(videosWatchedJson, 'impressions_history_videos_watched'), null, false, true);

  const adsViewedJson = await loadJson('ads_information/ads_and_topics/ads_viewed.json');
  const adsViewed = summarizeList(asArray(adsViewedJson, 'impressions_history_ads_seen'), null, false, true);

  const notInterestedJson = await loadJson("ads_information/ads_and_topics/posts_you're_not_interested_in.json");
  const notInterested = summarizeList(asArray(notInterestedJson, 'impressions_history_posts_not_interested'), null, false, false);

  const pollsJson = await loadJson('your_instagram_activity/story_interactions/polls.json');
  const polls = asArray(pollsJson, 'story_activities_polls').map((p) => {
    if (Array.isArray(p?.label_values)) {
      const lvs = p.label_values;
      const options = ['Option 1', 'Option 2', 'Option 3', 'Option 4']
        .map((k) => getLvValue(lvs, k))
        .filter(Boolean);
      const ownerDict = getLvDict(lvs, 'Owner');
      const ownerFields = Array.isArray(ownerDict?.[0]?.dict) ? ownerDict[0].dict : [];
      const owner = sanitizeHandle(getLvValue(ownerFields, 'Username') || getLvValue(ownerFields, 'Name') || '');
      const ts = Number.isFinite(p.timestamp) && p.timestamp > 0 ? p.timestamp * 1000 : null;
      if (filterYear && ts !== null && !inYear(ts)) return null;
      return {
        question: getLvValue(lvs, 'Question') || getLvValue(lvs, 'Caption') || 'Story poll',
        owner,
        options,
        date: ts ? formatDateInTz(ts, defaultTz) : null,
      };
    }
    const ts = getTimestampSec(p, 'Time');
    if (filterYear && ts !== null && !inYear(ts)) return null;
    return {
      question: getStringMap(p, 'Question') || p.title || 'Story poll',
      owner: sanitizeHandle(getStringMap(p, 'Owner') || ''),
      options: [],
      date: ts ? formatDateInTz(ts, defaultTz) : null,
    };
  }).filter(Boolean);

  const collJson = await loadJson('your_instagram_activity/saved/saved_collections.json');
  const collections = asArray(collJson, 'saved_saved_collections').map((c) => {
    if (Array.isArray(c?.label_values)) {
      const lvs = c.label_values;
      const updMs = getLvTsMs(lvs, 'Update time') || (Number.isFinite(c.timestamp) && c.timestamp > 0 ? c.timestamp * 1000 : null);
      const mediaDict = getLvDict(lvs, 'Media');
      return {
        name: getLvValue(lvs, 'Name') || 'Untitled',
        type: getLvValue(lvs, 'Type') || '',
        privacy: getLvValue(lvs, 'Privacy') || '',
        updated: updMs ? formatDateInTz(updMs, defaultTz) : null,
        itemCount: mediaDict ? mediaDict.length : 0,
      };
    }
    const title = c.title || getStringMap(c, 'Name') || 'Untitled';
    const upd = getTimestampSec(c, 'Update Time');
    return {
      name: title,
      type: getStringMap(c, 'Type') || '',
      privacy: getStringMap(c, 'Privacy') || '',
      updated: upd ? formatDateInTz(upd, defaultTz) : null,
      itemCount: (c.string_list_data || []).length || 1,
    };
  });

  // Cross-file overlap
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

  onProgress({ stage: 'insights', detail: 'Parsing connections, logins & footprint…', current: 3, total: 3 });

  // Multi-part followers + following
  const followerParts = vfs.listMultiPart('connections/followers_and_following/', 'followers_', 'json');
  let followersCount = 0;
  for (const p of followerParts) {
    const arr = await loadJson(p);
    if (Array.isArray(arr)) followersCount += arr.length;
  }
  const followingJson = await loadJson('connections/followers_and_following/following.json');
  const followingArr = followingJson?.relationships_following || [];
  let followingMinUtc = null;
  for (const f of followingArr) {
    const ts = f?.string_list_data?.[0]?.timestamp;
    if (Number.isFinite(ts) && ts > 0) {
      const ms = ts * 1000;
      if (followingMinUtc === null || ms < followingMinUtc) followingMinUtc = ms;
    }
  }

  const blockedJson = await loadJson('connections/followers_and_following/blocked_profiles.json');
  const blockedCount = asArray(blockedJson, 'relationships_blocked_users').length;

  const unfollowedJson = await loadJson('connections/followers_and_following/recently_unfollowed_profiles.json');
  const recentlyUnfollowedCount = asArray(unfollowedJson, 'relationships_unfollowed_users').length;

  const threadsFollowersJson = await loadJson('your_instagram_activity/threads/followers.json');
  const threadsFollowers = asArray(threadsFollowersJson, 'text_post_app_text_post_app_followers').length;
  const threadsFollowingJson = await loadJson('your_instagram_activity/threads/following.json');
  const threadsFollowing = asArray(threadsFollowingJson, 'text_post_app_text_post_app_following').length;
  const threadsViewedJson = await loadJson('your_instagram_activity/threads/threads_viewed.json');
  const threadsViewedArr = asArray(threadsViewedJson, 'text_post_app_text_post_app_posts_seen');
  const tvUrls = threadsViewedArr
    .map((x) => safeInstagramUrl(stripUrlQuery(x?.string_map_data?.URL?.href || x?.string_map_data?.URL?.value || '')))
    .filter(Boolean);
  const threadsViewedOverlapWithPosts = new Set(tvUrls.filter((u) => postsViewed.urlSet.has(u))).size;

  const loginJson = await loadJson('security_and_login_information/login_and_profile_creation/login_activity.json');
  const loginArr = loginJson?.account_history_login_history || [];
  let loginsCount = 0;
  for (const l of loginArr) {
    const ms = getTimestampSec(l, 'Time');
    if (ms && inYear(ms)) { loginsCount++; recordBucketUtc(buckets.logins, ms); }
  }
  if (loginArr.length > 0 && loginsCount === 0 && !filterYear) {
    warnings.push(`Found ${loginArr.length} login entry(s), but none had a readable timestamp.`);
  }
  const logoutJson = await loadJson('security_and_login_information/login_and_profile_creation/logout_activity.json');
  const logoutsCount = (logoutJson?.account_history_logout_history || []).filter((l) => {
    const ms = getTimestampSec(l, 'Time');
    return !filterYear || !ms || inYear(ms);
  }).length;

  const statusJson = await loadJson('security_and_login_information/login_and_profile_creation/profile_status_changes.json');
  const statusChanges = asArray(statusJson, 'account_history_account_active_status_changes').map((s) => {
    const ms = getTimestampSec(s, 'Time');
    return {
      action: getStringMap(s, 'Activation Type'),
      date: ms ? formatDateInTz(ms, defaultTz) : null,
    };
  });

  const advJson = await loadJson('ads_information/instagram_ads_and_businesses/advertisers_using_your_activity_or_information.json');
  let advList = (advJson?.ig_custom_audiences_all_types || []).map((a) => a.advertiser_name).filter(Boolean);
  if (!advList.length && Array.isArray(advJson?.label_values)) {
    advList = advJson.label_values.flatMap((x) => (x.vec || []).map((v) => v.value)).filter(Boolean);
  }

  const catJson = await loadJson('ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.json');
  const adCategories = (catJson?.label_values || []).flatMap((x) => {
    if (Array.isArray(x.vec)) return x.vec.map((v) => v.value).filter(Boolean);
    return x.value || x.label ? [x.value || x.label] : [];
  });

  const topicsJson = await loadJson('preferences/your_topics/your_ads_see_more/see_less_topics.json');
  const topics = asArray(topicsJson).map((t, idx) => {
    const updMs = getLvTsMs(t?.label_values, 'Update time') || (Number.isFinite(t?.timestamp) && t.timestamp > 0 ? t.timestamp * 1000 : null);
    return {
      topic: `Topic preference update #${idx + 1}`,
      date: updMs ? formatDateInTz(updMs, defaultTz) : null,
    };
  });

  // Off-Meta activity
  const offMetaJson = await loadJson('apps_and_websites_off_of_instagram/apps_and_websites/your_activity_off_meta_technologies.json');
  const offEventTypes = Object.create(null);
  const offApps = [];
  let offTotalEvents = 0;
  for (const app of asArray(offMetaJson)) {
    const name = String(app?.title || 'Unknown app').trim();
    const eventsLv = Array.isArray(app?.label_values)
      ? app.label_values.find((f) => f?.label === 'Events' && Array.isArray(f.vec))
      : null;
    const events = [];
    for (const item of eventsLv?.vec || []) {
      const evName = getLvValue(item?.dict, 'Event');
      if (evName) {
        events.push(evName);
        offEventTypes[evName] = (offEventTypes[evName] || 0) + 1;
        offTotalEvents++;
      }
    }
    offApps.push({ name, eventCount: events.length, events: [...new Set(events)] });
  }
  offApps.sort((a, b) => b.eventCount - a.eventCount);

  const digitalItemsCount = asArray(await loadJson('your_instagram_activity/other_activity/your_ownership_of_digital_items.json')).length;
  const starsTransfersCount = asArray(await loadJson('your_instagram_activity/gifts/your_stars_transfers.json')).length;
  const linkHistoryCount = asArray(await loadJson('logged_information/link_history/link_history.json')).length;
  const profileSearchesCount = asArray(await loadJson('logged_information/recent_searches/profile_searches.json'), 'searches_user').length;

  // Audience insights (optional)
  const audJson = await loadJson('logged_information/past_instagram_insights/audience_insights.json');
  const audRec = audJson?.organic_insights_audience?.[0] || {};
  const followersTotal = parseCount(getStringMap(audRec, 'Followers'));

  const reachJson = await loadJson('logged_information/past_instagram_insights/profiles_reached.json');
  const reachRec = reachJson?.organic_insights_reach?.[0] || {};

  const interJson = await loadJson('logged_information/past_instagram_insights/content_interactions.json');
  const interRec = interJson?.organic_insights_interactions?.[0] || {};

  // Stories (merge media/stories.json and past_instagram_insights/stories.json)
  const storyMediaPaths = {};
  const storiesJson = await loadJson('your_instagram_activity/media/stories.json');
  const storiesInsJson = await loadJson('logged_information/past_instagram_insights/stories.json');
  const storyInsightByFile = {};
  const insightOnlyStories = [];
  for (const st of storiesInsJson?.organic_insights_stories || []) {
    const thumb = st?.media_map_data?.['Media Thumbnail'] || {};
    const uri = thumb.uri || '';
    const file = uri ? uri.split('/').pop() : '';
    const metrics = {
      reached: parseCount(getStringMap(st, 'Accounts reached')),
      impressions: parseCount(getStringMap(st, 'Impressions')),
      replies: parseCount(getStringMap(st, 'Replies')),
    };
    if (file) {
      storyInsightByFile[file] = metrics;
      if (uri && vfs.has(uri)) storyMediaPaths[file] = uri;
    }
    const ts = getTimestampSec(st, 'Creation Timestamp') || (Number.isFinite(thumb.creation_timestamp) ? thumb.creation_timestamp * 1000 : null);
    if (filterYear && ts !== null && !inYear(ts)) continue;
    insightOnlyStories.push({
      file,
      mediaKind: /\.(?:jpg|jpeg|png|webp|gif|heic)$/i.test(file) ? 'image' : 'video',
      mediaUrl: null,
      caption: thumb.title || 'Untitled story',
      date: ts ? formatDateInTz(ts, defaultTz) : null,
      dateUtcMs: ts,
      ...metrics,
    });
  }

  const stories = [];
  for (const st of storiesJson?.ig_stories || []) {
    const uri = st.uri || '';
    const file = uri ? uri.split('/').pop() : '';
    const ts = Number.isFinite(st.creation_timestamp) ? st.creation_timestamp * 1000 : null;
    if (filterYear && ts !== null && !inYear(ts)) continue;
    if (file && uri && vfs.has(uri)) storyMediaPaths[file] = uri;
    stories.push({
      file,
      mediaKind: /\.(?:jpg|jpeg|png|webp|gif|heic)$/i.test(file) ? 'image' : 'video',
      mediaUrl: null,
      caption: st.title || 'Untitled story',
      date: ts !== null ? formatDateInTz(ts, defaultTz) : null,
      dateUtcMs: ts,
      reached: storyInsightByFile[file]?.reached || 0,
      impressions: storyInsightByFile[file]?.impressions || 0,
      replies: storyInsightByFile[file]?.replies || 0,
    });
  }
  if (!stories.length && insightOnlyStories.length) {
    stories.push(...insightOnlyStories);
  }

  // Comments & hype (optional)
  const commentParts = vfs.listMultiPart('your_instagram_activity/comments/', 'post_comments_', 'json');
  const comments = [];
  for (const p of commentParts) {
    const arr = await loadJson(p);
    for (const c of asArray(arr, 'comments_media_comments')) {
      const ts = getTimestampSec(c, 'Time');
      if (filterYear && ts !== null && !inYear(ts)) continue;
      comments.push({
        comment: getStringMap(c, 'Comment'),
        mediaOwner: sanitizeHandle(getStringMap(c, 'Media Owner')),
        date: ts ? formatDateInTz(ts, defaultTz) : null,
      });
    }
  }
  const hypeJson = await loadJson('your_instagram_activity/comments/hype.json');
  const hypeItems = asArray(hypeJson, 'comments_story_comments').map((c) => {
    const ts = getTimestampSec(c, 'Time');
    if (filterYear && ts !== null && !inYear(ts)) return null;
    return {
      comment: getStringMap(c, 'Comment'),
      mediaOwner: sanitizeHandle(getStringMap(c, 'Media Owner')),
      date: ts ? formatDateInTz(ts, defaultTz) : null,
    };
  }).filter(Boolean);

  const dmTopCreators = topN(dmSharedCreators, 30);
  const reelsWatchTime = computeWatchTimeFromUtc(viewed.utcList);

  return {
    meta: {
      format: 'json',
      handle,
      displayName: profileName || [...ownerSet][0] || handle,
      ownerCandidates: ownerInfo.candidates,
      ownerConfidence: ownerInfo.confidence,
      bio: profileBio,
      profilePhoto: null,
      privateAccount: profilePrivate,
      emojiPongHighScore: '',
      signupDate: signupUtcMs ? formatDateInTz(signupUtcMs, defaultTz) : (followingMinUtc ? formatDateInTz(followingMinUtc, defaultTz) : ''),
      generatedAtUtc: null,
      requestedStart: filterYear
        ? (msgMinUtc ? formatDateInTz(msgMinUtc, defaultTz) : `${filterYear}-01-01`)
        : (msgMinUtc ? formatDateInTz(msgMinUtc, defaultTz) : (liked.minUtc ? formatDateInTz(liked.minUtc, defaultTz) : null)),
      requestedEnd: filterYear
        ? (msgMaxUtc ? formatDateInTz(msgMaxUtc, defaultTz) : `${filterYear}-12-31`)
        : (msgMaxUtc ? formatDateInTz(msgMaxUtc, defaultTz) : (liked.maxUtc ? formatDateInTz(liked.maxUtc, defaultTz) : null)),
      filterYear: filterYear || null,
      filteredOutCount,
      warnings,
      failedFiles,
      sourceOffsetMin: 0,
      sourceOffsetDetected: true,
      exportTimezoneNote: 'Meta JSON exports store exact Unix timestamps in UTC.',
      sourceFiles: vfs.totalFiles,
      sourceSizeMb: +(vfs.totalBytes / (1024 * 1024)).toFixed(2),
      htmlFiles: detection.jsonCount,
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
      insights: getStringMap(audRec, 'Date Range') || '90d',
    },
    overview: {
      combinedMonthly: [],
      peakDm: { day: 0, hour: 0, count: 0 },
      peakReel: { day: 0, hour: 0, count: 0 },
      overlap,
    },
    messages: {
      totalThreads: threadList.length,
      instagramThreads: threadList.length,
      threadsAppThreads: 0,
      groupThreads: threadList.filter((t) => t.isGroup).length,
      totalMessages,
      totalMetaCards: 0,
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
      hype: { count: hypeItems.length, items: hypeItems.slice(0, 30) },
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
      hasInsights: Boolean(followersTotal > 0 || getStringMap(reachRec, 'Accounts Reached') || getStringMap(interRec, 'Content Interactions')),
      dateRange: getStringMap(audRec, 'Date Range') || '',
      followersTotal,
      followersDelta: '',
      follows90d: parseCount(getStringMap(audRec, 'Follows')),
      unfollows90d: parseCount(getStringMap(audRec, 'Unfollows')),
      overallFollowersDelta: parseCount(getStringMap(audRec, 'Overall followers')),
      cities: parsePctString(getStringMap(audRec, 'Follower Percentage by City')),
      countries: parsePctString(getStringMap(audRec, 'Follower Percentage by Country')),
      ageAll: parsePctString(getStringMap(audRec, 'Follower Percentage by Age for All Genders')),
      menPct: parseFloat(getStringMap(audRec, 'Total Follower Percentage for Men') || '0') || 0,
      womenPct: parseFloat(getStringMap(audRec, 'Total Follower Percentage for Women') || '0') || 0,
      reach: {
        accountsReached: parseCount(getStringMap(reachRec, 'Accounts Reached')),
        delta: getStringMap(reachRec, 'Accounts Reached Delta') || '',
        followersPct: parseFloat(getStringMap(reachRec, 'Followers') || '0') || 0,
        nonFollowersPct: parseFloat(getStringMap(reachRec, 'Non-Followers') || '0') || 0,
        impressions: parseCount(getStringMap(reachRec, 'Impressions')),
        impressionsDelta: getStringMap(reachRec, 'Impressions Delta') || '',
        profileVisits: parseCount(getStringMap(reachRec, 'Profile visits')),
        profileVisitsDelta: getStringMap(reachRec, 'Profile Visits Delta') || '',
      },
      interactions: {
        total: parseCount(getStringMap(interRec, 'Content Interactions')),
        posts: parseCount(getStringMap(interRec, 'Post Interactions')),
        stories: parseCount(getStringMap(interRec, 'Story Interactions')),
        reels: parseCount(getStringMap(interRec, 'Reels Interactions')),
        reelsLikes: parseCount(getStringMap(interRec, 'Reels Likes')),
        reelsShares: parseCount(getStringMap(interRec, 'Reels Shares')),
        storyReplies: parseCount(getStringMap(interRec, 'Story Replies')),
        accountsEngaged: parseCount(getStringMap(interRec, 'Accounts engaged')),
      },
      stories,
    },
    account: {
      connections: {
        followingTotal: followingArr.length,
        followingSince: followingMinUtc ? formatDateInTz(followingMinUtc, defaultTz) : null,
        newFollowersInExport: followersCount,
        recentlyUnfollowed: recentlyUnfollowedCount,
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
        hasArchivedReels: '',
        hasSharedLive: '',
      },
      adsAndTracking: {
        advertisersCount: advList.length,
        advertisersSample: advList.slice(0, 80),
        categories: adCategories,
        topics,
        adsViewed7d: adsViewed.count,
        postsViewed7d: postsViewed.count,
        videosWatched7d: videosWatched.count,
        threadsViewed7d: threadsViewedArr.length,
        threadsViewedOverlapWithPosts,
        watchTime7d: {
          posts: computeWatchTimeFromUtc(postsViewed.utcList),
          videos: computeWatchTimeFromUtc(videosWatched.utcList),
          ads: computeWatchTimeFromUtc(adsViewed.utcList),
        },
        offMeta: {
          businessCount: offApps.length,
          totalEvents: offTotalEvents,
          eventTypes: offEventTypes,
          apps: offApps.slice(0, 20),
        },
      },
      extras: {
        digitalItemsCount,
        starsTransfersCount,
        linkHistoryCount,
        profileSearchesCount,
        threadsOnboarded: '',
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
