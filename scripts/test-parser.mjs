// End-to-end verification suite for the shared isomorphic parser.
// Always-run synthetic fixtures cover both HTML and JSON parsers plus audit regressions.
// Optional local .zip / extracted folder checks run only when present on disk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobReader, TextWriter, ZipReader, configure } from '@zip.js/zip.js';
import { createVfs } from '../src/parser/vfs.js';
import { parseArchive } from '../src/parser/index.js';
import { applyTimezoneProjection, formatWindowBadge } from '../src/parser/shared.js';
import { getWatchTimeRange } from '../src/utils/format.js';

configure({ useWebWorkers: false });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function walkDir(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkDir(full, base));
    else {
      const stat = fs.statSync(full);
      out.push({ path: path.relative(base, full), size: stat.size, fullPath: full, isDirectory: false });
    }
  }
  return out;
}

function assertSanityChecks(label, dataset, expectedFormat) {
  assert.equal(dataset.meta.format, expectedFormat, 'format');
  assert.ok(dataset.messages.totalThreads > 0, 'totalThreads');
  assert.ok(dataset.messages.totalMessages > 0, 'totalMessages');
  assert.ok(dataset.engagement.liked.count > 0, 'liked.count');
  assert.ok(dataset.engagement.saved.count > 0, 'saved.count');
  assert.ok(dataset.engagement.reelsViewed.count > 0, 'reelsViewed.count');
  assert.ok(dataset.engagement.reelsViewed.watchTime?.sessionSpanMin > 0, 'watchTime.sessionSpanMin');
  assert.ok(dataset.account.connections.followingTotal > 0, 'followingTotal');
  assert.ok(dataset.account.security.loginsCount > 0, 'loginsCount');
  assert.equal(dataset.meta.sourceOffsetDetected, true, 'offset detected flag');

  // Check every actual string value and key (avoids false positives from JSON.stringify escapes like \n@user.com)
  const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const ipv4Re = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
  const walkCheck = (v) => {
    if (typeof v === 'string') {
      assert.equal(emailRe.test(v), false, 'email leak check');
      assert.equal(ipv4Re.test(v), false, 'IPv4 leak check');
    } else if (Array.isArray(v)) {
      v.forEach(walkCheck);
    } else if (v && typeof v === 'object') {
      for (const [k, val] of Object.entries(v)) {
        assert.equal(emailRe.test(k), false, 'email leak in key');
        walkCheck(val);
      }
    }
  };
  walkCheck(dataset);
  console.log(
    `[${label}] PASS — format=${expectedFormat}, year=${dataset.meta.detectedYear}, ` +
    `msgs=${dataset.messages.totalMessages}, reels=${dataset.engagement.reelsViewed.count}, ` +
    `session=${dataset.engagement.reelsViewed.watchTime.sessionHours}h`
  );
}

async function testLocalZips() {
  const zipFiles = fs.readdirSync(ROOT_DIR).filter((f) => f.endsWith('.zip')).sort();
  if (!zipFiles.length) {
    console.log('[ZIP] Skipped — no local .zip file found.');
    return;
  }
  for (const zipName of zipFiles) {
    const zipPath = path.join(ROOT_DIR, zipName);
    const buf = fs.readFileSync(zipPath);
    const blob = new Blob([buf], { type: 'application/zip' });
    const reader = new ZipReader(new BlobReader(blob), { useWebWorkers: false });
    try {
      const zipEntries = await reader.getEntries();
      const entries = zipEntries
        .filter((ze) => !ze.directory)
        .map((ze) => ({ path: ze.filename, size: ze.uncompressedSize || 0, isDirectory: false, zipEntry: ze }));
      const vfs = createVfs({
        entries,
        totalBytes: blob.size,
        totalEntries: entries.length,
        sourceLabel: zipName,
        readText: (e) => e.zipEntry.getData(new TextWriter('utf-8')),
      });
      const dataset = await parseArchive(vfs, { defaultTz: 'Asia/Kolkata' });
      assertSanityChecks(`ZIP:${dataset.meta.format}`, dataset, dataset.meta.format);
      if (dataset.meta.format === 'json') {
        assert.ok(dataset.account.adsAndTracking.offMeta.totalEvents > 0, 'JSON offMeta parsed');
        assert.ok(dataset.account.connections.threadsFollowers > 0, 'JSON threadsFollowers parsed');
      }
      const istPeak = { ...dataset.overview.peakDm };
      applyTimezoneProjection(dataset, 'UTC');
      assert.notDeepEqual(istPeak, dataset.overview.peakDm, 'TZ re-projection changes peak');
    } finally {
      await reader.close();
    }
  }
}

async function testLocalFolder() {
  const dirs = fs.readdirSync(ROOT_DIR).filter((f) => f.startsWith('instagram-') && fs.statSync(path.join(ROOT_DIR, f)).isDirectory());
  if (!dirs.length) {
    console.log('[Folder] Skipped — no extracted instagram-* folder found.');
    return;
  }
  const dirPath = path.join(ROOT_DIR, dirs[0]);
  const vfs = createVfs({
    entries: walkDir(dirPath),
    sourceLabel: dirs[0],
    readText: (e) => Promise.resolve(fs.readFileSync(e.fullPath, 'utf8')),
  });
  const dataset = await parseArchive(vfs, { defaultTz: 'Asia/Kolkata' });
  assertSanityChecks('Folder:html', dataset, 'html');
}

function makeHtmlPage(mainContent, { title = 'Test', aside = '' } = {}) {
  return `<!doctype html><html><body><header><h1>${title}</h1>${aside}</header><main>${mainContent}</main></body></html>`;
}

function makeHtmlMsgCard(sender, body, ts) {
  return `<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2 class="_3-95 _2pim _a6-h _a6-i">${sender}</h2><div class="_3-95 _a6-p"><div>${body}</div></div><div class="_3-94 _a6-o">${ts}</div></div>`;
}

function makeHtmlMediaCard(url, creator, hashtags, ts) {
  const tagsHtml = hashtags.map((t) => `<div class="_a6-p">${t}</div>`).join('');
  return `<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><table><tr><td class="_a6_q">URL</td><td><a href="${url}">${url}</a></td></tr></table><h2>Hashtags</h2>${tagsHtml}<h2>Owner</h2><table><tr><td class="_a6_q">Username</td><td>${creator}</td></tr></table><div class="_3-94 _a6-o">${ts}</div></div>`;
}

async function testSyntheticHtml() {
  const files = {
    'start_here.html': makeHtmlPage('', { aside: '<aside>Generated on 2026-12-26 for 2019-01-01 to 2026-12-26</aside>' }),
    'personal_information/personal_information/personal_information.html': makeHtmlPage(
      '<table><tr><td class="_a6_q">Username</td><td>demo_user</td></tr><tr><td class="_a6_q">Name</td><td>Profile Name Mismatch</td></tr></table>'
    ),
    'security_and_login_information/login_and_profile_creation/login_activity.html': makeHtmlPage(
      '<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2>2026-06-10T18:00:00+00:00</h2><table><tr><td class="_a6_q">Time</td><td>Jun 10, 2026 10:00 am</td></tr></table></div>'
    ),
    'your_instagram_activity/messages/inbox/friend_1/message_1.html': makeHtmlPage(
      makeHtmlMsgCard('Alice Real', 'hello', 'Jan 15, 2026 10:00 am') +
      makeHtmlMsgCard('Alice Real', 'hi 24h', 'Nov 20, 2026 19:45') +
      makeHtmlMsgCard('Bob Friend', 'You sent an attachment.', 'Nov 21, 2026 8:00 am') +
      makeHtmlMsgCard('Bob Friend', 'old msg', 'Dec 10, 2024 8:00 am'),
      { title: 'Bob Friend +1 555-234-5678' }
    ),
    'your_instagram_activity/likes/liked_posts.html': makeHtmlPage(
      makeHtmlMediaCard('https://www.instagram.com/reel/AAA111/', 'creator_a', ['constructor', 'music'], 'Mar 05, 2026 2:10 pm')
    ),
    'your_instagram_activity/story_interactions/stories_viewed.html': makeHtmlPage(
      makeHtmlMediaCard('https://www.instagram.com/reel/AAA111/', 'creator_v', [], 'Mar 01, 2026 1:00 pm') +
      makeHtmlMediaCard('https://www.instagram.com/reel/BBB222/', 'creator_v', [], 'Mar 04, 2026 1:00 pm')
    ),
    'your_instagram_activity/media/stories.html': makeHtmlPage(
      '<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2>Story caption</h2><img src="media/other/s1.webp" /><div class="_3-94 _a6-o">Apr 10, 2026 9:00 am</div></div>'
    ),
    'logged_information/past_instagram_insights/audience_insights.html': makeHtmlPage(
      '<table><tr><td class="_a6_q">Followers</td><td>1,234</td></tr><tr><td class="_a6_q">Follows</td><td>1,010</td></tr></table>'
    ),
    'your_instagram_activity/comments/post_comments_1.html': makeHtmlPage(
      '<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><table><tr><td class="_a6_q">Comment</td><td>call +1 415 555 9876</td></tr><tr><td class="_a6_q">Media Owner</td><td>creator_a</td></tr><tr><td class="_a6_q">Time</td><td>Apr 12, 2026 11:00 am</td></tr></table></div>'
    ),
    'media/other/s1.webp': 'fake',
  };
  const vfs = createVfs({
    entries: Object.entries(files).map(([p, c]) => ({ path: p, size: c.length, isDirectory: false })),
    sourceLabel: 'instagram-demo_user-2026-12-26.zip',
    readText: (e) => Promise.resolve(files[e.path]),
  });
  const ds = await parseArchive(vfs, { defaultTz: 'UTC' });
  assert.equal(ds.meta.format, 'html');
  assert.equal(ds.meta.detectedYear, '2026');
  assert.equal(ds.messages.totalMessages, 3, '2024 filtered out; 24h timestamp accepted');
  assert.equal(ds.meta.ownerConfidence, 'low', 'unmatched profileName lowers confidence (H1)');
  assert.ok(ds.meta.ownerCandidates.length >= 2, 'owner candidates populated (H1)');
  assert.equal(ds.messages.totalSent, 2, 'single-thread spoof marker ignored; Bob Friend is not treated as owner (L15)');
  assert.equal(ds.messages.totalReceived, 1, 'Bob Friend message counted as received (L15)');
  assert.equal(ds.audience.followersTotal, 1234, 'comma followers parsed (M2)');
  assert.equal(ds.audience.hasInsights, true, 'audience insights enabled for 1,234 (M2)');
  assert.equal(ds.engagement.liked.topHashtags.find((h) => h.key === 'constructor')?.count, 1, '#constructor safe (L1)');
  assert.equal(ds.engagement.unifiedCreators.byLiked.every((c) => c.liked > 0), true, 'zero-count creators filtered (L2)');
  assert.equal(ds.audience.stories[0]?.mediaKind, 'image', '.webp story is image (L6)');
  assert.equal(ds.messages.monthly.length, 11, 'gap months filled Jan..Nov (M10)');
  assert.equal(ds.engagement.reelsViewed.daily.length, 4, 'gap days filled Mar 1..4 (M10)');
  assert.equal(ds.engagement.comments.items[0]?.comment.includes('9876'), false, 'phone redacted in comment (M6)');
  assert.equal(ds.messages.threads[0]?.name.includes('5678'), false, 'phone redacted in thread title (M6)');
  assert.ok(ds.meta.redactedPhones >= 2, 'redactedPhones counted');
  console.log('[HTML Synthetic] PASS — H1, H3, H4(24h), M2, M6, M10, L1, L2, L6, L15 verified.');
}

async function testNonEnglishHtmlWarning() {
  const files = {
    'your_instagram_activity/messages/inbox/friend_1/message_1.html': makeHtmlPage(
      makeHtmlMsgCard('Anna', 'hallo', '24. Dez. 2026 19:49'),
      { title: 'Anna' }
    ),
  };
  const vfs = createVfs({
    entries: Object.entries(files).map(([p, c]) => ({ path: p, size: c.length, isDirectory: false })),
    sourceLabel: 'instagram-de_user-2026-12-26.zip',
    readText: (e) => Promise.resolve(files[e.path]),
  });
  const ds = await parseArchive(vfs, { defaultTz: 'UTC' });
  assert.equal(ds.messages.totalMessages, 0);
  assert.ok(ds.meta.warnings.some((w) => /English/i.test(w)), 'warns on unreadable non-English dates (H4)');
  console.log('[HTML Non-English] PASS — warning emitted when dates are unreadable.');
}

async function testSyntheticJson() {
  const files = {
    'instagram-test_user-2026-12-26/personal_information/personal_information/personal_information.json': JSON.stringify({
      profile_user: [{ string_map_data: { Username: { value: 'test_user' }, Name: { value: 'Sam Test' } } }],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/messages/inbox/friend_1/message_1.json': JSON.stringify({
      title: 'Friend',
      participants: [{ name: 'Sam Test' }, { name: 'Friend' }],
      messages: [
        {
          sender_name: 'Sam Test',
          timestamp_ms: Date.UTC(2026, 0, 10, 14, 0),
          share: { link: 'https://www.instagram.com/reel/ABC123/?id=99', original_content_owner: 'creator_one' },
          reactions: [{ reaction: '\u00f0\u009f\u0098\u0082', actor: 'Friend' }],
        },
        { sender_name: 'Friend', timestamp_ms: Date.UTC(2027, 0, 2, 10, 0) }, // Jan 2 next year (H2)
      ],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/messages/inbox/friend_1/message_2.json': JSON.stringify({
      title: 'Friend',
      participants: [{ name: 'Sam Test' }, { name: 'Friend' }],
      messages: [{ sender_name: 'Friend', timestamp_ms: Date.UTC(2026, 10, 9, 10, 0) }],
    }),
    'instagram-test_user-2026-12-26/connections/followers_and_following/followers_1.json': JSON.stringify([{ string_list_data: [{ value: 'a', timestamp: 1700000000 }] }]),
    'instagram-test_user-2026-12-26/connections/followers_and_following/followers_2.json': JSON.stringify([{ string_list_data: [{ value: 'b', timestamp: 1700000001 }] }]),
    'instagram-test_user-2026-12-26/your_instagram_activity/likes/liked_posts.json': '{not valid json', // M4
    'instagram-test_user-2026-12-26/your_instagram_activity/story_interactions/stories_viewed.json': JSON.stringify({
      story_activities_stories_viewed: [{ title: 'creator_one', string_list_data: [{ href: 'https://www.instagram.com/reel/ABC123/', timestamp: Math.floor(Date.UTC(2026, 5, 10, 14, 30) / 1000) }] }],
    }),
    'instagram-test_user-2026-12-26/logged_information/past_instagram_insights/audience_insights.json': JSON.stringify({
      organic_insights_audience: [{ string_map_data: { Followers: { value: '1,234' } } }],
    }),
    'instagram-test_user-2026-12-26/apps_and_websites_off_of_instagram/apps_and_websites/your_activity_off_meta_technologies.json': JSON.stringify([
      { title: 'ExampleApp', label_values: [{ label: 'Events', vec: [{ dict: [{ label: 'Event', value: 'PAGE_VIEW' }] }] }] },
    ]),
    'instagram-test_user-2026-12-26/your_instagram_activity/threads/followers.json': JSON.stringify({
      text_post_app_text_post_app_followers: [{ title: 't1', string_list_data: [{ value: 't1', timestamp: 1700000000 }] }],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/threads/following.json': JSON.stringify({
      text_post_app_text_post_app_following: [{ title: 't2', string_list_data: [{ value: 't2', timestamp: 1700000000 }] }],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/threads/threads_viewed.json': JSON.stringify({
      text_post_app_text_post_app_posts_seen: [{ string_map_data: { URL: { href: 'https://www.instagram.com/p/XYZ/' } } }],
    }),
    'instagram-test_user-2026-12-26/security_and_login_information/login_and_profile_creation/profile_status_changes.json': JSON.stringify({
      account_history_account_active_status_changes: [{ string_map_data: { Time: { timestamp: 1780000000 }, 'Activation Type': { value: 'reactivate' } } }],
    }),
    'instagram-test_user-2026-12-26/preferences/your_topics/your_ads_see_more/see_less_topics.json': JSON.stringify([
      { timestamp: 1780000000, label_values: [{ label: 'Update time', timestamp_value: 1780000000 }] },
    ]),
    'instagram-test_user-2026-12-26/logged_information/link_history/link_history.json': JSON.stringify([{ timestamp: 1780000000, label_values: [] }]),
    'instagram-test_user-2026-12-26/logged_information/recent_searches/profile_searches.json': JSON.stringify({ searches_user: [{ title: 'u1' }] }),
  };
  const vfs = createVfs({
    entries: Object.entries(files).map(([p, c]) => ({ path: p, size: c.length, isDirectory: false })),
    sourceLabel: 'instagram-test_user-2026-12-26.zip',
    readText: (e) => Promise.resolve(files[e.path]),
  });
  const ds = await parseArchive(vfs, { defaultTz: 'UTC' });
  assert.equal(ds.meta.format, 'json');
  assert.equal(ds.meta.detectedYear, '2026', 'Jan 2 2027 excluded; year stays 2026 (H2)');
  assert.equal(ds.messages.totalMessages, 2, 'multi-part 2026 messages kept; 2027 filtered');
  assert.equal(ds.messages.totalSent, 1);
  assert.equal(ds.messages.totalReceived, 1);
  assert.equal(ds.messages.topReactionEmojis[0]?.key, '😂', 'mojibake emoji decoded');
  assert.equal(ds.messages.monthly.length, 11, 'gap months filled Jan..Nov (M10)');
  assert.equal(ds.account.connections.newFollowersInExport, 2);
  assert.equal(ds.engagement.reelsViewed.count, 1);
  assert.equal(ds.audience.followersTotal, 1234, 'JSON comma followers parsed (M2)');
  assert.equal(ds.meta.failedFiles.length, 1, 'corrupt JSON tracked in failedFiles (M4)');
  assert.equal(ds.account.adsAndTracking.offMeta.totalEvents, 1, 'JSON offMeta parsed (M3)');
  assert.equal(ds.account.connections.threadsFollowers, 1, 'JSON threadsFollowers parsed (M3)');
  assert.equal(ds.account.connections.threadsFollowing, 1, 'JSON threadsFollowing parsed (M3)');
  assert.equal(ds.account.adsAndTracking.threadsViewed7d, 1, 'JSON threadsViewed parsed (M3)');
  assert.equal(ds.account.security.statusChanges.length, 1, 'JSON statusChanges parsed (M3)');
  assert.equal(ds.account.adsAndTracking.topics.length, 1, 'JSON topics parsed (M3)');
  assert.equal(ds.account.extras.linkHistoryCount, 1, 'JSON linkHistory parsed (M3)');
  assert.equal(ds.account.extras.profileSearchesCount, 1, 'JSON profileSearches parsed (M3)');
  console.log('[JSON Synthetic] PASS — H2, M2, M3, M4, M10, mojibake, multi-part verified.');
}

async function testYearFallbackAndHelpers() {
  const files = {
    'your_instagram_activity/messages/inbox/old/message_1.json': JSON.stringify({
      title: 'Old',
      participants: [{ name: 'A' }, { name: 'B' }],
      messages: [
        { sender_name: 'A', timestamp_ms: Date.UTC(2024, 3, 1, 10, 0) },
        { sender_name: 'B', timestamp_ms: Date.UTC(2024, 5, 1, 10, 0) },
        { sender_name: 'A', timestamp_ms: Date.UTC(2025, 0, 2, 10, 0) },
      ],
    }),
  };
  const vfs = createVfs({
    entries: Object.entries(files).map(([p, c]) => ({ path: p, size: c.length, isDirectory: false })),
    sourceLabel: 'instagram-old_user-2025-01-02.zip',
    readText: (e) => Promise.resolve(files[e.path]),
  });
  const ds = await parseArchive(vfs, { defaultTz: 'UTC' });
  assert.equal(ds.meta.detectedYear, '2024', 'fallback picks dominant activity year (H2)');
  assert.ok(ds.meta.warnings.some((w) => /2026/.test(w)), 'warns when no 2026 data found');

  assert.equal(formatWindowBadge(Date.UTC(2019, 0, 1), Date.UTC(2026, 11, 31)), '8 yrs', 'multi-year badge (H3)');
  const shortWt = getWatchTimeRange({ items: 40, elapsedDays: 0.05 }, 40);
  assert.equal(shortWt.canForecast, false, 'short watch log disables forecast (L5)');
  assert.equal(shortWt.lowYrHrs, null, 'no absurd yearly forecast on short log (L5)');
  console.log('[Helpers & Fallback] PASS — dominant year fallback, window badge, short watch guard verified.');
}

async function testInvalidArchiveRejection() {
  const fbFiles = { 'your_facebook_activity/posts/your_posts_1.html': '<html></html>' };
  const vfs = createVfs({
    entries: Object.keys(fbFiles).map((p) => ({ path: p, size: 13, isDirectory: false })),
    readText: (e) => Promise.resolve(fbFiles[e.path]),
  });
  await assert.rejects(() => parseArchive(vfs), /Facebook export/i);
  console.log('[Invalid Archive] PASS — Facebook-only ZIP cleanly rejected.');
}

async function main() {
  await testSyntheticHtml();
  await testNonEnglishHtmlWarning();
  await testSyntheticJson();
  await testYearFallbackAndHelpers();
  await testInvalidArchiveRejection();
  await testLocalZips();
  await testLocalFolder();
  console.log('\nAll parser tests passed!');
}

main().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
