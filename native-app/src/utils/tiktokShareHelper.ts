import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Linking from 'expo-linking';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';
import { MediaItem } from '../types/media';

const TIKTOK_SCHEMES = [
  'snssdk1180://', // TikTok Vietnam / SEA (Trill)
  'snssdk1233://', // TikTok Global (Musically)
  'tiktokopensdk://',
  'tiktoksharesdk://',
  'tiktok://',
  'musically://',
];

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

export async function findInstalledTikTokScheme(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  for (const scheme of TIKTOK_SCHEMES) {
    try {
      if (await Linking.canOpenURL(scheme)) {
        return scheme;
      }
    } catch {
      // Ignore unqueried schemes safely
    }
  }
  return null;
}

export async function isTikTokInstalled(): Promise<boolean> {
  return (await findInstalledTikTokScheme()) !== null;
}

export async function shareItemsToTikTok(items: MediaItem[]): Promise<{
  ok: boolean;
  message: string;
}> {
  if (items.length === 0) {
    return { ok: false, message: 'Chưa có tệp nào được chọn.' };
  }

  const preparedItems: Array<{ item: MediaItem; uri: string }> = [];
  for (const item of items) {
    const uri = await normalizePhotoIfNeeded(item);
    preparedItems.push({ item, uri });
  }

  if (Platform.OS === 'web') {
    const isIOSBrowser =
      typeof navigator !== 'undefined' &&
      /iPad|iPhone|iPod/.test(navigator.userAgent);

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const files: File[] = [];
        for (const entry of preparedItems) {
          const res = await fetch(entry.uri);
          const blob = await res.blob();
          files.push(
            new File([blob], entry.item.name, {
              type:
                entry.item.type === 'PHOTO'
                  ? 'image/jpeg'
                  : entry.item.mimeType || 'video/mp4',
            })
          );
        }
        const payload: ShareData = isIOSBrowser
          ? { files }
          : { files, title: 'Đăng lên TikTok' };
        if (navigator.canShare?.(payload)) {
          await navigator.share(payload);
          return {
            ok: true,
            message: isIOSBrowser
              ? 'Đã mở bảng chia sẻ iOS. Hãy chọn Lưu vào Ảnh rồi mở ứng dụng TikTok.'
              : 'Đã mở bảng chia sẻ hệ thống.',
          };
        }
      } catch {
        // Fallback below
      }
    }

    await Linking.openURL(
      isIOSBrowser ? 'https://www.tiktok.com/' : 'https://www.tiktok.com/upload'
    );
    return {
      ok: true,
      message: 'Đã mở TikTok trên trình duyệt.',
    };
  }

  // On iOS native, TikTok hides itself from file-based UIDocumentInteractionController / Sharing.shareAsync.
  // Reliable iOS flow: Save normalized media to Photos (writeOnly) + open installed TikTok app directly,
  // with native Share.share({ url }) fallback if Photos permission is declined.
  if (Platform.OS === 'ios') {
    const installedScheme = await findInstalledTikTokScheme();
    const writePerm = await MediaLibrary.requestPermissionsAsync(true);

    if (writePerm.granted) {
      for (const entry of preparedItems) {
        await MediaLibrary.saveToLibraryAsync(entry.uri);
      }
      if (installedScheme) {
        await Linking.openURL(installedScheme);
        return {
          ok: true,
          message: `Đã lưu ${preparedItems.length} tệp chuẩn hóa vào Ảnh và mở TikTok.`,
        };
      }
      // Universal Link opens TikTok if installed even when scheme lookup is restricted
      await Linking.openURL('https://www.tiktok.com/');
      return {
        ok: true,
        message: `Đã lưu ${preparedItems.length} tệp chuẩn hóa vào Ảnh. Hãy chọn từ thư viện trong TikTok.`,
      };
    }

    // Fallback to iOS UIActivityViewController via RN Share (supports url media & Save Video/Image)
    const first = preparedItems[0];
    await Share.share({ url: first.uri });
    return {
      ok: true,
      message: 'Đã mở bảng chia sẻ iOS.',
    };
  }

  // Android: open system chooser / TikTok directly via FileProvider-backed Sharing
  const first = preparedItems[0];
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    return {
      ok: false,
      message: 'Thiết bị hiện tại không hỗ trợ hộp thoại chia sẻ.',
    };
  }

  const installedScheme = await findInstalledTikTokScheme();
  await Sharing.shareAsync(first.uri, {
    mimeType:
      first.item.type === 'PHOTO'
        ? 'image/jpeg'
        : first.item.mimeType || 'video/mp4',
    dialogTitle: installedScheme
      ? 'Chọn TikTok để đăng bài'
      : 'Chia sẻ qua ứng dụng hệ thống',
    UTI: first.item.type === 'PHOTO' ? 'public.jpeg' : 'public.mpeg-4',
  });

  return {
    ok: true,
    message: installedScheme
      ? 'Đã gửi tệp sang bảng chia sẻ TikTok.'
      : 'Đã mở bảng chia sẻ hệ thống an toàn.',
  };
}
