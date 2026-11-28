import { MediaItem, MediaType } from '../types/media';

export function formatDuration(durationMs: number): string {
  if (!durationMs || durationMs <= 0) return '00:00';
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatResolution(width: number, height: number): string {
  if (!width || !height) return 'Chưa xác định';
  return `${width} × ${height}`;
}

export function formatMimeLabel(mimeType: string, fileName: string): string {
  const ext = fileName.split('.').pop()?.toUpperCase();
  const normalizedMime = mimeType.toLowerCase();

  if (normalizedMime.includes('heic') || ext === 'HEIC') return 'HEIC';
  if (normalizedMime.includes('heif') || ext === 'HEIF') return 'HEIF';
  if (normalizedMime.includes('webp') || ext === 'WEBP') return 'WEBP';
  if (normalizedMime.includes('jpeg') || normalizedMime.includes('jpg') || ext === 'JPG' || ext === 'JPEG') return 'JPEG';
  if (normalizedMime.includes('png') || ext === 'PNG') return 'PNG';
  if (normalizedMime.includes('mp4') || ext === 'MP4') return 'MP4';
  if (normalizedMime.includes('quicktime') || ext === 'MOV') return 'MOV';
  if (normalizedMime.includes('webm') || ext === 'WEBM') return 'WEBM';
  if (ext && ext.length <= 5) return ext;
  return mimeType.split('/').pop()?.toUpperCase() || 'FILE';
}

export function detectMediaType(mimeType: string, fileName: string): MediaType | null {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();

  if (
    lowerMime.startsWith('video/') ||
    /\.(mp4|mov|m4v|webm|mkv|3gp|avi)$/i.test(lowerName)
  ) {
    return 'VIDEO';
  }
  if (
    lowerMime.startsWith('image/') ||
    /\.(jpe?g|png|webp|heic|heif|bmp|avif)$/i.test(lowerName)
  ) {
    return 'PHOTO';
  }
  return null;
}

export function evaluateTikTokCompatibility(params: {
  type: MediaType;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
}): { needsNormalization: boolean; note: string } {
  const label = formatMimeLabel(params.mimeType, params.fileName);

  if (params.type === 'PHOTO') {
    const nonStandard = ['HEIC', 'HEIF', 'WEBP', 'BMP', 'AVIF'].includes(label);
    const oversized = params.width > 2160 || params.height > 3840 || params.sizeBytes > 18 * 1024 * 1024;
    if (nonStandard && oversized) {
      return {
        needsNormalization: true,
        note: `Sẽ chuẩn hóa từ ${label} và thu gọn độ phân giải sang JPEG chuẩn TikTok`,
      };
    }
    if (nonStandard) {
      return {
        needsNormalization: true,
        note: `Sẽ chuyển đổi từ ${label} sang JPEG tiêu chuẩn khi chia sẻ TikTok`,
      };
    }
    if (oversized) {
      return {
        needsNormalization: true,
        note: 'Ảnh độ phân giải cao — sẽ tối ưu kích thước để tránh lỗi xử lý trên TikTok',
      };
    }
    return {
      needsNormalization: false,
      note: `Đạt chuẩn ${label} tương thích trực tiếp với TikTok`,
    };
  }

  if (label === 'WEBM' || label === 'MKV' || label === 'AVI') {
    return {
      needsNormalization: true,
      note: `Định dạng ${label} — khuyến nghị xuất MP4 (H.264) khi đăng trực tiếp trên di động`,
    };
  }

  return {
    needsNormalization: false,
    note: `Video ${label} sẵn sàng chia sẻ qua TikTok`,
  };
}

export function formatRelativeDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isMediaItemCompatibleWithTikTok(item: MediaItem): boolean {
  return !item.needsNormalization;
}
