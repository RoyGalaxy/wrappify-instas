// Dedicated Web Worker for extracting & parsing Meta Instagram ZIP archives 100% in-browser.
// Uses @zip.js/zip.js BlobReader so even 500MB–2GB archives only decompress the HTML/JSON files we read
// (plus on-demand owner profile photo & story clips — never DM attachments or sensitive PII files).

import { BlobReader, BlobWriter, TextWriter, ZipReader, configure } from '@zip.js/zip.js';
import { createBrowserFileListVfs, createVfs } from '../parser/vfs.js';
import { parseArchive } from '../parser/index.js';

// We're already inside a Web Worker, so keep zip.js inflation in this worker (no nested workers).
configure({ useWebWorkers: false });

let activeReaders = [];
let activeVfs = null;
let cancelled = false;

async function closeReaders() {
  for (const r of activeReaders) {
    try { await r.close(); } catch { /* ignore */ }
  }
  activeReaders = [];
}

function mimeForPath(p) {
  const lower = String(p || '').toLowerCase();
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function postProgress(stage, detail, current = 0, total = 0) {
  if (!cancelled) {
    self.postMessage({ type: 'progress', stage, detail, current, total });
  }
}

async function openZipFiles(files) {
  await closeReaders();
  const entries = [];
  let totalBytes = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    totalBytes += file.size || 0;
    postProgress(
      'indexing',
      files.length > 1
        ? `Reading ZIP index (${i + 1} / ${files.length}): ${file.name}`
        : `Reading ZIP index: ${file.name}`,
      i,
      files.length
    );
    const reader = new ZipReader(new BlobReader(file), { useWebWorkers: false });
    activeReaders.push(reader);
    const zipEntries = await reader.getEntries();
    for (const ze of zipEntries) {
      if (ze.directory) continue;
      entries.push({
        path: ze.filename,
        size: ze.uncompressedSize || 0,
        isDirectory: false,
        zipEntry: ze,
      });
    }
  }

  return createVfs({
    entries,
    totalBytes,
    totalEntries: entries.length,
    sourceLabel: files.length === 1 ? files[0].name : `${files[0].name} (+${files.length - 1} more)`,
    readText: async (e) => {
      if (cancelled) throw Object.assign(new Error('Cancelled'), { code: 'CANCELLED' });
      try {
        return await e.zipEntry.getData(new TextWriter('utf-8'));
      } catch (err) {
        if (/encrypted|password/i.test(String(err?.message || ''))) {
          throw Object.assign(
            new Error('This ZIP archive is password-protected. Please extract it first or drop the unzipped folder instead.'),
            { code: 'ENCRYPTED_ZIP' }
          );
        }
        throw err;
      }
    },
    readBlob: async (e) => {
      if (cancelled) throw Object.assign(new Error('Cancelled'), { code: 'CANCELLED' });
      return e.zipEntry.getData(new BlobWriter(mimeForPath(e.normPath)));
    },
  });
}

self.onmessage = async (event) => {
  const msg = event.data || {};

  if (msg.type === 'cancel') {
    cancelled = true;
    await closeReaders();
    self.postMessage({ type: 'cancelled' });
    return;
  }

  if (msg.type === 'reset') {
    cancelled = true;
    activeVfs = null;
    await closeReaders();
    self.postMessage({ type: 'reset_done' });
    return;
  }

  if (msg.type === 'get_media') {
    const { requestId, path } = msg;
    if (!activeVfs || !path) {
      self.postMessage({ type: 'media', requestId, blob: null });
      return;
    }
    try {
      const blob = await activeVfs.getBlob(path);
      self.postMessage({ type: 'media', requestId, blob });
    } catch {
      self.postMessage({ type: 'media', requestId, blob: null });
    }
    return;
  }

  if (msg.type === 'parse') {
    cancelled = false;
    const { mode, files, defaultTz, overrideOwnerName } = msg;
    try {
      if (!files || !files.length) {
        throw new Error('No files selected.');
      }

      if (mode === 'folder') {
        postProgress('indexing', `Scanning ${files.length} files in folder…`, 0, 1);
        activeVfs = createBrowserFileListVfs(files, 'Uploaded folder');
      } else {
        activeVfs = await openZipFiles(files);
      }

      if (cancelled) return;

      const dataset = await parseArchive(activeVfs, {
        defaultTz,
        overrideOwnerName: overrideOwnerName || null,
        onProgress: ({ stage, detail, current, total }) => postProgress(stage, detail, current, total),
      });

      if (cancelled) return;

      // Also extract ONLY the owner's profile photo upfront if present (small JPG)
      let profilePhotoBlob = null;
      if (dataset.mediaPaths?.profilePhotoPath) {
        try {
          profilePhotoBlob = await activeVfs.getBlob(dataset.mediaPaths.profilePhotoPath);
        } catch {
          profilePhotoBlob = null;
        }
      }

      self.postMessage({
        type: 'done',
        dataset,
        profilePhotoBlob,
      });
    } catch (err) {
      if (cancelled || err?.code === 'CANCELLED') {
        self.postMessage({ type: 'cancelled' });
        return;
      }
      const message = /invalid.*zip|end of central directory|corrupt/i.test(String(err?.message || ''))
        ? 'Could not read this ZIP file. It may be incomplete or corrupted — please try re-downloading it from Meta.'
        : (err?.message || 'Failed to parse archive.');
      self.postMessage({
        type: 'error',
        code: err?.code || 'PARSE_ERROR',
        message,
      });
    }
  }
};
