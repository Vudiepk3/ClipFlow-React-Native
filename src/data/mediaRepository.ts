import { LibraryEntry, MediaItem, MediaType } from '../types/media';
import {
  detectMediaType,
  evaluateTikTokCompatibility,
} from '../utils/mediaFormatter';

const DB_NAME = 'clipflow_storage_v1';
const DB_VERSION = 1;
const STORE_ITEMS = 'clipflow_items';
const STORE_PREFS = 'clipflow_prefs';
const DIR_HANDLE_KEY = 'saved_directory_handle';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) {
        db.createObjectStore(STORE_PREFS);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadManagedItems(): Promise<MediaItem[]> {
  try {
    const db = await openDatabase();
    return await new Promise<MediaItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readonly');
      const store = tx.objectStore(STORE_ITEMS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as MediaItem[]) || [];
        items.sort((a, b) => b.addedAt - a.addedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveManagedItems(items: MediaItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback gracefully in restricted private modes
  }
}

export async function deleteManagedItems(ids: string[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage error safely
  }
}

export async function clearAllManagedItems(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage error safely
  }
}

export async function saveDirectoryHandle(
  handle: FileSystemDirectoryHandle
): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PREFS, 'readwrite');
      tx.objectStore(STORE_PREFS).put(handle, DIR_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Some browsers don't allow structured cloning handles
  }
}

export async function loadSavedDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openDatabase();
    return await new Promise<FileSystemDirectoryHandle | null>((resolve) => {
      const tx = db.transaction(STORE_PREFS, 'readonly');
      const req = tx.objectStore(STORE_PREFS).get(DIR_HANDLE_KEY);
      req.onsuccess = () =>
        resolve((req.result as FileSystemDirectoryHandle) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function createPlaceholderThumbnail(type: MediaType, name: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 360, 640);
  grad.addColorStop(0, type === 'VIDEO' ? '#131A26' : '#182232');
  grad.addColorStop(1, '#0B0F17');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 640);

  ctx.fillStyle = type === 'VIDEO' ? '#FF3B5C' : '#00C2C7';
  ctx.beginPath();
  ctx.arc(180, 290, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(type === 'VIDEO' ? 'VIDEO' : 'ẢNH', 180, 296);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 14px sans-serif';
  ctx.fillText(name.slice(0, 26), 180, 360);

  return canvas.toDataURL('image/jpeg', 0.8);
}

async function extractPhotoMetadata(
  file: File
): Promise<{ width: number; height: number; thumbnailUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });

    const maxThumb = 480;
    const scale = Math.min(1, maxThumb / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const tw = Math.max(1, Math.round((img.naturalWidth || 480) * scale));
    const th = Math.max(1, Math.round((img.naturalHeight || 640) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, tw, th);
    }

    return {
      width: img.naturalWidth || 0,
      height: img.naturalHeight || 0,
      thumbnailUrl: ctx ? canvas.toDataURL('image/jpeg', 0.82) : '',
    };
  } catch {
    return {
      width: 0,
      height: 0,
      thumbnailUrl: createPlaceholderThumbnail('PHOTO', file.name),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractVideoMetadata(
  file: File
): Promise<{ width: number; height: number; durationMs: number; thumbnailUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Video metadata timeout')), 5000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Unsupported codec'));
      };
      video.src = objectUrl;
    });

    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    const durationMs = Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : 0;

    let thumbnailUrl = '';
    if (width > 0 && height > 0) {
      try {
        const seekTime = Math.min(1.0, Math.max(0.1, (video.duration || 1) * 0.2));
        await new Promise<void>((resolve) => {
          const t = window.setTimeout(() => resolve(), 2000);
          video.onseeked = () => {
            window.clearTimeout(t);
            resolve();
          };
          video.currentTime = seekTime;
        });

        const maxThumb = 480;
        const scale = Math.min(1, maxThumb / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          thumbnailUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
      } catch {
        thumbnailUrl = '';
      }
    }

    return {
      width,
      height,
      durationMs,
      thumbnailUrl: thumbnailUrl || createPlaceholderThumbnail('VIDEO', file.name),
    };
  } catch {
    return {
      width: 0,
      height: 0,
      durationMs: 0,
      thumbnailUrl: createPlaceholderThumbnail('VIDEO', file.name),
    };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export async function buildMediaItemFromFile(
  file: File,
  sourceLabel = 'Bộ chọn thiết bị'
): Promise<MediaItem | null> {
  const mediaType = detectMediaType(file.type, file.name);
  if (!mediaType) return null;

  let width = 0;
  let height = 0;
  let durationMs = 0;
  let thumbnailUrl = '';

  if (mediaType === 'PHOTO') {
    const meta = await extractPhotoMetadata(file);
    width = meta.width;
    height = meta.height;
    thumbnailUrl = meta.thumbnailUrl;
  } else {
    const meta = await extractVideoMetadata(file);
    width = meta.width;
    height = meta.height;
    durationMs = meta.durationMs;
    thumbnailUrl = meta.thumbnailUrl;
  }

  const mimeType =
    file.type ||
    (mediaType === 'VIDEO' ? 'video/mp4' : 'image/jpeg');

  const compat = evaluateTikTokCompatibility({
    type: mediaType,
    mimeType,
    fileName: file.name,
    width,
    height,
    sizeBytes: file.size,
  });

  return {
    id: generateId('media'),
    name: file.name,
    type: mediaType,
    mimeType,
    sizeBytes: file.size,
    width,
    height,
    durationMs,
    thumbnailUrl,
    addedAt: Date.now(),
    sourceLabel,
    needsNormalization: compat.needsNormalization,
    normalizationNote: compat.note,
    blob: file,
  };
}

export async function buildLibraryEntryFromFile(
  file: File,
  existingKeys: Set<string>
): Promise<LibraryEntry | null> {
  const mediaType = detectMediaType(file.type, file.name);
  if (!mediaType) return null;

  let width = 0;
  let height = 0;
  let durationMs = 0;
  let thumbnailUrl = '';

  if (mediaType === 'PHOTO') {
    const meta = await extractPhotoMetadata(file);
    width = meta.width;
    height = meta.height;
    thumbnailUrl = meta.thumbnailUrl;
  } else {
    const meta = await extractVideoMetadata(file);
    width = meta.width;
    height = meta.height;
    durationMs = meta.durationMs;
    thumbnailUrl = meta.thumbnailUrl;
  }

  const dedupKey = `${file.name}::${file.size}`;
  return {
    id: generateId('lib'),
    name: file.name,
    type: mediaType,
    mimeType: file.type || (mediaType === 'VIDEO' ? 'video/mp4' : 'image/jpeg'),
    sizeBytes: file.size,
    width,
    height,
    durationMs,
    thumbnailUrl,
    file,
    alreadyAdded: existingKeys.has(dedupKey),
  };
}

async function fetchAssetAsBlob(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

async function synthesizeVerticalReelVideo(posterUrl: string): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
  if (!supportedMime) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = posterUrl;
  });

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: supportedMime });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return await new Promise<Blob | null>((resolve) => {
    let frame = 0;
    const totalFrames = 90; // ~3 seconds at 30fps
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: supportedMime.split(';')[0] }));
    };
    recorder.onerror = () => resolve(null);
    recorder.start();

    const draw = () => {
      const progress = frame / totalFrames;
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (img) {
        const zoom = 1 + progress * 0.08;
        const w = canvas.width * zoom;
        const h = canvas.height * zoom;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      }

      const grad = ctx.createLinearGradient(0, 600, 0, 960);
      grad.addColorStop(0, 'rgba(11,15,23,0)');
      grad.addColorStop(1, 'rgba(11,15,23,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 600, 540, 360);

      // Subtle progress bar inside sample clip
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(36, 900, 468, 4);
      ctx.fillStyle = '#FF3B5C';
      ctx.fillRect(36, 900, 468 * progress, 4);

      frame += 1;
      if (frame <= totalFrames) {
        window.setTimeout(draw, 33);
      } else {
        recorder.stop();
      }
    };
    draw();
  });
}

export async function createSampleCreatorMedia(): Promise<MediaItem[]> {
  const base = import.meta.env.BASE_URL;
  const fashionUrl = `${base}src/assets/images/sample_creator_fashion_1795840809001.jpg`;
  const coffeeUrl = `${base}src/assets/images/sample_creator_coffee_1795840808666.jpg`;
  const deskUrl = `${base}src/assets/images/sample_creator_desk_1795840808269.jpg`;

  const [fashionBlob, coffeeBlob, deskBlob, reelBlob] = await Promise.all([
    fetchAssetAsBlob(fashionUrl),
    fetchAssetAsBlob(coffeeUrl),
    fetchAssetAsBlob(deskUrl),
    synthesizeVerticalReelVideo(deskUrl),
  ]);

  const now = Date.now();
  const items: MediaItem[] = [];

  if (reelBlob) {
    const ext = reelBlob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([reelBlob], `studio_setup_bts_9x16.${ext}`, {
      type: reelBlob.type || 'video/webm',
    });
    const videoItem = await buildMediaItemFromFile(file, 'Bộ mẫu ClipFlow');
    if (videoItem) {
      items.push({
        ...videoItem,
        addedAt: now + 30,
      });
    }
  }

  const photoSpecs = [
    {
      name: 'saigon_rooftop_ootd.jpg',
      blob: fashionBlob,
      url: fashionUrl,
      width: 1080,
      height: 1920,
      addedAt: now + 20,
      mimeType: 'image/jpeg',
    },
    {
      name: 'iced_pourover_morning.webp',
      blob: coffeeBlob,
      url: coffeeUrl,
      width: 1080,
      height: 1920,
      addedAt: now + 10,
      mimeType: 'image/webp',
    },
    {
      name: 'creator_desk_lighting.jpg',
      blob: deskBlob,
      url: deskUrl,
      width: 1080,
      height: 1920,
      addedAt: now,
      mimeType: 'image/jpeg',
    },
  ];

  for (const spec of photoSpecs) {
    const compat = evaluateTikTokCompatibility({
      type: 'PHOTO',
      mimeType: spec.mimeType,
      fileName: spec.name,
      width: spec.width,
      height: spec.height,
      sizeBytes: spec.blob?.size || 1_450_000,
    });
    items.push({
      id: generateId('sample'),
      name: spec.name,
      type: 'PHOTO',
      mimeType: spec.mimeType,
      sizeBytes: spec.blob?.size || 1_450_000,
      width: spec.width,
      height: spec.height,
      durationMs: 0,
      thumbnailUrl: spec.url,
      staticAssetUrl: spec.url,
      blob: spec.blob || undefined,
      addedAt: spec.addedAt,
      sourceLabel: 'Bộ mẫu ClipFlow',
      needsNormalization: compat.needsNormalization,
      normalizationNote: compat.note,
    });
  }

  return items;
}
