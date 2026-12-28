// Unified isomorphic archive parser entrypoint.
import { detectArchive } from './detect.js';
import { parseHtmlExport } from './htmlParser.js';
import { parseJsonExport } from './jsonParser.js';
import { finalizeDataset } from './shared.js';
import { getBrowserTimezone } from './time.js';

export async function parseArchive(vfs, opts = {}) {
  const defaultTz = opts.defaultTz || getBrowserTimezone() || 'UTC';
  const requestedFilterYear = opts.filterYear === undefined ? 2026 : opts.filterYear;
  const detection = detectArchive(vfs);
  if (!detection.valid) {
    const err = new Error(detection.reason || 'Unsupported archive.');
    err.code = 'INVALID_ARCHIVE';
    throw err;
  }

  const run = (filterYear) =>
    detection.format === 'json'
      ? parseJsonExport(vfs, detection, { ...opts, defaultTz, filterYear })
      : parseHtmlExport(vfs, detection, { ...opts, defaultTz, filterYear });

  let raw = await run(requestedFilterYear);
  const keptActivity =
    (raw.messages?.totalMessages || 0) +
    (raw.engagement?.liked?.count || 0) +
    (raw.engagement?.saved?.count || 0) +
    (raw.engagement?.reelsViewed?.count || 0) +
    (raw.engagement?.storyLikes?.count || 0);

  if (requestedFilterYear && keptActivity === 0 && (raw.meta?.filteredOutCount || 0) > 0) {
    raw = await run(null);
    raw.meta.warnings = [
      ...(raw.meta.warnings || []),
      `No activity found in ${requestedFilterYear}; showing all exported dates instead.`,
    ];
  }

  return finalizeDataset(raw, defaultTz);
}
