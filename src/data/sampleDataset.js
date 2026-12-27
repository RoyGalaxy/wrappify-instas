// 100% synthetic sample dataset so visitors can preview Wrappify-Insta before downloading their ZIP.
import { finalizeDataset } from '../parser/shared.js';
import { addBucket, serializeBuckets } from '../parser/time.js';

export function buildSampleDataset(defaultTz = 'UTC') {
  const bTotal = new Map();
  const bSent = new Map();
  const bRecv = new Map();
  const bReels = new Map();
  const bLiked = new Map();
  const bSaved = new Map();
  const bSl = new Map();
  const bLog = new Map();

  // Deterministic pseudo-random generator
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const endMs = Date.UTC(2026, 11, 26, 12, 0);
  const startMs = Date.UTC(2025, 11, 26, 12, 0);

  for (let d = 0; d < 365; d++) {
    const dayBase = startMs + d * 86400 * 1000;
    const wave = 1 + 0.35 * Math.sin((d / 365) * Math.PI * 2);
    const msgs = Math.round((45 + rand() * 55) * wave);
    for (let i = 0; i < msgs; i++) {
      // Cluster toward evenings/nights UTC
      const h = (12 + Math.floor(rand() * 14)) % 24;
      const ms = dayBase + h * 3600 * 1000 + (rand() < 0.5 ? 0 : 1800 * 1000);
      addBucket(bTotal, ms, 1);
      if (rand() < 0.46) addBucket(bSent, ms, 1);
      else addBucket(bRecv, ms, 1);
    }
    if (rand() < 0.72) addBucket(bLiked, dayBase + Math.floor(rand() * 24) * 3600 * 1000, 1 + Math.floor(rand() * 2));
    if (rand() < 0.85) addBucket(bSaved, dayBase + Math.floor(rand() * 24) * 3600 * 1000, 1 + Math.floor(rand() * 3));
    if (rand() < 0.42) addBucket(bSl, dayBase + Math.floor(rand() * 24) * 3600 * 1000, 1);
    if (rand() < 0.16) addBucket(bLog, dayBase + Math.floor(rand() * 24) * 3600 * 1000, 1);
  }

  for (let d = 0; d < 30; d++) {
    const dayBase = endMs - (30 - d) * 86400 * 1000;
    const count = 180 + Math.floor(rand() * 160);
    for (let i = 0; i < count; i++) {
      const h = Math.random() < 0.55 ? (17 + Math.floor(rand() * 6)) : Math.floor(rand() * 24);
      addBucket(bReels, dayBase + h * 3600 * 1000, 1);
    }
  }

  const raw = {
    meta: {
      format: 'html',
      handle: 'alex.demo',
      displayName: 'Alex Rivera',
      ownerCandidates: ['Alex Rivera'],
      ownerConfidence: 'high',
      bio: 'Coffee, cameras, and weekend hikes (synthetic sample profile).',
      profilePhoto: null,
      privateAccount: 'False',
      emojiPongHighScore: '14',
      signupDate: '2020-05-14',
      generatedAtUtc: '2026-12-26T12:00Z',
      requestedStart: '2025-12-26',
      requestedEnd: '2026-12-26',
      sourceOffsetMin: -480,
      sourceOffsetDetected: true,
      exportTimezoneNote: 'Synthetic sample dataset with exact UTC buckets.',
      sourceFiles: 312,
      sourceSizeMb: 48.2,
      htmlFiles: 128,
      emptySections: 9,
      sections: {
        profile: true,
        messages: true,
        liked: true,
        saved: true,
        collections: true,
        reelsViewed: true,
        storyLikes: true,
        polls: true,
        comments: true,
        stories: true,
        audienceInsights: true,
        followers: true,
        following: true,
        logins: true,
        advertisers: true,
        offMeta: true,
      },
      isSample: true,
    },
    mediaPaths: { profilePhotoPath: null, storyMediaPaths: {} },
    windows: {
      messages: '1 yr',
      liked: '1 yr',
      saved: '1 yr',
      reelsViewed: '30d',
      feed7d: '7d',
      insights: 'Sep 27 – Dec 25',
    },
    overview: {
      combinedMonthly: [],
      peakDm: { day: 0, hour: 0, count: 0 },
      peakReel: { day: 0, hour: 0, count: 0 },
      overlap: {
        viewedAndLiked: 48,
        viewedAndSaved: 112,
        viewedAndShared: 164,
        likedAndSaved: 93,
        likedAndShared: 71,
        savedAndShared: 145,
        allFour: 22,
        likedSavedShared: [],
      },
    },
    messages: {
      totalThreads: 46,
      instagramThreads: 45,
      threadsAppThreads: 1,
      groupThreads: 3,
      totalMessages: [...bTotal.values()].reduce((a, b) => a + b, 0),
      totalMetaCards: 4,
      totalSent: [...bSent.values()].reduce((a, b) => a + b, 0),
      totalReceived: [...bRecv.values()].reduce((a, b) => a + b, 0),
      totalSharedLinks: 8940,
      totalReactions: 6420,
      totalImages: 124,
      totalVideos: 18,
      totalAudio: 31,
      totalPdf: 2,
      minUtcMs: startMs,
      maxUtcMs: endMs,
      heat: [],
      monthly: [],
      threads: [
        { id: 't1', name: 'Weekend Crew', source: 'instagram', isGroup: true, participantCount: 5, messages: 6420, sent: 2810, received: 3610, sharedLinks: 3210, reactions: 1940, images: 24, videos: 5, audio: 4, pdfs: 0, firstDate: '2025-12-27', lastDate: '2026-12-26' },
        { id: 't2', name: 'Maya Chen', source: 'instagram', isGroup: false, participantCount: 2, messages: 4890, sent: 2340, received: 2550, sharedLinks: 1820, reactions: 1210, images: 38, videos: 4, audio: 11, pdfs: 0, firstDate: '2025-12-26', lastDate: '2026-12-25' },
        { id: 't3', name: 'Jordan Brooks', source: 'instagram', isGroup: false, participantCount: 2, messages: 3410, sent: 1620, received: 1790, sharedLinks: 980, reactions: 880, images: 19, videos: 2, audio: 6, pdfs: 1, firstDate: '2026-01-04', lastDate: '2026-12-24' },
        { id: 't4', name: 'Design Study Group', source: 'instagram', isGroup: true, participantCount: 4, messages: 2290, sent: 1020, received: 1270, sharedLinks: 1140, reactions: 640, images: 14, videos: 1, audio: 0, pdfs: 1, firstDate: '2026-02-11', lastDate: '2026-12-21' },
        { id: 't5', name: 'Sam Patel', source: 'instagram', isGroup: false, participantCount: 2, messages: 1980, sent: 910, received: 1070, sharedLinks: 640, reactions: 510, images: 11, videos: 3, audio: 7, pdfs: 0, firstDate: '2026-01-19', lastDate: '2026-12-22' },
        { id: 't6', name: 'Priya Nair', source: 'threads', isGroup: false, participantCount: 2, messages: 312, sent: 148, received: 164, sharedLinks: 94, reactions: 88, images: 3, videos: 0, audio: 1, pdfs: 0, firstDate: '2026-08-03', lastDate: '2026-12-18' },
      ],
      topReactionEmojis: [
        { key: '😂', count: 2410 },
        { key: '❤️', count: 1890 },
        { key: '🔥', count: 740 },
        { key: '😭', count: 520 },
        { key: '👍', count: 380 },
        { key: '💀', count: 260 },
        { key: '🙏', count: 140 },
        { key: '✨', count: 80 },
      ],
      topSharedCreators: [
        { key: 'film.daily', count: 186 },
        { key: 'minimal.spaces', count: 142 },
        { key: 'coffee.lab', count: 118 },
        { key: 'trail.journal', count: 96 },
      ],
      topSharedReels: [
        { code: 'DEMO101', url: '', creator: 'film.daily', count: 6 },
        { code: 'DEMO202', url: '', creator: 'coffee.lab', count: 5 },
        { code: 'DEMO303', url: '', creator: 'minimal.spaces', count: 4 },
        { code: 'DEMO404', url: '', creator: 'trail.journal', count: 3 },
      ],
    },
    engagement: {
      liked: {
        count: [...bLiked.values()].reduce((a, b) => a + b, 0),
        types: { reel: 312, post: 89, video: 0, story: 0, profile: 0, other: 0 },
        topCreators: [
          { key: 'film.daily', count: 34 },
          { key: 'minimal.spaces', count: 28 },
          { key: 'coffee.lab', count: 22 },
          { key: 'synth.notes', count: 18 },
        ],
        topHashtags: [
          { key: 'photography', count: 74 },
          { key: 'filmmaking', count: 58 },
          { key: 'design', count: 46 },
          { key: 'specialtycoffee', count: 31 },
          { key: 'hiking', count: 24 },
        ],
        monthly: [],
        heat: [],
        minUtcMs: startMs,
        maxUtcMs: endMs,
        recent: [],
      },
      saved: {
        count: [...bSaved.values()].reduce((a, b) => a + b, 0),
        types: { reel: 540, post: 118, video: 0, story: 0, profile: 0, other: 0 },
        topCreators: [
          { key: 'minimal.spaces', count: 42 },
          { key: 'coffee.lab', count: 35 },
          { key: 'ui.archive', count: 29 },
          { key: 'film.daily', count: 26 },
        ],
        topHashtags: [
          { key: 'uiux', count: 68 },
          { key: 'interiordesign', count: 52 },
          { key: 'recipes', count: 41 },
          { key: 'travel', count: 37 },
          { key: 'architecture', count: 29 },
        ],
        monthly: [],
        heat: [],
        minUtcMs: startMs,
        maxUtcMs: endMs,
        collections: [
          { name: 'Design inspiration', type: 'Default', privacy: 'Private', updated: '2026-12-19', itemCount: 148 },
          { name: 'Cafe spots', type: 'Custom', privacy: 'Private', updated: '2026-11-30', itemCount: 74 },
          { name: 'Recipes to cook', type: 'Custom', privacy: 'Private', updated: '2026-12-08', itemCount: 62 },
          { name: 'Travel itinerary', type: 'Custom', privacy: 'Private', updated: '2026-10-14', itemCount: 41 },
        ],
        recent: [],
      },
      reelsViewed: {
        count: [...bReels.values()].reduce((a, b) => a + b, 0),
        types: { reel: [...bReels.values()].reduce((a, b) => a + b, 0), post: 0, video: 0, story: 0, profile: 0, other: 0 },
        topCreators: [
          { key: 'film.daily', count: 240 },
          { key: 'coffee.lab', count: 190 },
          { key: 'minimal.spaces', count: 165 },
          { key: 'trail.journal', count: 128 },
          { key: 'synth.notes', count: 94 },
        ],
        topHashtags: [
          { key: 'reels', count: 1840 },
          { key: 'photography', count: 612 },
          { key: 'design', count: 498 },
          { key: 'coffee', count: 411 },
          { key: 'travel', count: 320 },
          { key: 'cinema', count: 274 },
        ],
        daily: [],
        heat: [],
        minUtcMs: endMs - 30 * 86400 * 1000,
        maxUtcMs: endMs,
        watchTime: {
          items: [...bReels.values()].reduce((a, b) => a + b, 0),
          elapsedDays: 30,
          activeMinutes: 1940,
          activeHours: 32.3,
          sessionSpanMin: 2680,
          sessionHours: 44.7,
          sessions: 142,
          avgSessionMin: 18.9,
          longestSessionMin: 94,
          itemsPerActiveMin: 4.1,
          avgSecPerItem: 14.6,
          activeHoursPerDay: 1.08,
          estActiveHoursPerYear: 393,
          estSessionHoursPerYear: 544,
          estActiveDaysPerYear: 16.4,
          minUtcMs: endMs - 30 * 86400 * 1000,
          maxUtcMs: endMs,
        },
      },
      storyLikes: {
        count: [...bSl.values()].reduce((a, b) => a + b, 0),
        topCreators: [
          { key: 'maya.captures', count: 24 },
          { key: 'jordan.b', count: 19 },
          { key: 'coffee.lab', count: 14 },
        ],
        monthly: [],
      },
      polls: [
        { question: 'Morning pour-over or espresso?', options: ['Pour-over', 'Espresso'], owner: 'coffee.lab', date: '2026-11-12' },
        { question: 'Weekend hike destination?', options: ['Coastal ridge', 'Pine loop', 'Stay in'], owner: 'trail.journal', date: '2026-09-04' },
      ],
      comments: {
        count: 14,
        items: [
          { comment: 'That lighting at golden hour is unreal', mediaOwner: 'film.daily', date: '2026-12-10' },
          { comment: 'Saving this spot for next trip!', mediaOwner: 'coffee.lab', date: '2026-10-22' },
        ],
      },
      hype: { count: 2, items: [{ comment: 'Huge congrats on the launch', mediaOwner: 'maya.captures', date: '2026-08-18' }] },
      likedCommentsCount: 11,
      notInterested: { count: 8, topCreators: [], topHashtags: [] },
      unifiedCreators: {
        byAll: [
          { username: 'film.daily', viewed: 240, liked: 34, saved: 26, storyLiked: 4, dmShared: 186, score: 646 },
          { username: 'minimal.spaces', viewed: 165, liked: 28, saved: 42, storyLiked: 2, dmShared: 142, score: 581 },
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118, score: 518 },
          { username: 'trail.journal', viewed: 128, liked: 16, saved: 19, storyLiked: 8, dmShared: 96, score: 364 },
        ],
        byLiked: [
          { username: 'film.daily', viewed: 240, liked: 34, saved: 26, storyLiked: 4, dmShared: 186 },
          { username: 'minimal.spaces', viewed: 165, liked: 28, saved: 42, storyLiked: 2, dmShared: 142 },
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118 },
        ],
        bySaved: [
          { username: 'minimal.spaces', viewed: 165, liked: 28, saved: 42, storyLiked: 2, dmShared: 142 },
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118 },
          { username: 'film.daily', viewed: 240, liked: 34, saved: 26, storyLiked: 4, dmShared: 186 },
        ],
        byViewed: [
          { username: 'film.daily', viewed: 240, liked: 34, saved: 26, storyLiked: 4, dmShared: 186 },
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118 },
          { username: 'minimal.spaces', viewed: 165, liked: 28, saved: 42, storyLiked: 2, dmShared: 142 },
        ],
        byStoryLiked: [
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118 },
          { username: 'trail.journal', viewed: 128, liked: 16, saved: 19, storyLiked: 8, dmShared: 96 },
        ],
        byDmShared: [
          { username: 'film.daily', viewed: 240, liked: 34, saved: 26, storyLiked: 4, dmShared: 186 },
          { username: 'minimal.spaces', viewed: 165, liked: 28, saved: 42, storyLiked: 2, dmShared: 142 },
          { username: 'coffee.lab', viewed: 190, liked: 22, saved: 35, storyLiked: 14, dmShared: 118 },
        ],
      },
    },
    audience: {
      hasInsights: true,
      dateRange: 'Sep 27 – Dec 25',
      followersTotal: 642,
      followersDelta: '+34 vs prior 90 days',
      follows90d: 89,
      unfollows90d: 55,
      overallFollowersDelta: 34,
      cities: [
        { label: 'London', value: 22.4 },
        { label: 'New York', value: 18.1 },
        { label: 'Toronto', value: 11.5 },
        { label: 'San Francisco', value: 8.9 },
      ],
      countries: [
        { label: 'United Kingdom', value: 31.2 },
        { label: 'United States', value: 29.8 },
        { label: 'Canada', value: 14.3 },
      ],
      ageAll: [
        { label: '18-24', value: 36.4 },
        { label: '25-34', value: 44.2 },
        { label: '35-44', value: 14.1 },
        { label: '45-54', value: 5.3 },
      ],
      menPct: 54.2,
      womenPct: 45.8,
      reach: {
        accountsReached: 418,
        delta: '+12% vs prior 90 days',
        followersPct: 78,
        nonFollowersPct: 22,
        impressions: 924,
        impressionsDelta: '+18%',
        profileVisits: 142,
        profileVisitsDelta: '+9%',
      },
      interactions: {
        total: 128,
        posts: 32,
        stories: 64,
        reels: 32,
        reelsLikes: 24,
        reelsShares: 8,
        storyReplies: 19,
        accountsEngaged: 86,
      },
      stories: [
        { file: 'sample-1.mp4', mediaKind: 'video', mediaUrl: null, caption: 'Morning mist over the harbor', date: '2026-12-12', reached: 284, impressions: 392, replies: 11, forward: 210, exited: 18, nextStory: 24 },
        { file: 'sample-2.mp4', mediaKind: 'video', mediaUrl: null, caption: 'Weekend pour-over experiment', date: '2026-11-04', reached: 241, impressions: 318, replies: 7, forward: 180, exited: 14, nextStory: 19 },
      ],
    },
    account: {
      connections: {
        followingTotal: 384,
        followingSince: '2020-05-14',
        newFollowersInExport: 52,
        recentlyUnfollowed: 8,
        blocked: 3,
        threadsFollowers: 48,
        threadsFollowing: 91,
      },
      security: {
        loginsCount: [...bLog.values()].reduce((a, b) => a + b, 0),
        loginsMonthly: [],
        loginsHeat: [],
        logoutsCount: 28,
        statusChanges: [{ action: 'Reactivated', date: '2026-07-09' }],
        hasArchivedReels: 'Yes',
        hasSharedLive: 'No',
      },
      adsAndTracking: {
        advertisersCount: 4210,
        advertisersSample: ['Field Coffee Roasters', 'Nordic Lens Co.', 'Trailhead Outfitters', 'Studio Mono', 'Analog Film Club', 'Atlas Books', 'Veloce Cycles', 'Paper & Ink Supply'],
        categories: ['Photography', 'Specialty Coffee', 'Minimalist Design', 'Outdoor Recreation', 'Indie Cinema', 'Architecture', 'Travel', 'Software Tools'],
        topics: [{ topic: 'Topic preference update #1', date: '2026-11-18' }],
        adsViewed7d: 26,
        postsViewed7d: 88,
        videosWatched7d: 194,
        threadsViewed7d: 42,
        threadsViewedOverlapWithPosts: 18,
        watchTime7d: {
          posts: { activeMinutes: 38, activeHours: 0.6, estActiveHoursPerYear: 33 },
          videos: { activeMinutes: 96, activeHours: 1.6, estActiveHoursPerYear: 83 },
          ads: { activeMinutes: 22, activeHours: 0.4, estActiveHoursPerYear: 19 },
        },
        offMeta: {
          businessCount: 14,
          totalEvents: 29,
          eventTypes: { PAGE_VIEW: 18, VIEW_CONTENT: 7, CUSTOM: 4 },
          apps: [
            { name: 'Nordic Lens Store', eventCount: 7, events: ['PAGE_VIEW'] },
            { name: 'Trailhead Gear', eventCount: 5, events: ['VIEW_CONTENT'] },
            { name: 'Field Coffee', eventCount: 4, events: ['PAGE_VIEW'] },
            { name: 'Atlas Books', eventCount: 3, events: ['CUSTOM'] },
          ],
        },
      },
      extras: {
        digitalItemsCount: 2,
        starsTransfersCount: 0,
        linkHistoryCount: 9,
        profileSearchesCount: 14,
        threadsOnboarded: 'Jul 2023',
      },
    },
    timeBuckets: {
      messagesTotal: serializeBuckets(bTotal),
      messagesSent: serializeBuckets(bSent),
      messagesRecv: serializeBuckets(bRecv),
      reelsViewed: serializeBuckets(bReels),
      liked: serializeBuckets(bLiked),
      saved: serializeBuckets(bSaved),
      storyLikes: serializeBuckets(bSl),
      logins: serializeBuckets(bLog),
    },
  };

  return finalizeDataset(raw, defaultTz);
}
