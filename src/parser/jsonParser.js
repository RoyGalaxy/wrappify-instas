// Isomorphic JSON parser for Meta's Instagram JSON export.
// Fixes Meta's Latin-1 UTF-8 mojibake and emits the exact same normalized dataset schema as htmlParser.js.
// Strictly parses messages/inbox/ only (ignores message_requests/filtered_threads).

import { formatDateInTz, serializeBuckets } from './time.js';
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

async function readJson(vfs, rel) {
  const txt = await vfs.getText(rel);
  if (!txt) return null;
  try {
    return deepFix(JSON.parse(txt));
  } catch {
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

function extractMediaEntry(entry) {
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
  return { url, shortcode, type, utcMs, username, caption };
}

function parsePctString(str) {
  if (!str) return [];
  return String(str).split(',').map((part) => {
    const m = part.trim().match(/^(.+?):\s*([\d.]+)%$/);
    return m ? { label: m[1].trim(), value: Number(m[2]) } : null;
  }).filter(Boolean);
}

export async function parseJsonExport(vfs, detection, opts = {}) {
  const { onProgress = () => {}, defaultTz = 'UTC', overrideOwnerName = null } = opts;
  const buckets = buildEmptyBucketMap();

  onProgress({ stage: 'profile', detail: 'Reading JSON profile metadata…', current: 0, total: 1 });

  const profJson = await readJson(vfs, 'personal_information/personal_information/personal_information.json');
  const profRec = profJson?.profile_user?.[0] || {};
  const profileName = overrideOwnerName || getStringMap(profRec, 'Name') || '';
  const profileHandle = getStringMap(profRec, 'Username') || '';
  const profileBio = getStringMap(profRec, 'Bio') || '';
  const profilePrivate = getStringMap(profRec, 'Private Account') || '';

  const signupJson = await readJson(vfs, 'security_and_login_information/login_and_profile_creation/signup_details.json');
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
  const dmSharedCreators = {};
  const dmSharedShortcodes = {};
  const dmSharedMeta = {};
  const reactionEmojis = {};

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
    const senderCounts = {};
    const senderBuckets = new Map();
    const threadSendersSet = new Set();

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const data = await readJson(vfs, parts[pIdx]);
      if (!data) continue;
      if (pIdx === 0) {
        title = data.title || folder;
        participants = (data.participants || []).map((p) => p.name).filter(Boolean);
      }
      for (const msg of data.messages || []) {
        const utcMs = Number.isFinite(msg.timestamp_ms) ? msg.timestamp_ms : null;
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
    };
  }).sort((a, b) => b.messages - a.messages);

  const topSharedReels = Object.entries(dmSharedShortcodes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([code, count]) => ({ code, count, ...(dmSharedMeta[code] || {}) }));

  function summarizeList(items, bucketMap, keepShortcodes = true, keepUtcList = false) {
    const creators = {};
    const hashtags = {};
    const types = { reel: 0, post: 0, video: 0, story: 0, profile: 0, other: 0 };
    const codes = keepShortcodes ? new Set() : null;
    const utcList = keepUtcList ? [] : null;
    const recent = [];
    const codeLookup = new Map();
    const urlSet = new Set();
    let minUtc = null;
    let maxUtc = null;
    for (const raw of items || []) {
      const it = extractMediaEntry(raw);
      types[it.type] = (types[it.type] || 0) + 1;
      if (it.username) creators[it.username] = (creators[it.username] || 0) + 1;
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
    return { count: (items || []).length, creators, hashtags, types, codes, utcList, urlSet, recent, codeLookup, minUtc, maxUtc };
  }

  onProgress({ stage: 'engagement', detail: 'Parsing JSON likes, saves & activity…', current: 1, total: 3 });

  const likedJson = await readJson(vfs, 'your_instagram_activity/likes/liked_posts.json');
  const liked = summarizeList(likedJson?.likes_media_likes || [], buckets.liked, true, false);

  const savedJson = await readJson(vfs, 'your_instagram_activity/saved/saved_posts.json');
  const saved = summarizeList(savedJson?.saved_saved_media || [], buckets.saved, true, false);

  const slJson = await readJson(vfs, 'your_instagram_activity/story_interactions/story_likes.json');
  const storyLikes = summarizeList(slJson?.story_activities_story_likes || [], buckets.storyLikes, false, false);

  onProgress({ stage: 'reels', detail: 'Parsing Reels & watch history…', current: 2, total: 3 });
  const viewedJson = await readJson(vfs, 'your_instagram_activity/story_interactions/stories_viewed.json');
  const viewedArr = viewedJson?.story_activities_stories_viewed || viewedJson?.impressions_history_videos_watched || [];
  const viewed = summarizeList(viewedArr, buckets.reelsViewed, true, true);

  const postsViewedJson = await readJson(vfs, 'ads_information/ads_and_topics/posts_viewed.json');
  const postsViewed = summarizeList(postsViewedJson?.impressions_history_posts_seen || [], null, false, true);

  const videosWatchedJson = await readJson(vfs, 'ads_information/ads_and_topics/videos_watched.json');
  const videosWatched = summarizeList(videosWatchedJson?.impressions_history_videos_watched || [], null, false, true);

  const adsViewedJson = await readJson(vfs, 'ads_information/ads_and_topics/ads_viewed.json');
  const adsViewed = summarizeList(adsViewedJson?.impressions_history_ads_seen || [], null, false, true);

  const collJson = await readJson(vfs, 'your_instagram_activity/saved/saved_collections.json');
  const collections = (collJson?.saved_saved_collections || []).map((c) => {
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
    const arr = await readJson(vfs, p);
    if (Array.isArray(arr)) followersCount += arr.length;
  }
  const followingJson = await readJson(vfs, 'connections/followers_and_following/following.json');
  const followingArr = followingJson?.relationships_following || [];
  let followingMinUtc = null;
  for (const f of followingArr) {
    const ts = f?.string_list_data?.[0]?.timestamp;
    if (Number.isFinite(ts) && ts > 0) {
      const ms = ts * 1000;
      if (followingMinUtc === null || ms < followingMinUtc) followingMinUtc = ms;
    }
  }

  const loginJson = await readJson(vfs, 'security_and_login_information/login_and_profile_creation/login_activity.json');
  const loginArr = loginJson?.account_history_login_history || [];
  let loginsCount = 0;
  for (const l of loginArr) {
    const ms = getTimestampSec(l, 'Time');
    if (ms) { loginsCount++; recordBucketUtc(buckets.logins, ms); }
  }
  const logoutJson = await readJson(vfs, 'security_and_login_information/login_and_profile_creation/logout_activity.json');
  const logoutsCount = (logoutJson?.account_history_logout_history || []).length;

  const advJson = await readJson(vfs, 'ads_information/instagram_ads_and_businesses/advertisers_using_your_activity_or_information.json');
  const advList = (advJson?.ig_custom_audiences_all_types || []).map((a) => a.advertiser_name).filter(Boolean);

  const catJson = await readJson(vfs, 'ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.json');
  const adCategories = (catJson?.label_values || []).map((x) => x.label || x.value).filter(Boolean);

  // Audience insights (optional)
  const audJson = await readJson(vfs, 'logged_information/past_instagram_insights/audience_insights.json');
  const audRec = audJson?.organic_insights_audience?.[0] || {};
  const followersTotal = Number(getStringMap(audRec, 'Followers') || 0);

  // Stories (optional)
  const storiesJson = await readJson(vfs, 'your_instagram_activity/media/stories.json');
  const stories = [];
  const storyMediaPaths = {};
  for (const st of storiesJson?.ig_stories || []) {
    const uri = st.uri || '';
    const file = uri ? uri.split('/').pop() : '';
    if (file && uri && vfs.has(uri)) storyMediaPaths[file] = uri;
    stories.push({
      file,
      mediaKind: /\.(?:jpg|jpeg|png)$/i.test(file) ? 'image' : 'video',
      mediaUrl: null,
      caption: st.title || 'Untitled story',
      date: Number.isFinite(st.creation_timestamp) ? formatDateInTz(st.creation_timestamp * 1000, defaultTz) : null,
      reached: 0,
      impressions: 0,
      replies: 0,
    });
  }

  // Comments (optional)
  const commentParts = vfs.listMultiPart('your_instagram_activity/comments/', 'post_comments_', 'json');
  const comments = [];
  for (const p of commentParts) {
    const arr = await readJson(vfs, p);
    for (const c of Array.isArray(arr) ? arr : (arr?.comments_media_comments || [])) {
      const ts = getTimestampSec(c, 'Time');
      comments.push({
        comment: getStringMap(c, 'Comment'),
        mediaOwner: sanitizeHandle(getStringMap(c, 'Media Owner')),
        date: ts ? formatDateInTz(ts, defaultTz) : null,
      });
    }
  }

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
      requestedStart: msgMinUtc ? formatDateInTz(msgMinUtc, defaultTz) : (liked.minUtc ? formatDateInTz(liked.minUtc, defaultTz) : null),
      requestedEnd: msgMaxUtc ? formatDateInTz(msgMaxUtc, defaultTz) : (liked.maxUtc ? formatDateInTz(liked.maxUtc, defaultTz) : null),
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
      totalThreads: inboxThreads.length,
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
      polls: [],
      comments: { count: comments.length, items: comments.slice(0, 30) },
      hype: { count: 0, items: [] },
      likedCommentsCount: 0,
      notInterested: { count: 0, topCreators: [], topHashtags: [] },
      unifiedCreators: makeUnifiedCreators(
        viewed.creators,
        liked.creators,
        saved.creators,
        storyLikes.creators,
        dmTopCreators
      ),
    },
    audience: {
      hasInsights: followersTotal > 0,
      dateRange: getStringMap(audRec, 'Date Range') || '',
      followersTotal,
      followersDelta: '',
      follows90d: Number(getStringMap(audRec, 'Follows') || 0),
      unfollows90d: Number(getStringMap(audRec, 'Unfollows') || 0),
      overallFollowersDelta: Number(getStringMap(audRec, 'Overall followers') || 0),
      cities: parsePctString(getStringMap(audRec, 'Follower Percentage by City')),
      countries: parsePctString(getStringMap(audRec, 'Follower Percentage by Country')),
      ageAll: parsePctString(getStringMap(audRec, 'Follower Percentage by Age for All Genders')),
      menPct: parseFloat(getStringMap(audRec, 'Total Follower Percentage for Men') || '0') || 0,
      womenPct: parseFloat(getStringMap(audRec, 'Total Follower Percentage for Women') || '0') || 0,
      reach: { accountsReached: 0, delta: '', followersPct: 0, nonFollowersPct: 0, impressions: 0, impressionsDelta: '', profileVisits: 0, profileVisitsDelta: '' },
      interactions: { total: 0, posts: 0, stories: 0, reels: 0, reelsLikes: 0, reelsShares: 0, storyReplies: 0, accountsEngaged: 0 },
      stories,
    },
    account: {
      connections: {
        followingTotal: followingArr.length,
        followingSince: followingMinUtc ? formatDateInTz(followingMinUtc, defaultTz) : null,
        newFollowersInExport: followersCount,
        recentlyUnfollowed: 0,
        blocked: 0,
        threadsFollowers: 0,
        threadsFollowing: 0,
      },
      security: {
        loginsCount,
        loginsMonthly: [],
        loginsHeat: [],
        logoutsCount,
        statusChanges: [],
        hasArchivedReels: '',
        hasSharedLive: '',
      },
      adsAndTracking: {
        advertisersCount: advList.length,
        advertisersSample: advList.slice(0, 80),
        categories: adCategories,
        topics: [],
        adsViewed7d: adsViewed.count,
        postsViewed7d: postsViewed.count,
        videosWatched7d: videosWatched.count,
        threadsViewed7d: 0,
        threadsViewedOverlapWithPosts: 0,
        watchTime7d: {
          posts: computeWatchTimeFromUtc(postsViewed.utcList),
          videos: computeWatchTimeFromUtc(videosWatched.utcList),
          ads: computeWatchTimeFromUtc(adsViewed.utcList),
        },
        offMeta: { businessCount: 0, totalEvents: 0, eventTypes: {}, apps: [] },
      },
      extras: {
        digitalItemsCount: 0,
        starsTransfersCount: 0,
        linkHistoryCount: 0,
        profileSearchesCount: 0,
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
