import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { MediaItem } from '../types/media';
import { needsImageNormalization } from '../utils/mediaFormatter';

const ITEMS_KEY = 'clipflow_items_json_v1';
const SAVED_DIR_KEY = 'clipflow_saved_saf_dir_v1';
const LOCAL_MEDIA_DIR = `${FileSystem.documentDirectory || ''}media/`;

async function ensureMediaDir(): Promise<void> {
  if (Platform.OS === 'web' || !FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(LOCAL_MEDIA_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(LOCAL_MEDIA_DIR, { intermediates: true });
  }
}

export async function loadManagedItems(): Promise<MediaItem[]> {
  try {
    const raw = await AsyncStorage.getItem(ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MediaItem[];
    return Array.isArray(parsed) ? parsed.sort((a, b) => b.addedAt - a.addedAt) : [];
  } catch {
    return [];
  }
}

export async function saveManagedItems(items: MediaItem[]): Promise<void> {
  await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export async function copyToManagedStorage(params: {
  sourceUri: string;
  name: string;
  type: 'VIDEO' | 'PHOTO';
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationMs: number;
}): Promise<MediaItem> {
  const id = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let localUri = params.sourceUri;

  if (Platform.OS !== 'web' && FileSystem.documentDirectory) {
    await ensureMediaDir();
    const safeName = params.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dest = `${LOCAL_MEDIA_DIR}${id}_${safeName}`;
    await FileSystem.copyAsync({ from: params.sourceUri, to: dest });
    localUri = dest;
  }

  return {
    id,
    uri: localUri,
    name: params.name,
    type: params.type,
    mimeType: params.mimeType,
    sizeBytes: params.sizeBytes,
    width: params.width,
    height: params.height,
    durationMs: params.durationMs,
    addedAt: Date.now(),
    needsNormalization:
      params.type === 'PHOTO' &&
      needsImageNormalization(params.mimeType, params.name, params.width, params.height),
  };
}

export async function removeLocalFiles(itemsToRemove: MediaItem[]): Promise<void> {
  if (Platform.OS === 'web') return;
  for (const item of itemsToRemove) {
    try {
      if (item.uri.startsWith(LOCAL_MEDIA_DIR)) {
        await FileSystem.deleteAsync(item.uri, { idempotent: true });
      }
    } catch {
      // Ignore cleanup errors safely
    }
  }
}

export async function getSavedDirectoryUri(): Promise<string | null> {
  return AsyncStorage.getItem(SAVED_DIR_KEY);
}

export async function setSavedDirectoryUri(uri: string): Promise<void> {
  await AsyncStorage.setItem(SAVED_DIR_KEY, uri);
}
