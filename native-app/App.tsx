import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { LibraryEntry, MediaItem } from './src/types/media';
import {
  copyToManagedStorage,
  loadManagedItems,
  removeLocalFiles,
  saveManagedItems,
} from './src/data/mediaRepository';
import { shareItemsToTikTok } from './src/utils/tiktokShareHelper';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryBrowserScreen } from './src/screens/LibraryBrowserScreen';
import { DetailScreen } from './src/screens/DetailScreen';

type RootStackParamList = {
  Home: undefined;
  Library: undefined;
  Detail: { itemId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [items, setItems] = useState<MediaItem[]>([]);

  useEffect(() => {
    loadManagedItems().then(setItems);
  }, []);

  const handleAddAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    const created: MediaItem[] = [];
    for (const asset of assets) {
      const type = asset.type === 'video' ? 'VIDEO' : 'PHOTO';
      const item = await copyToManagedStorage({
        sourceUri: asset.uri,
        name: asset.fileName || `clipflow_${Date.now()}.${type === 'VIDEO' ? 'mp4' : 'jpg'}`,
        type,
        mimeType: asset.mimeType || (type === 'VIDEO' ? 'video/mp4' : 'image/jpeg'),
        sizeBytes: asset.fileSize || 0,
        width: asset.width || 0,
        height: asset.height || 0,
        durationMs: asset.duration || 0,
      });
      created.push(item);
    }
    const next = [...created, ...items];
    setItems(next);
    await saveManagedItems(next);
  };

  const handleImportEntries = async (entries: LibraryEntry[]) => {
    const created: MediaItem[] = [];
    for (const entry of entries) {
      const item = await copyToManagedStorage({
        sourceUri: entry.uri,
        name: entry.name,
        type: entry.type,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        width: 0,
        height: 0,
        durationMs: 0,
      });
      created.push(item);
    }
    const next = [...created, ...items];
    setItems(next);
    await saveManagedItems(next);
  };

  const handleDeleteIds = async (ids: string[]) => {
    const idSet = new Set(ids);
    const toRemove = items.filter((i) => idSet.has(i.id));
    const next = items.filter((i) => !idSet.has(i.id));
    setItems(next);
    await saveManagedItems(next);
    await removeLocalFiles(toRemove);
  };

  const handleClearAll = async () => {
    const prev = items;
    setItems([]);
    await saveManagedItems([]);
    await removeLocalFiles(prev);
  };

  const handleShare = async (targets: MediaItem[]) => {
    const res = await shareItemsToTikTok(targets);
    if (!res.ok) {
      Alert.alert('Thông báo', res.message);
    }
  };

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#0B0F17' },
          headerTintColor: '#FFFFFF',
          contentStyle: { backgroundColor: '#0B0F17' },
        }}
      >
        <Stack.Screen name="Home" options={{ title: 'ClipFlow' }}>
          {({ navigation }) => (
            <HomeScreen
              items={items}
              onAddAssets={handleAddAssets}
              onOpenLibrary={() => navigation.navigate('Library')}
              onOpenDetail={(itemId) => navigation.navigate('Detail', { itemId })}
              onDeleteIds={handleDeleteIds}
              onClearAll={handleClearAll}
              onShareItems={handleShare}
            />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="Library"
          options={{ title: 'Duyệt thư mục thư viện' }}
        >
          {({ navigation }) => (
            <LibraryBrowserScreen
              existingItems={items}
              onImportEntries={handleImportEntries}
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Detail" options={{ title: 'Chi tiết media' }}>
          {({ route, navigation }) => {
            const target = items.find((i) => i.id === route.params.itemId);
            if (!target) return null;
            return (
              <DetailScreen
                item={target}
                onBack={() => navigation.goBack()}
                onDelete={async (id) => handleDeleteIds([id])}
                onShare={async (item) => handleShare([item])}
              />
            );
          }}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
