import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderOpen, Layers, LayoutGrid, Plus } from 'lucide-react';
import { AppScreen, MediaItem } from './types/media';
import {
  buildMediaItemFromFile,
  clearAllManagedItems,
  createSampleCreatorMedia,
  deleteManagedItems,
  loadManagedItems,
  saveManagedItems,
} from './data/mediaRepository';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryBrowserScreen } from './screens/LibraryBrowserScreen';
import { DetailScreen } from './screens/DetailScreen';
import { PlatformScreen } from './screens/PlatformScreen';
import { AddMediaSheet } from './components/AddMediaSheet';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ShareModal } from './components/ShareModal';

type DeleteConfirmationState =
  | { mode: 'single'; ids: [string]; title: string; description: string }
  | { mode: 'batch'; ids: string[]; title: string; description: string }
  | { mode: 'clear-all'; ids: string[]; title: string; description: string }
  | null;

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('clipflow_theme');
      if (saved) return saved === 'dark';
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [shareItems, setShareItems] = useState<MediaItem[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<DeleteConfirmationState>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync theme class on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('clipflow_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Load persisted items from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadManagedItems()
      .then((loaded) => {
        if (active) {
          setItems(loaded);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const handleImportFiles = useCallback(
    async (files: FileList | File[], sourceLabel: string) => {
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;
      setIsBusy(true);

      try {
        const built: MediaItem[] = [];
        const existingKeys = new Set(
          items.map((i) => `${i.name}::${i.sizeBytes}`)
        );

        for (const file of fileArray) {
          const key = `${file.name}::${file.size}`;
          if (existingKeys.has(key)) continue;
          const item = await buildMediaItemFromFile(file, sourceLabel);
          if (item) {
            built.push(item);
            existingKeys.add(key);
          }
        }

        if (built.length > 0) {
          await saveManagedItems(built);
          setItems((prev) => [...built, ...prev]);
          showToast(`Đã thêm ${built.length} tệp vào danh sách ClipFlow.`);
        } else {
          showToast('Các tệp được chọn đã có trong danh sách hoặc chưa đúng định dạng Video/Ảnh.');
        }
      } catch {
        showToast('Không thể đọc một số tệp đã chọn. Vui lòng thử lại.');
      } finally {
        setIsBusy(false);
      }
    },
    [items, showToast]
  );

  const handleLoadSamplePack = useCallback(async () => {
    setIsBusy(true);
    try {
      const samples = await createSampleCreatorMedia();
      if (samples.length > 0) {
        await saveManagedItems(samples);
        setItems((prev) => [...samples, ...prev]);
        showToast(`Đã nạp ${samples.length} tệp mẫu sẵn sàng xem trước & chia sẻ TikTok.`);
      }
    } catch {
      showToast('Không thể tạo bộ media mẫu trên trình duyệt này.');
    } finally {
      setIsBusy(false);
    }
  }, [showToast]);

  const activeDetailItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  // If user deletes currently viewed detail item externally, recover cleanly
  useEffect(() => {
    if (screen === 'detail' && !activeDetailItem) {
      setScreen('home');
      setSelectedItemId(null);
    }
  }, [screen, activeDetailItem]);

  const handleRequestDeleteSingle = (id: string) => {
    const target = items.find((i) => i.id === id);
    setDeleteDialog({
      mode: 'single',
      ids: [id],
      title: 'Xác nhận xóa tệp khỏi danh sách?',
      description: target
        ? `Tệp "${target.name}" sẽ được gỡ khỏi ClipFlow và dọn tệp tạm nội bộ. Tệp gốc trong thư viện thiết bị vẫn được giữ nguyên.`
        : 'Tệp sẽ được gỡ khỏi danh sách quản lý ClipFlow mà không làm mất tệp gốc.',
    });
  };

  const handleRequestDeleteSelected = (ids: string[]) => {
    if (ids.length === 0) return;
    setDeleteDialog({
      mode: 'batch',
      ids,
      title: `Xóa ${ids.length} mục đã chọn?`,
      description: `${ids.length} tệp sẽ được gỡ khỏi danh sách đăng bài ClipFlow (không làm mất tệp gốc trong thư viện thiết bị).`,
    });
  };

  const handleRequestClearAll = () => {
    if (items.length === 0) return;
    setDeleteDialog({
      mode: 'clear-all',
      ids: items.map((i) => i.id),
      title: 'Xóa hết danh sách quản lý?',
      description: `Toàn bộ ${items.length} tệp trong danh sách ClipFlow sẽ được dọn sạch. Thao tác này không làm mất bất kỳ tệp gốc nào trên thiết bị của bạn.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog) return;
    const current = deleteDialog;
    setDeleteDialog(null);

    if (current.mode === 'clear-all') {
      await clearAllManagedItems();
      setItems([]);
      setSelectedItemId(null);
      setScreen('home');
      showToast('Đã dọn sạch toàn bộ danh sách quản lý ClipFlow.');
      return;
    }

    const idSet = new Set(current.ids);
    await deleteManagedItems(current.ids);
    setItems((prev) => prev.filter((item) => !idSet.has(item.id)));

    if (current.mode === 'single' && screen === 'detail') {
      setSelectedItemId(null);
      setScreen('home');
    }
    showToast(`Đã xóa ${current.ids.length} mục khỏi danh sách.`);
  };

  const handleOpenShare = (targets: MediaItem[]) => {
    if (targets.length === 0) return;
    setShareItems(targets);
    setShareModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 pb-20 md:pb-8">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setScreen('home');
              setSelectedItemId(null);
            }}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <img
              src={`${import.meta.env.BASE_URL}src/assets/images/clipflow_brand_icon_1795840807877.jpg`}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover"
            />
            <span>ClipFlow</span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Điều hướng chính"
          >
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                screen === 'home' || screen === 'detail'
                  ? 'text-slate-900 dark:text-white underline underline-offset-8 decoration-2 decoration-[#FF3B5C]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Danh sách
            </button>
            <button
              type="button"
              onClick={() => setScreen('library')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                screen === 'library'
                  ? 'text-slate-900 dark:text-white underline underline-offset-8 decoration-2 decoration-[#00B4BD]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Thư viện
            </button>
            <button
              type="button"
              onClick={() => setScreen('platform')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                screen === 'platform'
                  ? 'text-slate-900 dark:text-white underline underline-offset-8 decoration-2 decoration-[#00B4BD]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Đa nền tảng
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setAddSheetOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm media</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {screen === 'home' && (
          <HomeScreen
            items={items}
            isLoading={isLoading}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onOpenAddSheet={() => setAddSheetOpen(true)}
            onOpenLibraryBrowser={() => setScreen('library')}
            onLoadSamplePack={handleLoadSamplePack}
            onDropFiles={(files) => handleImportFiles(files, 'Kéo & thả')}
            onOpenDetail={(id) => {
              setSelectedItemId(id);
              setScreen('detail');
            }}
            onShareItems={handleOpenShare}
            onRequestDeleteSelected={handleRequestDeleteSelected}
            onRequestClearAll={handleRequestClearAll}
          />
        )}

        {screen === 'library' && (
          <LibraryBrowserScreen
            existingItems={items}
            onBack={() => setScreen('home')}
            onImportFiles={handleImportFiles}
          />
        )}

        {screen === 'detail' && activeDetailItem && (
          <DetailScreen
            item={activeDetailItem}
            onBack={() => {
              setScreen('home');
              setSelectedItemId(null);
            }}
            onRequestDelete={handleRequestDeleteSingle}
            onShare={(item) => handleOpenShare([item])}
          />
        )}

        {screen === 'platform' && <PlatformScreen />}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
        aria-label="Điều hướng di động"
      >
        <button
          type="button"
          onClick={() => setScreen('home')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            screen === 'home' || screen === 'detail'
              ? 'text-[#FF3B5C]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span>Danh sách</span>
        </button>

        <button
          type="button"
          onClick={() => setScreen('library')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            screen === 'library'
              ? 'text-[#00B4BD]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <FolderOpen className="w-5 h-5" />
          <span>Thư viện</span>
        </button>

        <button
          type="button"
          onClick={() => setAddSheetOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300"
        >
          <Plus className="w-5 h-5 text-[#FF3B5C]" />
          <span>Thêm file</span>
        </button>

        <button
          type="button"
          onClick={() => setScreen('platform')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            screen === 'platform'
              ? 'text-[#00B4BD]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Layers className="w-5 h-5" />
          <span>Nền tảng</span>
        </button>
      </nav>

      {/* Modals & Sheets */}
      <AddMediaSheet
        open={addSheetOpen}
        isBusy={isBusy}
        onClose={() => setAddSheetOpen(false)}
        onPickFiles={handleImportFiles}
        onOpenLibraryBrowser={() => setScreen('library')}
        onLoadSamplePack={handleLoadSamplePack}
      />

      <ShareModal
        open={shareModalOpen}
        items={shareItems}
        onClose={() => setShareModalOpen(false)}
      />

      <ConfirmDialog
        open={deleteDialog !== null}
        title={deleteDialog?.title || ''}
        description={deleteDialog?.description || ''}
        confirmLabel="Xác nhận xóa"
        cancelLabel="Hủy"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialog(null)}
      />

      {/* Transient Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
