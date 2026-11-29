// IndexedDB storage for photos (blobs are too big for localStorage).
const DB = 'my-cozy-space';
const STORE = 'photos';
let dbp;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let result;
    const r = fn(store);
    if (r) r.onsuccess = () => { result = r.result; };
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
  }));
}

export const photosGetAll = () => tx('readonly', (s) => s.getAll()).then((r) => (r || []).sort((a, b) => a.order - b.order));
export const photoPut = (p) => tx('readwrite', (s) => s.put(p));
export const photoDelete = (id) => tx('readwrite', (s) => s.delete(id));
export const photosClear = () => tx('readwrite', (s) => s.clear());

export function blobToDataURL(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
}
export async function dataURLToBlob(url) { return (await fetch(url)).blob(); }

// Shrink big phone photos so storage stays light. Browsers apply EXIF orientation.
export async function shrinkImage(file, max = 1400) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    return blob || file;
  } catch {
    return file;
  }
}
