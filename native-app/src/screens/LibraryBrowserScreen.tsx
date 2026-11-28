import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { LibraryEntry, MediaFilter, MediaItem } from '../types/media';
import {
  getSavedDirectoryUri,
  setSavedDirectoryUri,
} from '../data/mediaRepository';
import { detectMediaType, formatFileSize } from '../utils/mediaFormatter';

interface LibraryBrowserScreenProps {
  existingItems: MediaItem[];
  onImportEntries: (entries: LibraryEntry[]) => Promise<void>;
  onBack: () => void;
}

export function LibraryBrowserScreen({
  existingItems,
  onImportEntries,
  onBack,
}: LibraryBrowserScreenProps) {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<MediaFilter>('ALL');

  const existingNames = useMemo(
    () => new Set(existingItems.map((i) => i.name)),
    [existingItems]
  );

  const scanAndroidSafDirectory = async (dirUri: string) => {
    const uris = await FileSystem.StorageAccessFramework.readDirectoryAsync(dirUri);
    const parsed: LibraryEntry[] = [];
    for (const uri of uris.slice(0, 120)) {
      const decoded = decodeURIComponent(uri);
      const name = decoded.split('/').pop() || 'media_file';
      const type = detectMediaType('', name);
      if (!type) continue;
      parsed.push({
        id: uri,
        uri,
        name,
        type,
        mimeType: type === 'VIDEO' ? 'video/mp4' : 'image/jpeg',
        sizeBytes: 0,
        alreadyAdded: existingNames.has(name),
      });
    }
    setEntries(parsed);
  };

  useEffect(() => {
    if (Platform.OS === 'android') {
      getSavedDirectoryUri().then((uri) => {
        if (uri) {
          scanAndroidSafDirectory(uri).catch(() => {});
        }
      });
    }
  }, []);

  const handleChooseDirectory = async () => {
    if (Platform.OS === 'android') {
      const perm =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (perm.granted) {
        await setSavedDirectoryUri(perm.directoryUri);
        await scanAndroidSafDirectory(perm.directoryUri);
      }
      return;
    }

    // iOS & Web safe DocumentPicker multi-selection fallback
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'video/*'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (!result.canceled) {
      const mapped: LibraryEntry[] = result.assets
        .map((asset) => {
          const type = detectMediaType(asset.mimeType || '', asset.name);
          if (!type) return null;
          return {
            id: asset.uri,
            uri: asset.uri,
            name: asset.name,
            type,
            mimeType: asset.mimeType || (type === 'VIDEO' ? 'video/mp4' : 'image/jpeg'),
            sizeBytes: asset.size || 0,
            alreadyAdded: existingNames.has(asset.name),
          };
        })
        .filter((x): x is LibraryEntry => x !== null);
      setEntries(mapped);
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'ALL') return entries;
    return entries.filter((e) => e.type === filter);
  }, [entries, filter]);

  const allSelected =
    filtered.length > 0 && filtered.every((e) => selectedIds.has(e.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((e) => e.id)));
    }
  };

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Quay lại</Text>
        </Pressable>
        <Pressable onPress={handleChooseDirectory} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>
            {entries.length > 0 ? 'Đổi thư mục' : 'Chọn thư mục'}
          </Text>
        </Pressable>
      </View>

      {entries.length > 0 && (
        <View style={styles.toolbar}>
          <View style={styles.filterGroup}>
            {(['ALL', 'VIDEO', 'PHOTO'] as const).map((key) => (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterBtn, filter === key && styles.filterBtnActive]}
              >
                <Text style={styles.filterText}>
                  {key === 'ALL' ? 'Tất cả' : key === 'VIDEO' ? 'Video' : 'Ảnh'}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={toggleSelectAll} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>
                {allSelected ? 'Bỏ chọn' : 'Chọn tất cả'}
              </Text>
            </Pressable>
            <Pressable
              disabled={selectedIds.size === 0}
              onPress={async () => {
                await onImportEntries(entries.filter((e) => selectedIds.has(e.id)));
                onBack();
              }}
              style={[
                styles.primaryBtn,
                selectedIds.size === 0 && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                Thêm ({selectedIds.size})
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const selected = selectedIds.has(item.id);
          return (
            <Pressable
              onPress={() => toggleItem(item.id)}
              style={[
                styles.row,
                selected && { borderColor: '#FF3B5C', borderWidth: 1.5 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.rowTitle}>
                  {item.name}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.type === 'VIDEO' ? 'VIDEO' : 'ẢNH'}
                  {item.sizeBytes > 0 ? ` · ${formatFileSize(item.sizeBytes)}` : ''}
                  {item.alreadyAdded ? ' · Đã thêm' : ''}
                </Text>
              </View>
              <Text style={{ color: selected ? '#FF3B5C' : '#64748B', fontWeight: '700' }}>
                {selected ? 'Đã chọn' : 'Chọn'}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F17', padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  filterGroup: {
    flexDirection: 'row',
    backgroundColor: '#131A26',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  filterBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  filterBtnActive: { backgroundColor: '#1F293D' },
  filterText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  primaryBtn: {
    backgroundColor: '#00B4BD',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#253147',
    backgroundColor: '#131A26',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#131A26',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  rowTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  rowMeta: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
});
