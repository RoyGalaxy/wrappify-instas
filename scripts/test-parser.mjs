// End-to-end verification suite for the shared isomorphic parser.
// Tests: (1) Real local .zip via @zip.js/zip.js, (2) Real extracted folder via Node fs,
// (3) Synthetic JSON export with mojibake + multi-part threads, (4) Invalid/Facebook archive rejection.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobReader, TextWriter, ZipReader, configure } from '@zip.js/zip.js';
import { createVfs } from '../src/parser/vfs.js';
import { parseArchive } from '../src/parser/index.js';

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

function assertVerifiedCounts(label, dataset) {
  console.log(`\n[${label}] Verifying counts...`);
  assert.equal(dataset.meta.format, 'html', 'format');
  assert.equal(dataset.messages.totalThreads, 92, 'totalThreads');
  assert.equal(dataset.messages.totalMessages, 44081, 'totalMessages');
  assert.equal(dataset.messages.totalMetaCards, 5, 'totalMetaCards');
  assert.equal(dataset.messages.instagramThreads, 91, 'instagramThreads');
  assert.equal(dataset.messages.threadsAppThreads, 1, 'threadsAppThreads');
  assert.equal(dataset.messages.groupThreads, 2, 'groupThreads');
  assert.equal(dataset.engagement.liked.count, 367, 'liked.count');
  assert.equal(dataset.engagement.saved.count, 809, 'saved.count');
  assert.equal(dataset.engagement.reelsViewed.count, 10551, 'reelsViewed.count');
  assert.equal(dataset.engagement.reelsViewed.types.reel, 10550, 'reelsViewed.types.reel');
  assert.equal(dataset.engagement.storyLikes.count, 237, 'storyLikes.count');
  assert.equal(dataset.engagement.saved.collections.length, 11, 'saved.collections.length');
  assert.equal(dataset.audience.followersTotal, 151, 'audience.followersTotal');
  assert.equal(dataset.audience.stories.length, 15, 'audience.stories.length');
  assert.equal(dataset.account.connections.followingTotal, 194, 'followingTotal');
  assert.equal(dataset.account.connections.newFollowersInExport, 16, 'newFollowersInExport');
  assert.equal(dataset.account.security.loginsCount, 60, 'loginsCount');
  assert.equal(dataset.account.adsAndTracking.offMeta.totalEvents, 21, 'offMeta.totalEvents');
  assert.equal(dataset.meta.sourceOffsetMin, -480, 'auto-detected UTC-8 offset');
  assert.equal(dataset.meta.sourceOffsetDetected, true, 'offset detected flag');
  assert.ok(dataset.engagement.reelsViewed.watchTime.activeMinutes > 0, 'watchTime');

  // Verify no raw emails or IPv4 addresses leaked into output JSON
  const json = JSON.stringify(dataset);
  assert.equal(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(json), false, 'email leak check');
  assert.equal(/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(json), false, 'IPv4 leak check');

  console.log(
    `[${label}] PASS — handle=@${dataset.meta.handle}, owner="${dataset.meta.displayName}" (${dataset.meta.ownerConfidence}), ` +
    `sent/recv=${dataset.messages.totalSent}/${dataset.messages.totalReceived}, ` +
    `peakDm(IST)=D${dataset.overview.peakDm.day}H${dataset.overview.peakDm.hour} (${dataset.overview.peakDm.count})`
  );
}

function assertVerifiedJsonCounts(label, dataset) {
  console.log(`\n[${label}] Verifying JSON counts...`);
  assert.equal(dataset.meta.format, 'json', 'format');
  assert.ok(dataset.messages.totalThreads > 0, 'totalThreads');
  assert.ok(dataset.messages.totalMessages > 0, 'totalMessages');
  assert.ok(dataset.engagement.reelsViewed.count > 0, 'reelsViewed.count');
  assert.ok(dataset.engagement.reelsViewed.types.reel > 0, 'reelsViewed.types.reel');
  assert.ok(dataset.engagement.reelsViewed.topCreators.length > 0, 'reelsViewed.topCreators');
  assert.ok(dataset.engagement.reelsViewed.topHashtags.length > 0, 'reelsViewed.topHashtags');
  assert.ok(dataset.engagement.reelsViewed.watchTime?.activeMinutes > 0, 'watchTime');
  assert.ok(dataset.engagement.liked.count > 0, 'liked.count');
  assert.ok(dataset.engagement.saved.count > 0, 'saved.count');
  assert.ok(dataset.engagement.saved.collections.length > 0, 'saved.collections');
  assert.ok(dataset.engagement.storyLikes.count > 0, 'storyLikes.count');
  assert.ok(dataset.audience.stories.length > 0, 'audience.stories');
  assert.ok(dataset.account.connections.followingTotal > 0, 'followingTotal');
  assert.ok(dataset.account.adsAndTracking.advertisersCount > 0, 'advertisersCount');
  assert.ok(dataset.account.security.loginsCount > 0, 'loginsCount');
  assert.equal(dataset.meta.sourceOffsetMin, 0, 'JSON UTC offset');
  assert.equal(dataset.meta.sourceOffsetDetected, true, 'offset detected flag');

  // Ensure no IPv4 leaks into parsed JSON output
  const json = JSON.stringify(dataset);
  assert.equal(/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(json), false, 'IPv4 leak check');

  console.log(
    `[${label}] PASS — handle=@${dataset.meta.handle}, owner="${dataset.meta.displayName}", ` +
    `reels=${dataset.engagement.reelsViewed.count} (${dataset.engagement.reelsViewed.watchTime.activeHours}h), ` +
    `liked=${dataset.engagement.liked.count}, saved=${dataset.engagement.saved.count}, ` +
    `msgs=${dataset.messages.totalMessages}`
  );
}

async function testRealZip() {
  const zipFiles = fs.readdirSync(ROOT_DIR).filter((f) => f.endsWith('.zip')).sort();
  if (!zipFiles.length) {
    console.log('[ZIP] Skipped — no local .zip file found.');
    return;
  }
  const { applyTimezoneProjection } = await import('../src/parser/shared.js');
  for (const zipName of zipFiles) {
    const zipPath = path.join(ROOT_DIR, zipName);
    const t0 = Date.now();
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
      const label = `ZIP (${zipName}, ${((Date.now() - t0) / 1000).toFixed(2)}s)`;
      if (dataset.meta.format === 'html') {
        assertVerifiedCounts(label, dataset);
      } else {
        assertVerifiedJsonCounts(label, dataset);
      }
      // Verify timezone re-projection actually works cleanly for both HTML and JSON
      const istPeak = { ...dataset.overview.peakDm };
      applyTimezoneProjection(dataset, 'UTC');
      const utcPeak = { ...dataset.overview.peakDm };
      assert.notDeepEqual(istPeak, utcPeak, `${dataset.meta.format} UTC vs IST peak should differ`);
      console.log(`[TZ:${dataset.meta.format}] Re-projection OK — IST=D${istPeak.day}H${istPeak.hour} -> UTC=D${utcPeak.day}H${utcPeak.hour}`);
    } finally {
      await reader.close();
    }
  }
}

async function testRealFolder() {
  const dirs = fs.readdirSync(ROOT_DIR).filter((f) => f.startsWith('instagram-') && fs.statSync(path.join(ROOT_DIR, f)).isDirectory());
  if (!dirs.length) {
    console.log('[Folder] Skipped — no extracted instagram-* folder found.');
    return;
  }
  const dirPath = path.join(ROOT_DIR, dirs[0]);
  const t0 = Date.now();
  const entries = walkDir(dirPath);
  const vfs = createVfs({
    entries,
    sourceLabel: dirs[0],
    readText: (e) => Promise.resolve(fs.readFileSync(e.fullPath, 'utf8')),
  });
  const dataset = await parseArchive(vfs, { defaultTz: 'Asia/Kolkata' });
  assertVerifiedCounts(`Folder (${dirs[0]}, ${((Date.now() - t0) / 1000).toFixed(2)}s)`, dataset);
}

async function testSyntheticJsonWithMojibake() {
  const files = {
    'instagram-test_user-2026-12-26/personal_information/personal_information/personal_information.json': JSON.stringify({
      profile_user: [{
        string_map_data: {
          Username: { value: 'test_user' },
          Name: { value: 'Sam Test' },
        },
      }],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/messages/inbox/friend_1/message_1.json': JSON.stringify({
      title: 'Friend',
      participants: [{ name: 'Sam Test' }, { name: 'Friend' }],
      messages: [
        {
          sender_name: 'Sam Test',
          timestamp_ms: Date.UTC(2026, 5, 10, 14, 0),
          share: { link: 'https://www.instagram.com/reel/ABC123/?id=99', original_content_owner: 'creator_one' },
          reactions: [{ reaction: '\u00f0\u009f\u0098\u0082', actor: 'Friend' }], // 😂 mojibake
        },
      ],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/messages/inbox/friend_1/message_2.json': JSON.stringify({
      title: 'Friend',
      participants: [{ name: 'Sam Test' }, { name: 'Friend' }],
      messages: [
        { sender_name: 'Friend', timestamp_ms: Date.UTC(2026, 5, 9, 10, 0) },
      ],
    }),
    'instagram-test_user-2026-12-26/connections/followers_and_following/followers_1.json': JSON.stringify([{ string_list_data: [{ value: 'a', timestamp: 1700000000 }] }]),
    'instagram-test_user-2026-12-26/connections/followers_and_following/followers_2.json': JSON.stringify([{ string_list_data: [{ value: 'b', timestamp: 1700000001 }] }]),
    'instagram-test_user-2026-12-26/your_instagram_activity/likes/liked_posts.json': JSON.stringify({
      likes_media_likes: [{ title: 'creator_one', string_list_data: [{ href: 'https://www.instagram.com/reel/ABC123/', timestamp: Math.floor(Date.UTC(2026, 5, 10, 15, 0) / 1000) }] }],
    }),
    'instagram-test_user-2026-12-26/your_instagram_activity/story_interactions/stories_viewed.json': JSON.stringify({
      story_activities_stories_viewed: [{ title: 'creator_one', string_list_data: [{ href: 'https://www.instagram.com/reel/ABC123/', timestamp: Math.floor(Date.UTC(2026, 5, 10, 14, 30) / 1000) }] }],
    }),
  };
  const vfs = createVfs({
    entries: Object.entries(files).map(([p, c]) => ({ path: p, size: c.length, isDirectory: false })),
    sourceLabel: 'instagram-test_user-2026-12-26.zip',
    readText: (e) => Promise.resolve(files[e.path]),
  });
  const ds = await parseArchive(vfs, { defaultTz: 'UTC' });
  assert.equal(ds.meta.format, 'json');
  assert.equal(ds.meta.handle, 'test_user');
  assert.equal(ds.messages.totalMessages, 2, 'multi-part JSON messages');
  assert.equal(ds.messages.totalSent, 1, 'JSON sent');
  assert.equal(ds.messages.totalReceived, 1, 'JSON recv');
  assert.equal(ds.messages.topReactionEmojis[0]?.key, '😂', 'mojibake emoji decoded');
  assert.equal(ds.account.connections.newFollowersInExport, 2, 'multi-part JSON followers');
  assert.equal(ds.engagement.reelsViewed.count, 1, 'legacy JSON reelsViewed');
  assert.equal(ds.overview.overlap.likedAndShared, 1, 'JSON cross-file overlap');
  console.log('[JSON Synthetic] PASS — mojibake, multi-part messages, legacy Reels & followers verified.');
}

async function testInvalidArchiveRejection() {
  const fbFiles = {
    'your_facebook_activity/posts/your_posts_1.html': '<html></html>',
  };
  const vfs = createVfs({
    entries: Object.keys(fbFiles).map((p) => ({ path: p, size: 13, isDirectory: false })),
    readText: (e) => Promise.resolve(fbFiles[e.path]),
  });
  await assert.rejects(() => parseArchive(vfs), /Facebook export/i);
  console.log('[Invalid Archive] PASS — Facebook-only ZIP cleanly rejected.');
}

async function main() {
  await testRealZip();
  await testRealFolder();
  await testSyntheticJsonWithMojibake();
  await testInvalidArchiveRejection();
  console.log('\nAll parser tests passed!');
}

main().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
