import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { MediaItem } from '../types/media';
import {
  formatDuration,
  formatFileSize,
  formatResolution,
} from '../utils/mediaFormatter';

interface DetailScreenProps {
  item: MediaItem;
  onBack: () => void;
  onDelete: (id: string) => Promise<void>;
  onShare: (item: MediaItem) => Promise<void>;
}

export function DetailScreen({
  item,
  onBack,
  onDelete,
  onShare,
}: DetailScreenProps) {
  const [muted, setMuted] = useState(false);

  const player = useVideoPlayer(
    item.type === 'VIDEO' ? item.uri : null,
    (instance) => {
      instance.loop = true;
    }
  );

  const handleConfirmDelete = () => {
    Alert.alert(
      'Xác nhận xóa',
      `Gỡ "${item.name}" khỏi danh sách ClipFlow? Tệp gốc trên thiết bị vẫn được giữ nguyên.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận xóa',
          style: 'destructive',
          onPress: async () => {
            if (item.type === 'VIDEO') {
              player.pause();
            }
            await onDelete(item.id);
            onBack();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Pressable onPress={onBack} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Quay lại</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={handleConfirmDelete}
            style={[styles.secondaryBtn, { borderColor: '#FB7185' }]}
          >
            <Text style={[styles.secondaryBtnText, { color: '#FB7185' }]}>
              Xóa
            </Text>
          </Pressable>
          <Pressable onPress={() => onShare(item)} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Chia sẻ TikTok</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <View style={styles.previewBox}>
          {item.type === 'VIDEO' ? (
            <VideoView
              style={styles.media}
              player={player}
              allowsFullscreen
              allowsPictureInPicture={false}
              nativeControls
            />
          ) : (
            <Image
              source={{ uri: item.uri }}
              style={styles.media}
              resizeMode="contain"
            />
          )}
        </View>

        {item.type === 'VIDEO' && (
          <Pressable
            onPress={() => {
              const nextMuted = !muted;
              player.muted = nextMuted;
              setMuted(nextMuted);
            }}
            style={[styles.secondaryBtn, { alignSelf: 'flex-start' }]}
          >
            <Text style={styles.secondaryBtnText}>
              {muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            </Text>
          </Pressable>
        )}

        <View style={styles.metaCard}>
          <Text style={styles.metaHeading}>Thông tin chi tiết</Text>
          <MetaRow label="Tên file" value={item.name} />
          <MetaRow
            label="Thời lượng"
            value={
              item.type === 'VIDEO'
                ? formatDuration(item.durationMs)
                : 'Ảnh tĩnh'
            }
          />
          <MetaRow label="Định dạng" value={item.mimeType} />
          <MetaRow label="Dung lượng" value={formatFileSize(item.sizeBytes)} />
          <MetaRow
            label="Độ phân giải"
            value={formatResolution(item.width, item.height)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F17', padding: 16 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: '#FF3B5C',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#253147',
    backgroundColor: '#131A26',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#E2E8F0', fontSize: 13, fontWeight: '600' },
  previewBox: {
    height: 420,
    backgroundColor: '#000000',
    borderRadius: 16,
    overflow: 'hidden',
  },
  media: { width: '100%', height: '100%' },
  metaCard: {
    backgroundColor: '#131A26',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  metaHeading: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    gap: 12,
  },
  metaLabel: { color: '#94A3B8', fontSize: 13 },
  metaValue: { color: '#F8FAFC', fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
