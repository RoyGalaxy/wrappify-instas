// Optional client-side IndexedDB persistence for the sanitized summary JSON only.
// Never stores raw ZIP files, DMs, emails, IPs, contacts, or media files.

const DB_NAME = 'wrappify-insta-local';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const KEY = 'current';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRememberedDataset(dataset) {
  const db = await openDb();
  // Strip any ephemeral blob URLs before saving.
  const copy = structuredClone(dataset);
  if (copy.meta) copy.meta.profilePhoto = null;
  if (copy.audience?.stories) {
    copy.audience.stories = copy.audience.stories.map((s) => ({ ...s, mediaUrl: null }));
  }
  const record = {
    savedAt: new Date().toISOString(),
    dataset: copy,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, KEY);
    tx.oncomplete = () => { db.close(); resolve(record.savedAt); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export async function loadRememberedDataset() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  } catch {
    return null;
  }
}

export async function clearRememberedDataset() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(KEY);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return false;
  }
}
