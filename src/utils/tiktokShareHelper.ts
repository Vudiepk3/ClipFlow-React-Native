import { MediaItem, PreparedShareFile } from '../types/media';

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

async function resolveItemBlob(item: MediaItem): Promise<Blob> {
  if (item.blob) return item.blob;
  if (item.staticAssetUrl) {
    const response = await fetch(item.staticAssetUrl);
    if (response.ok) return await response.blob();
  }
  throw new Error(`Không thể truy cập dữ liệu của tệp "${item.name}".`);
}

function replaceExtension(fileName: string, newExt: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  const base = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
  return `${base}${newExt}`;
}

async function normalizePhotoBlob(
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<{ file: File; wasNormalized: boolean; note: string }> {
  const lowerMime = mimeType.toLowerCase();
  const isAlreadyStandardJpegOrPng =
    (lowerMime === 'image/jpeg' || lowerMime === 'image/png') &&
    !/\.(heic|heif|webp|bmp|avif)$/i.test(fileName);

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Không thể giải mã định dạng ảnh trên trình duyệt này.'));
      el.src = objectUrl;
    });

    const maxW = 2160;
    const maxH = 3840;
    const scale = Math.min(
      1,
      maxW / Math.max(1, img.naturalWidth),
      maxH / Math.max(1, img.naturalHeight)
    );
    const oversized = scale < 1;

    if (isAlreadyStandardJpegOrPng && !oversized) {
      return {
        file: new File([blob], fileName, { type: lowerMime }),
        wasNormalized: false,
        note: 'Giữ nguyên chuẩn JPEG/PNG gốc',
      };
    }

    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Không khởi tạo được bộ chuyển đổi Canvas.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Chuyển đổi JPEG thất bại.'));
        },
        'image/jpeg',
        0.92
      );
    });

    const outName = replaceExtension(fileName, '_tiktok.jpg');
    return {
      file: new File([outBlob], outName, { type: 'image/jpeg' }),
      wasNormalized: true,
      note: oversized
        ? `Đã thu gọn về ${targetW}×${targetH} và chuẩn hóa JPEG`
        : 'Đã chuyển đổi sang JPEG tiêu chuẩn cho TikTok',
    };
  } catch {
    const fallbackFile = new File([blob], fileName, {
      type: mimeType || 'application/octet-stream',
    });
    return {
      file: fallbackFile,
      wasNormalized: false,
      note: 'Giữ tệp gốc (trình duyệt không giải mã trực tiếp định dạng này)',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareMediaForTikTok(
  items: MediaItem[]
): Promise<PreparedShareFile[]> {
  const results: PreparedShareFile[] = [];

  for (const item of items) {
    const blob = await resolveItemBlob(item);
    if (item.type === 'PHOTO') {
      const normalized = await normalizePhotoBlob(blob, item.name, item.mimeType);
      results.push({
        id: item.id,
        originalName: item.name,
        outputName: normalized.file.name,
        file: normalized.file,
        wasNormalized: normalized.wasNormalized,
        note: normalized.note,
        sizeBytes: normalized.file.size,
      });
    } else {
      const videoFile = new File([blob], item.name, {
        type: item.mimeType || 'video/mp4',
      });
      results.push({
        id: item.id,
        originalName: item.name,
        outputName: item.name,
        file: videoFile,
        wasNormalized: false,
        note: item.needsNormalization
          ? 'Video sẵn sàng tải xuống hoặc mở trong ứng dụng TikTok'
          : 'Đạt chuẩn chia sẻ video TikTok',
        sizeBytes: videoFile.size,
      });
    }
  }

  return results;
}

export function canUseFileShare(files: File[]): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    files.length === 0
  ) {
    return false;
  }
  try {
    // On iOS Safari, passing ONLY { files } is required for media share / Save to Photos
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

export async function triggerNativeShareIfSupported(
  prepared: PreparedShareFile[]
): Promise<{ shared: boolean; reason?: string }> {
  const files = prepared.map((p) => p.file);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      // iOS Safari rejects or hides media targets when title/text are mixed with files.
      // Passing { files } alone ensures "Save Image / Save Video" and media share extensions work.
      const iOS = isIOSDevice();
      const payload: ShareData = iOS
        ? { files }
        : {
            files,
            title: 'Đăng lên TikTok qua ClipFlow',
            text: `${files.length} tệp media đã chuẩn hóa từ ClipFlow`,
          };

      if (navigator.canShare(payload)) {
        await navigator.share(payload);
        return { shared: true };
      }

      // Fallback try with { files } only on non-iOS browsers that disallow title+files
      if (!iOS && navigator.canShare({ files })) {
        await navigator.share({ files });
        return { shared: true };
      }

      return {
        shared: false,
        reason:
          'Trình duyệt hiện tại chưa hỗ trợ chia sẻ trực tiếp tệp. Hãy tải tệp chuẩn rồi mở ứng dụng TikTok.',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { shared: false, reason: 'Đã hủy thao tác chia sẻ.' };
      }
      return {
        shared: false,
        reason:
          'Không thể mở bảng chia sẻ hệ thống trong môi trường hiện tại — hãy lưu tệp chuẩn bên dưới rồi mở TikTok.',
      };
    }
  }

  return {
    shared: false,
    reason:
      'Trình duyệt này không hỗ trợ Web Share tệp — hãy lưu tệp chuẩn bên dưới rồi mở TikTok.',
  };
}

export function downloadPreparedFile(prepared: PreparedShareFile): void {
  const url = URL.createObjectURL(prepared.file);
  const link = document.createElement('a');
  link.href = url;
  link.download = prepared.outputName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
