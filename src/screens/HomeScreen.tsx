import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  Share2,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  Sun,
  Moon,
} from 'lucide-react';
import { MediaFilter, MediaItem } from '../types/media';
import {
  formatDuration,
  formatFileSize,
  formatMimeLabel,
  formatResolution,
} from '../utils/mediaFormatter';

interface HomeScreenProps {
  items: MediaItem[];
  isLoading: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAddSheet: () => void;
  onOpenLibraryBrowser: () => void;
  onLoadSamplePack: () => void;
  onDropFiles: (files: FileList) => void;
  onOpenDetail: (itemId: string) => void;
  onShareItems: (items: MediaItem[]) => void;
  onRequestDeleteSelected: (ids: string[]) => void;
  onRequestClearAll: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  items,
  isLoading,
  isDark,
  onToggleTheme,
  onOpenAddSheet,
  onOpenLibraryBrowser,
  onLoadSamplePack,
  onDropFiles,
  onOpenDetail,
  onShareItems,
  onRequestDeleteSelected,
  onRequestClearAll,
}) => {
  const [filter, setFilter] = useState<MediaFilter>('ALL');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Set<string>>(new Set());
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const counts = useMemo(() => {
    let videos = 0;
    let photos = 0;
    for (const item of items) {
      if (item.type === 'VIDEO') videos += 1;
      else photos += 1;
    }
    return { all: items.length, video: videos, photo: photos };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === 'ALL') return items;
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(item.id)),
    [items, selectedIds]
  );

  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.has(item.id));

  const toggleItemSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (next.size === 0 && selectionMode) {
        // Keep selection mode explicit until user toggles off or clears
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of filteredItems) next.delete(item.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of filteredItems) next.add(item.id);
        return next;
      });
    }
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const startLongPress = (id: string) => {
    longPressTriggeredRef.current = false;
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setSelectionMode(true);
      setSelectedIds((prev) => new Set(prev).add(id));
    }, 480);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-[9/16] rounded-2xl bg-slate-200 dark:bg-slate-800/70 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <section
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border transition-colors ${
          isDragging
            ? 'border-[#FF3B5C] bg-rose-50/40 dark:bg-rose-950/20'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26]'
        } overflow-hidden`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#008C94] dark:text-[#22D3EE]">
                  Sẵn sàng đăng bài TikTok · Đa nền tảng
                </p>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>

              <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.15]">
                Chuẩn bị hàng loạt Video & Ảnh cho TikTok gọn gàng trên mọi thiết bị
              </h1>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Chọn trực tiếp qua Photo Picker hoặc duyệt thư mục thư viện, tự động kiểm tra độ phân giải, chuẩn hóa ảnh HEIC/WEBP sang JPEG và chia sẻ sang TikTok an toàn mà không động chạm đến tệp gốc.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenAddSheet}
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Video & Ảnh</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLibraryBrowser}
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-4 h-4 text-[#00B4BD]" />
                  <span>Duyệt thư mục thư viện</span>
                </button>

                <button
                  type="button"
                  onClick={onLoadSamplePack}
                  className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-[#00B4BD]" />
                  <span>Dùng thử bộ media mẫu</span>
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Không xin quyền đọc bộ nhớ rộng
                </div>
                <div className="mt-1">
                  Dùng Photo Picker & SAF / File System Access an toàn trên Web, Android và iOS.
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Chuẩn hóa định dạng tự động
                </div>
                <div className="mt-1">
                  Chuyển đổi ảnh HEIC, WEBP hoặc độ phân giải quá lớn sang JPEG chuẩn TikTok.
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Bảo toàn dữ liệu gốc
                </div>
                <div className="mt-1">
                  Xóa khỏi ClipFlow chỉ dọn danh sách quản lý, tuyệt đối không xóa tệp trong máy.
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[280px] bg-slate-100 dark:bg-slate-900">
            <img
              src={`${import.meta.env.BASE_URL}src/assets/images/empty_state_studio_1795840809599.jpg`}
              alt="Góc quay dựng nội dung của nhà sáng tạo ClipFlow"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end p-6">
              <div className="text-white">
                <div className="flex items-center gap-2 text-xs text-white/80">
                  <UploadCloud className="w-4 h-4 text-[#22D3EE]" />
                  <span>Kéo thả trực tiếp video hoặc ảnh vào đây để thêm nhanh</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="space-y-6"
    >
      {/* Workspace Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented filter control */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            role="tablist"
            aria-label="Lọc loại nội dung"
          >
            {(
              [
                { key: 'ALL', label: 'Tất cả', count: counts.all },
                { key: 'VIDEO', label: 'Video', count: counts.video },
                { key: 'PHOTO', label: 'Ảnh', count: counts.photo },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active
                      ? 'bg-white dark:bg-[#1A2436] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono-tabular opacity-75">{tab.count}</span>
                </button>
              );
            })}
          </div>

          {/* Selection mode toggle */}
          {!selectionMode ? (
            <button
              type="button"
              onClick={() => setSelectionMode(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckSquare className="w-4 h-4 text-[#00B4BD]" />
              <span>Chọn nhiều</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A26] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                {allFilteredSelected ? (
                  <>
                    <CheckSquare className="w-4 h-4 text-[#FF3B5C]" />
                    <span>Bỏ chọn</span>
                  </>
                ) : (
                  <>
                    <Square className="w-4 h-4 text-slate-400" />
                    <span>Chọn tất cả</span>
                  </>
                )}
              </button>

              {selectedItems.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => onShareItems(selectedItems)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="font-mono-tabular">
                      Chia sẻ TikTok ({selectedItems.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onRequestDeleteSelected(selectedItems.map((i) => i.id));
                      exitSelectionMode();
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="font-mono-tabular">
                      Xóa ({selectedItems.length})
                    </span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={exitSelectionMode}
                className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Xong
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 self-end lg:self-auto">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onRequestClearAll}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] hover:border-rose-300 dark:hover:border-rose-500/40 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa hết</span>
          </button>
        </div>
      </div>

      {isDragging && (
        <div className="p-6 rounded-2xl border-2 border-dashed border-[#FF3B5C] bg-rose-50/60 dark:bg-rose-950/20 text-center text-sm font-medium text-[#FF3B5C]">
          Thả video hoặc ảnh vào đây để thêm vào danh sách đăng TikTok
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26]">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Không có {filter === 'VIDEO' ? 'video' : 'ảnh'} nào trong danh sách hiện tại.
          </p>
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className="mt-3 text-xs font-semibold text-[#FF3B5C] hover:underline"
          >
            Xem tất cả ({items.length})
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const isSelected = selectedIds.has(item.id);
            const hasBrokenThumb = brokenThumbs.has(item.id) || !item.thumbnailUrl;
            const mimeLabel = formatMimeLabel(item.mimeType, item.name);

            return (
              <article
                key={item.id}
                onPointerDown={() => startLongPress(item.id)}
                onPointerUp={cancelLongPress}
                onPointerLeave={cancelLongPress}
                onPointerCancel={cancelLongPress}
                onClick={() => {
                  if (longPressTriggeredRef.current) {
                    longPressTriggeredRef.current = false;
                    return;
                  }
                  if (selectionMode) {
                    toggleItemSelection(item.id);
                  } else {
                    onOpenDetail(item.id);
                  }
                }}
                className={`group relative aspect-[9/16] rounded-2xl overflow-hidden cursor-pointer border transition-all duration-150 ${
                  isSelected
                    ? 'border-[#FF3B5C] ring-2 ring-[#FF3B5C]/40 scale-[0.985]'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                } bg-slate-900`}
              >
                {hasBrokenThumb ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-300 text-center">
                    {item.type === 'VIDEO' ? (
                      <Film className="w-8 h-8 text-[#FF3B5C] mb-2" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-[#00B4BD] mb-2" />
                    )}
                    <span className="text-xs font-medium line-clamp-2">{item.name}</span>
                  </div>
                ) : (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenThumbs((prev) => new Set(prev).add(item.id))
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}

                {/* Top gradient & selection control */}
                <div className="absolute inset-x-0 top-0 p-2.5 flex items-start justify-between bg-gradient-to-b from-black/65 via-black/25 to-transparent">
                  <div className="text-[11px] font-semibold tracking-wide text-white flex items-center gap-1.5">
                    {item.type === 'VIDEO' ? (
                      <Film className="w-3.5 h-3.5 text-[#FF3B5C]" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[#22D3EE]" />
                    )}
                    <span>{item.type === 'VIDEO' ? 'VIDEO' : 'ẢNH'}</span>
                    {item.type === 'VIDEO' && item.durationMs > 0 && (
                      <>
                        <span aria-hidden="true" className="text-white/60">
                          ·
                        </span>
                        <span className="font-mono-tabular">
                          {formatDuration(item.durationMs)}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={isSelected ? 'Bỏ chọn mục này' : 'Chọn mục này'}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!selectionMode) setSelectionMode(true);
                      toggleItemSelection(item.id);
                    }}
                    className={`min-h-[36px] min-w-[36px] -m-1 flex items-center justify-center rounded-xl transition-opacity ${
                      selectionMode || isSelected
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#FF3B5C] border-[#FF3B5C] text-white'
                          : 'bg-black/45 border-white/70 text-transparent hover:border-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </button>
                </div>

                {/* Bottom scrim metadata */}
                <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 via-black/55 to-transparent text-white">
                  <div className="text-sm font-medium truncate" title={item.name}>
                    {item.name}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-white/80 font-mono-tabular">
                    <span>{formatFileSize(item.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatResolution(item.width, item.height)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mimeLabel}</span>
                  </div>
                  {item.needsNormalization && (
                    <div className="mt-1 text-[11px] text-[#22D3EE] truncate">
                      Tự chuẩn hóa khi chia sẻ TikTok
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
