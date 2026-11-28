import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MediaFilter, MediaItem } from '../types/media';
import { formatDuration, formatFileSize, formatResolution } from '../utils/mediaFormatter';

interface HomeScreenProps {
  items: MediaItem[];
  onAddAssets: (assets: ImagePicker.ImagePickerAsset[]) => Promise<void>;
  onOpenLibrary: () => void;
  onOpenDetail: (id: string) => void;
  onDeleteIds: (ids: string[]) => Promise<void>;
  onClearAll: () => Promise<void>;
  onShareItems: (targets: MediaItem[]) => Promise<void>;
}

export function HomeScreen({
  items,
  onAddAssets,
  onOpenLibrary,
  onOpenDetail,
  onDeleteIds,
  onClearAll,
  onShareItems,
}: HomeScreenProps) {
  const { width } = useWindowDimensions();
  const numColumns = width >= 1024 ? 4 : width >= 640 ? 3 : 2;
  const [filter, setFilter] = useState<MediaFilter>('ALL');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return items;
    return items.filter((i) => i.type === filter);
  }, [items, filter]);

  const allSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((i) => i.id)));
    }
  };

  const launchPicker = async (mediaTypes: ('images' | 'videos')[]) => {
    setSheetOpen(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes,
      allowsMultipleSelection: true,
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) {
      await onAddAssets(result.assets);
    }
  };

  const confirmDeleteSelected = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    Alert.alert(
      `Xóa ${ids.length} mục đã chọn?`,
      'Chỉ xóa khỏi danh sách ClipFlow, không làm mất tệp gốc trong thư viện thiết bị.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận xóa',
          style: 'destructive',
          onPress: async () => {
            await onDeleteIds(ids);
            setSelectedIds(new Set());
            setSelectionMode(false);
          },
        },
      ]
    );
  };

  const confirmClearAll = () => {
    Alert.alert(
      'Xóa hết danh sách?',
      'Dọn sạch toàn bộ danh sách quản lý ClipFlow (không làm mất tệp gốc).',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận xóa',
          style: 'destructive',
          onPress: async () => {
            await onClearAll();
            setSelectedIds(new Set());
            setSelectionMode(false);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topActions}>
        <View style={styles.filterGroup}>
          {(['ALL', 'VIDEO', 'PHOTO'] as const).map((key) => (
            <Pressable
              key={key}
              onPress={() => setFilter(key)}
              style={[styles.filterBtn, filter === key && styles.filterBtnActive]}
            >
              <Text
                style={[
                  styles.filterLabel,
                  filter === key && styles.filterLabelActive,
                ]}
              >
                {key === 'ALL' ? 'Tất cả' : key === 'VIDEO' ? 'Video' : 'Ảnh'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.rightActions}>
          {items.length > 0 && (
            <>
              <Pressable
                onPress={() => {
                  if (selectionMode) {
                    setSelectionMode(false);
                    setSelectedIds(new Set());
                  } else {
                    setSelectionMode(true);
                  }
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>
                  {selectionMode ? 'Xong' : 'Chọn nhiều'}
                </Text>
              </Pressable>

              <Pressable onPress={confirmClearAll} style={styles.secondaryBtn}>
                <Text style={[styles.secondaryBtnText, { color: '#FB7185' }]}>
                  Xóa hết
                </Text>
              </Pressable>
            </>
          )}
          <Pressable
            onPress={() => setSheetOpen(true)}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>+ Thêm media</Text>
          </Pressable>
        </View>
      </View>

      {selectionMode && (
        <View style={styles.batchBar}>
          <Pressable onPress={toggleSelectAll} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>
              {allSelected ? 'Bỏ chọn' : 'Chọn tất cả'}
            </Text>
          </Pressable>
          {selectedIds.size > 0 && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() =>
                  onShareItems(items.filter((i) => selectedIds.has(i.id)))
                }
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  Chia sẻ TikTok ({selectedIds.size})
                </Text>
              </Pressable>
              <Pressable
                onPress={confirmDeleteSelected}
                style={[styles.secondaryBtn, { borderColor: '#FB7185' }]}
              >
                <Text style={[styles.secondaryBtnText, { color: '#FB7185' }]}>
                  Xóa ({selectedIds.size})
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {filtered.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Chưa có Video hoặc Ảnh nào</Text>
          <Text style={styles.emptySub}>
            Thêm tệp qua Photo Picker hoặc duyệt thư mục thư viện để chuẩn bị đăng TikTok.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Pressable
              onPress={() => setSheetOpen(true)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Thêm Video & Ảnh</Text>
            </Pressable>
            <Pressable onPress={onOpenLibrary} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Duyệt thư mục</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          key={numColumns}
          data={filtered}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
          columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => {
            const isSelected = selectedIds.has(item.id);
            return (
              <Pressable
                onLongPress={() => {
                  setSelectionMode(true);
                  toggleSelect(item.id);
                }}
                onPress={() =>
                  selectionMode ? toggleSelect(item.id) : onOpenDetail(item.id)
                }
                style={[
                  styles.card,
                  isSelected && { borderColor: '#FF3B5C', borderWidth: 2 },
                ]}
              >
                <Image source={{ uri: item.uri }} style={styles.thumb} />
                <View style={styles.cardOverlay}>
                  <Text style={styles.typeText}>
                    {item.type === 'VIDEO'
                      ? `VIDEO · ${formatDuration(item.durationMs)}`
                      : 'ẢNH'}
                  </Text>
                  <Text numberOfLines={1} style={styles.fileName}>
                    {item.name}
                  </Text>
                  <Text style={styles.metaText}>
                    {formatFileSize(item.sizeBytes)} ·{' '}
                    {formatResolution(item.width, item.height)}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <Modal visible={sheetOpen} transparent animationType="slide">
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSheetOpen(false)}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Thêm Video & Ảnh</Text>
            <Pressable
              onPress={() => {
                setSheetOpen(false);
                onOpenLibrary();
              }}
              style={styles.sheetOption}
            >
              <Text style={styles.sheetOptionText}>
                Duyệt thư mục thư viện (Hỗ trợ Chọn tất cả)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => launchPicker(['images', 'videos'])}
              style={styles.sheetOption}
            >
              <Text style={styles.sheetOptionText}>
                Chọn Video & Ảnh (Photo Picker)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => launchPicker(['videos'])}
              style={styles.sheetOption}
            >
              <Text style={styles.sheetOptionText}>Chỉ chọn Video</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F17', padding: 16 },
  topActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  filterGroup: {
    flexDirection: 'row',
    backgroundColor: '#131A26',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  filterBtnActive: { backgroundColor: '#1F293D' },
  filterLabel: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  filterLabelActive: { color: '#FFFFFF' },
  rightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryBtn: {
    backgroundColor: '#FF3B5C',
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
    paddingVertical: 9,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  batchBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#131A26',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  emptySub: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 340,
  },
  card: {
    flex: 1,
    aspectRatio: 9 / 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#131A26',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  thumb: { width: '100%', height: '100%' },
  cardOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 10,
    backgroundColor: 'rgba(11,15,23,0.78)',
  },
  typeText: { color: '#22D3EE', fontSize: 10, fontWeight: '700' },
  fileName: { color: '#FFFFFF', fontSize: 12, fontWeight: '600', marginTop: 2 },
  metaText: { color: '#CBD5E1', fontSize: 10, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#131A26',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  sheetTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  sheetOption: {
    backgroundColor: '#1A2436',
    padding: 14,
    borderRadius: 12,
  },
  sheetOptionText: { color: '#F1F5F9', fontSize: 14, fontWeight: '600' },
});
