import { MediaType } from '../types/media';

export function formatDuration(durationMs: number): string {
  if (!durationMs || durationMs <= 0) return '00:00';
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatResolution(width: number, height: number): string {
  if (!width || !height) return 'Chưa xác định';
  return `${width} × ${height}`;
}

export function detectMediaType(mimeType: string, name: string): MediaType | null {
  const m = mimeType.toLowerCase();
  const n = name.toLowerCase();
  if (m.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(n)) {
    return 'VIDEO';
  }
  if (m.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|bmp|avif)$/i.test(n)) {
    return 'PHOTO';
  }
  return null;
}

export function needsImageNormalization(mimeType: string, name: string, width: number, height: number): boolean {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = name.toLowerCase();
  const nonStandard =
    lowerMime.includes('heic') ||
    lowerMime.includes('heif') ||
    lowerMime.includes('webp') ||
    /\.(heic|heif|webp|bmp|avif)$/i.test(lowerName);
  return nonStandard || width > 2160 || height > 3840;
}
