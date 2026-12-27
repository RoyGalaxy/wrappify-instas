// Unified isomorphic archive parser entrypoint.
import { detectArchive } from './detect.js';
import { parseHtmlExport } from './htmlParser.js';
import { parseJsonExport } from './jsonParser.js';
import { finalizeDataset } from './shared.js';
import { getBrowserTimezone } from './time.js';

export async function parseArchive(vfs, opts = {}) {
  const defaultTz = opts.defaultTz || getBrowserTimezone() || 'UTC';
  const detection = detectArchive(vfs);
  if (!detection.valid) {
    const err = new Error(detection.reason || 'Unsupported archive.');
    err.code = 'INVALID_ARCHIVE';
    throw err;
  }

  const raw =
    detection.format === 'json'
      ? await parseJsonExport(vfs, detection, { ...opts, defaultTz })
      : await parseHtmlExport(vfs, detection, { ...opts, defaultTz });

  return finalizeDataset(raw, defaultTz);
}
