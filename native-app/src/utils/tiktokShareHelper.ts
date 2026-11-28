import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { MediaItem } from '../types/media';

async function normalizePhotoIfNeeded(item: MediaItem): Promise<string> {
  if (item.type !== 'PHOTO' || !item.needsNormalization) {
    return item.uri;
  }

  const actions: ImageManipulator.Action[] = [];
  if (item.width > 2160) {
    actions.push({ resize: { width: 2160 } });
  }

  const result = await ImageManipulator.manipulateAsync(item.uri, actions, {
    compress: 0.92,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  if (Platform.OS !== 'web' && FileSystem.cacheDirectory) {
    const sharedDir = `${FileSystem.cacheDirectory}shared_media/`;
    await FileSystem.makeDirectoryAsync(sharedDir, { intermediates: true });
    const outPath = `${sharedDir}${item.id}_tiktok.jpg`;
    await FileSystem.copyAsync({ from: result.uri, to: outPath });
    return outPath;
  }

  return result.uri;
}

export async function isTikTokInstalled(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const schemes = ['snssdk1233://', 'tiktok://', 'musically://'];
  for (const scheme of schemes) {
    try {
      if (await Linking.canOpenURL(scheme)) return true;
    } catch {
      // Ignore query failure safely
    }
  }
  return false;
}

export async function shareItemsToTikTok(items: MediaItem[]): Promise<{
  ok: boolean;
  message: string;
}> {
  if (items.length === 0) {
    return { ok: false, message: 'Chưa có tệp nào được chọn.' };
  }

  const first = items[0];
  const preparedUri = await normalizePhotoIfNeeded(first);

  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const res = await fetch(preparedUri);
        const blob = await res.blob();
        const file = new File([blob], first.name, {
          type: first.type === 'PHOTO' ? 'image/jpeg' : first.mimeType,
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Đăng lên TikTok' });
          return { ok: true, message: 'Đã mở bảng chia sẻ hệ thống.' };
        }
      } catch {
        // Fallback to TikTok web upload
      }
    }
    await Linking.openURL('https://www.tiktok.com/upload');
    return {
      ok: true,
      message: 'Đã mở trang tải lên TikTok trên trình duyệt.',
    };
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    return {
      ok: false,
      message: 'Thiết bị hiện tại không hỗ trợ hộp thoại chia sẻ.',
    };
  }

  const hasTikTok = await isTikTokInstalled();
  await Sharing.shareAsync(preparedUri, {
    mimeType:
      first.type === 'PHOTO' ? 'image/jpeg' : first.mimeType || 'video/mp4',
    dialogTitle: hasTikTok
      ? 'Chọn TikTok để đăng bài'
      : 'Chia sẻ qua ứng dụng hệ thống (chưa thấy TikTok trên máy)',
    UTI: first.type === 'PHOTO' ? 'public.jpeg' : 'public.movie',
  });

  return {
    ok: true,
    message: hasTikTok
      ? 'Đã gửi tệp sang bảng chia sẻ TikTok.'
      : 'Không phát hiện ứng dụng TikTok — đã mở bảng chia sẻ hệ thống an toàn.',
  };
}
