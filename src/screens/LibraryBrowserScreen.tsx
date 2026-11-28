import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Square,
} from 'lucide-react';
import { LibraryEntry, MediaFilter, MediaItem } from '../types/media';
import {
  buildLibraryEntryFromFile,
  loadSavedDirectoryHandle,
  saveDirectoryHandle,
} from '../data/mediaRepository';
import {
  detectMediaType,
  formatDuration,
  formatFileSize,
  formatResolution,
} from '../utils/mediaFormatter';

interface LibraryBrowserScreenProps {
  existingItems: MediaItem[];
  onBack: () => void;
  onImportFiles: (files: File[], folderLabel: string) => Promise<void>;
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: {
      mode?: 'read' | 'readwrite';
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

export const LibraryBrowserScreen: React.FC<LibraryBrowserScreenProps> = ({
  existingItems,
  onBack,
  onImportFiles,
}) => {
  const [folderName, setFolderName] = useState<string>('');
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<MediaFilter>('ALL');
  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [savedHandle, setSavedHandle] = useState<FileSystemDirectoryHandle | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const fallbackDirInputRef = useRef<HTMLInputElement>(null);

  const existingKeys = useMemo(() => {
    const set = new Set<string>();
    for (const item of existingItems) {
      set.add(`${item.name}::${item.sizeBytes}`);
    }
    return set;
  }, [existingItems]);

  useEffect(() => {
    loadSavedDirectoryHandle().then((handle) => {
      if (handle) {
        setSavedHandle(handle);
      }
    });
  }, []);

  const processScannedFiles = async (files: File[], name: string) => {
    setIsScanning(true);
    setNotice(null);
    setFolderName(name);
    setSelectedIds(new Set());

    try {
      const mediaFiles = files.filter((f) => detectMediaType(f.type, f.name) !== null);
      const built: LibraryEntry[] = [];
      for (const file of mediaFiles.slice(0, 120)) {
        const entry = await buildLibraryEntryFromFile(file, existingKeys);
        if (entry) built.push(entry);
      }
      setEntries(built);
      if (built.length === 0) {
        setNotice('Không tìm thấy video hoặc ảnh hợp lệ trong thư mục đã chọn.');
      } else if (mediaFiles.length > 120) {
        setNotice(`Hiển thị 120 tệp media đầu tiên trên tổng số ${mediaFiles.length} tệp để đảm bảo hiệu năng.`);
      }
    } catch {
      setNotice('Có lỗi khi quét thư mục. Vui lòng thử chọn lại.');
    } finally {
      setIsScanning(false);
    }
  };

  const scanDirectoryHandle = async (handle: FileSystemDirectoryHandle) => {
    setIsScanning(true);
    setNotice(null);
    try {
      const permHandle = handle as FileSystemDirectoryHandle & {
        queryPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
        requestPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
      };
      if (permHandle.queryPermission) {
        let perm = await permHandle.queryPermission({ mode: 'read' });
        if (perm !== 'granted' && permHandle.requestPermission) {
          perm = await permHandle.requestPermission({ mode: 'read' });
        }
        if (perm !== 'granted') {
          setNotice('Bạn chưa cấp quyền đọc thư mục này.');
          setIsScanning(false);
          return;
        }
      }

      const collected: File[] = [];
      const iterableHandle = handle as FileSystemDirectoryHandle & {
        values: () => AsyncIterable<FileSystemHandle>;
      };
      for await (const child of iterableHandle.values()) {
        if (child.kind === 'file') {
          const fileHandle = child as FileSystemFileHandle;
          const file = await fileHandle.getFile();
          if (detectMediaType(file.type, file.name) !== null) {
            collected.push(file);
          }
        }
      }

      await saveDirectoryHandle(handle);
      setSavedHandle(handle);
      await processScannedFiles(collected, handle.name);
    } catch (err) {
      setIsScanning(false);
      if (err instanceof DOMException && err.name === 'AbortError') return;
      // Fallback to input webkitdirectory if showDirectoryPicker is blocked in sandboxed iframe
      fallbackDirInputRef.current?.click();
    }
  };

  const handlePickFolder = async () => {
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const handle = await window.showDirectoryPicker({ mode: 'read' });
        await scanDirectoryHandle(handle);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // SecurityError in cross-origin iframe falls through to webkitdirectory
      }
    }
    fallbackDirInputRef.current?.click();
  };

  const filteredEntries = useMemo(() => {
    if (filter === 'ALL') return entries;
    return entries.filter((e) => e.type === filter);
  }, [entries, filter]);

  const allSelected =
    filteredEntries.length > 0 &&
    filteredEntries.every((e) => selectedIds.has(e.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const e of filteredEntries) next.delete(e.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const e of filteredEntries) next.add(e.id);
        return next;
      });
    }
  };

  const handleConfirmImport = async () => {
    const picked = entries.filter((e) => selectedIds.has(e.id)).map((e) => e.file);
    if (picked.length === 0) return;
    setIsImporting(true);
    try {
      await onImportFiles(picked, folderName || 'Thư mục thư viện');
      onBack();
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={fallbackDirInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          const list = e.target.files;
          if (list && list.length > 0) {
            const firstPath =
              (list[0] as File & { webkitRelativePath?: string })
                .webkitRelativePath || '';
            const inferredFolder = firstPath.split('/')[0] || 'Thư mục đã chọn';
            processScannedFiles(Array.from(list), inferredFolder);
            e.target.value = '';
          }
        }}
      />

      {/* Browser Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
            aria-label="Quay lại danh sách chính"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Duyệt thư mục thư viện
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {folderName
                ? `Thư mục: ${folderName} · ${entries.length} tệp media`
                : 'Chọn thư mục DCIM, Camera, Movies hoặc thư mục dựng video của bạn'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedHandle && !folderName && (
            <button
              type="button"
              onClick={() => scanDirectoryHandle(savedHandle)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#00B4BD]/40 bg-cyan-50/50 dark:bg-cyan-950/30 text-[#008C94] dark:text-[#22D3EE] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Mở lại "{savedHandle.name}"</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePickFolder}
            disabled={isScanning}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold transition-opacity whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-4 h-4" />
            <span>{folderName ? 'Đổi thư mục' : 'Chọn thư mục'}</span>
          </button>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(
              [
                { key: 'ALL', label: 'Tất cả' },
                { key: 'VIDEO', label: 'Video' },
                { key: 'PHOTO', label: 'Ảnh' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.key
                    ? 'bg-white dark:bg-[#1A2436] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {allSelected ? (
                <>
                  <CheckSquare className="w-4 h-4 text-[#FF3B5C]" />
                  <span>Bỏ chọn tất cả</span>
                </>
              ) : (
                <>
                  <Square className="w-4 h-4 text-slate-400" />
                  <span>Chọn tất cả ({filteredEntries.length})</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={selectedIds.size === 0 || isImporting}
              onClick={handleConfirmImport}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {isImporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span className="font-mono-tabular">
                Thêm vào ClipFlow ({selectedIds.size})
              </span>
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-sm text-slate-600 dark:text-slate-300">
          {notice}
        </div>
      )}

      {isScanning ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-[#00B4BD]" />
          <span className="text-sm">Đang đọc danh sách video & ảnh trong thư mục...</span>
        </div>
      ) : entries.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131A26] text-center">
          <FolderOpen className="w-10 h-10 text-[#00B4BD] mx-auto" />
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            Chưa chọn thư mục thư viện nào
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Nhấn &ldquo;Chọn thư mục&rdquo; để cấp quyền truy cập an toàn vào một thư mục cụ thể (như Camera, Movies, Pictures) và chọn nhanh toàn bộ tệp chỉ với 1 chạm.
          </p>
          <button
            type="button"
            onClick={handlePickFolder}
            className="mt-6 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00B4BD] hover:bg-[#0099A1] text-white text-sm font-semibold transition-colors"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Chọn thư mục ngay</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredEntries.map((entry) => {
            const isSelected = selectedIds.has(entry.id);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => toggleSelect(entry.id)}
                className={`group relative aspect-[9/16] rounded-2xl overflow-hidden text-left border transition-all ${
                  isSelected
                    ? 'border-[#FF3B5C] ring-2 ring-[#FF3B5C]/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                } bg-slate-900`}
              >
                {entry.thumbnailUrl ? (
                  <img
                    src={entry.thumbnailUrl}
                    alt={entry.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-300">
                    {entry.type === 'VIDEO' ? (
                      <Film className="w-8 h-8" />
                    ) : (
                      <ImageIcon className="w-8 h-8" />
                    )}
                  </div>
                )}

                <div className="absolute inset-x-0 top-0 p-2.5 flex items-start justify-between bg-gradient-to-b from-black/65 via-black/20 to-transparent">
                  <span className="text-[11px] font-semibold text-white flex items-center gap-1">
                    {entry.type === 'VIDEO' ? (
                      <Film className="w-3.5 h-3.5 text-[#FF3B5C]" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[#22D3EE]" />
                    )}
                    <span>{entry.type === 'VIDEO' ? 'VIDEO' : 'ẢNH'}</span>
                    {entry.type === 'VIDEO' && entry.durationMs > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {formatDuration(entry.durationMs)}
                        </span>
                      </>
                    )}
                  </span>

                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center border ${
                      isSelected
                        ? 'bg-[#FF3B5C] border-[#FF3B5C] text-white'
                        : 'bg-black/45 border-white/75 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/55 to-transparent text-white">
                  <div className="text-xs font-medium truncate">{entry.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/75 font-mono-tabular">
                    <span>{formatFileSize(entry.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatResolution(entry.width, entry.height)}</span>
                  </div>
                  {entry.alreadyAdded && (
                    <div className="mt-1 text-[11px] text-emerald-400">
                      Đã có trong danh sách
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
