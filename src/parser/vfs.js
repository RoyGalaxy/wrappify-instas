// Virtual File System (VFS) abstraction & path normalization for Meta Instagram exports.
// Handles flat ZIPs, single wrapper folders (instagram-user-date/), split multi-ZIPs,
// extracted folders (FileList), and legacy paths without `your_instagram_activity/`.

const KNOWN_TOP_DIRS = new Set([
  'your_instagram_activity',
  'ads_information',
  'apps_and_websites_off_of_instagram',
  'connections',
  'logged_information',
  'personal_information',
  'preferences',
  'security_and_login_information',
  'media',
  'files',
  // Legacy Meta export top-level dirs
  'messages',
  'likes',
  'saved',
  'comments',
  'story_interactions',
  'followers_and_following',
  'past_instagram_insights',
  'login_and_profile_creation',
]);

export function normalizeArchivePath(rawPath) {
  const clean = String(rawPath || '').replace(/\\/g, '/').replace(/^\.?\//, '');
  if (!clean) return '';
  const segs = clean.split('/').filter(Boolean);
  // Strip any leading wrapper folder(s) before a known Meta export root entry.
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i].toLowerCase();
    if (s === 'start_here.html' || KNOWN_TOP_DIRS.has(s)) {
      return segs.slice(i).join('/');
    }
  }
  return segs.join('/');
}

// Legacy path aliases (older Meta exports omitted `your_instagram_activity/`, `connections/`, etc.)
const LEGACY_PREFIXES = [
  ['your_instagram_activity/', ''],
  ['connections/', ''],
  ['logged_information/', ''],
  ['security_and_login_information/', ''],
  ['personal_information/', ''],
];

export function createVfs({ entries, readText, readBlob, totalBytes = 0, totalEntries = 0, sourceLabel = 'Archive' }) {
  // Map normalized lowercase path -> canonical entry descriptor
  const map = new Map();
  const originalPaths = [];
  for (const e of entries) {
    if (!e || e.isDirectory) continue;
    const norm = normalizeArchivePath(e.path);
    if (!norm) continue;
    const key = norm.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { ...e, normPath: norm });
      originalPaths.push(norm);
    }
  }

  function resolve(rel) {
    const key = String(rel || '').replace(/\\/g, '/').replace(/^\.?\//, '').toLowerCase();
    if (map.has(key)) return map.get(key);
    for (const [modern, legacy] of LEGACY_PREFIXES) {
      if (key.startsWith(modern)) {
        const alt = legacy + key.slice(modern.length);
        if (map.has(alt)) return map.get(alt);
      }
    }
    return null;
  }

  function has(rel) {
    return Boolean(resolve(rel));
  }

  function list() {
    return originalPaths;
  }

  function listByPrefix(prefix) {
    const p = String(prefix || '').replace(/\\/g, '/').toLowerCase();
    const out = originalPaths.filter((x) => x.toLowerCase().startsWith(p));
    if (out.length) return out;
    for (const [modern, legacy] of LEGACY_PREFIXES) {
      if (p.startsWith(modern)) {
        const alt = legacy + p.slice(modern.length);
        const altOut = originalPaths.filter((x) => x.toLowerCase().startsWith(alt));
        if (altOut.length) return altOut;
      }
    }
    return [];
  }

  function listMatching(re) {
    return originalPaths.filter((x) => re.test(x));
  }

  function listMultiPart(prefix, baseName, ext) {
    // e.g. prefix="connections/followers_and_following/", baseName="followers_", ext="html"
    const dir = String(prefix || '').toLowerCase();
    const escBase = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escBase}(\\d+)\\.${ext}$`, 'i');
    const matches = [];
    for (const p of listByPrefix(dir)) {
      const idx = p.lastIndexOf('/');
      const parent = idx >= 0 ? p.slice(0, idx + 1).toLowerCase() : '';
      const file = idx >= 0 ? p.slice(idx + 1) : p;
      // Match strictly inside target dir (or its legacy alias)
      const parentOk = parent === dir || LEGACY_PREFIXES.some(([m, l]) => dir.startsWith(m) && parent === l + dir.slice(m.length));
      if (!parentOk) continue;
      const m = file.match(re);
      if (m) matches.push({ path: p, part: Number(m[1]) });
    }
    matches.sort((a, b) => a.part - b.part);
    return matches.map((m) => m.path);
  }

  function listInboxThreads(ext) {
    // STRICTLY inbox/ only (per product decision). Supports message_1..N.<ext>.
    const re = new RegExp(`^(?:your_instagram_activity/)?messages/inbox/([^/]+)/message_(\\d+)\\.${ext}$`, 'i');
    const threads = new Map();
    for (const p of originalPaths) {
      const m = p.match(re);
      if (!m) continue;
      const folder = m[1];
      const part = Number(m[2]);
      if (!threads.has(folder)) threads.set(folder, []);
      threads.get(folder).push({ path: p, part });
    }
    const result = [];
    for (const folder of [...threads.keys()].sort()) {
      const parts = threads.get(folder).sort((a, b) => a.part - b.part).map((x) => x.path);
      result.push({ folder, parts });
    }
    return result;
  }

  async function getText(rel) {
    const entry = resolve(rel);
    if (!entry) return '';
    return readText(entry);
  }

  async function getBlob(rel) {
    const entry = resolve(rel);
    if (!entry || !readBlob) return null;
    return readBlob(entry);
  }

  function getSize(rel) {
    const entry = resolve(rel);
    return entry?.size || 0;
  }

  return {
    has,
    resolve,
    list,
    listByPrefix,
    listMatching,
    listMultiPart,
    listInboxThreads,
    getText,
    getBlob,
    getSize,
    totalBytes: totalBytes || entries.reduce((sum, e) => sum + (e?.size || 0), 0),
    totalFiles: totalEntries || originalPaths.length,
    sourceLabel,
  };
}

// Browser FileList adapter (for dropped/selected extracted folder via webkitdirectory).
export function createBrowserFileListVfs(fileList, sourceLabel = 'Folder') {
  const files = [...fileList];
  const entries = files.map((file) => ({
    path: file.webkitRelativePath || file.name,
    size: file.size,
    isDirectory: false,
    file,
  }));
  const totalBytes = files.reduce((s, f) => s + (f.size || 0), 0);
  return createVfs({
    entries,
    totalBytes,
    totalEntries: entries.length,
    sourceLabel,
    readText: (e) => e.file.text(),
    readBlob: (e) => Promise.resolve(e.file),
  });
}
