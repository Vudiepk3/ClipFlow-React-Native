import React, { useEffect, useRef } from 'react';
import { FolderOpen, Film, Images, Sparkles, X } from 'lucide-react';

interface AddMediaSheetProps {
  open: boolean;
  isBusy: boolean;
  onClose: () => void;
  onPickFiles: (files: FileList, label: string) => void;
  onOpenLibraryBrowser: () => void;
  onLoadSamplePack: () => void;
}

export const AddMediaSheet: React.FC<AddMediaSheetProps> = ({
  open,
  isBusy,
  onClose,
  onPickFiles,
  onOpenLibraryBrowser,
  onLoadSamplePack,
}) => {
  const allMediaInputRef = useRef<HTMLInputElement>(null);
  const videoOnlyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-media-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131A26] border-t sm:border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="add-media-sheet-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Thêm Video & Ảnh vào ClipFlow
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Truy cập an toàn qua bộ chọn hệ thống, không cần cấp quyền đọc toàn bộ bộ nhớ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={allMediaInputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onPickFiles(e.target.files, 'Bộ chọn Video & Ảnh');
              e.target.value = '';
              onClose();
            }
          }}
        />
        <input
          ref={videoOnlyInputRef}
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onPickFiles(e.target.files, 'Bộ chọn Video');
              e.target.value = '';
              onClose();
            }
          }}
        />

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              onClose();
              onOpenLibraryBrowser();
            }}
            className="w-full min-h-[64px] flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-[#00B4BD]/60 hover:bg-cyan-50/40 dark:hover:bg-cyan-950/20 text-left transition-colors disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-[#00B4BD]/15 text-[#008C94] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Duyệt thư mục thư viện (Hỗ trợ Chọn tất cả)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Chọn thư mục DCIM, Camera, Movies hoặc thư mục dự án và ghi nhớ quyền mở lại
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => allMediaInputRef.current?.click()}
            className="w-full min-h-[64px] flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-[#FF3B5C]/60 hover:bg-rose-50/40 dark:hover:bg-rose-950/20 text-left transition-colors disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FF3B5C]/15 text-[#FF3B5C] flex items-center justify-center shrink-0">
              <Images className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Chọn Video & Ảnh thủ công
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Chọn một hoặc nhiều file trực tiếp qua Photo Picker hệ thống
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => videoOnlyInputRef.current?.click()}
            className="w-full min-h-[64px] flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 text-left transition-colors disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Chỉ chọn Video
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Lọc sẵn chỉ hiển thị tệp video (MP4, MOV, WebM) từ thiết bị
              </div>
            </div>
          </button>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                onLoadSamplePack();
                onClose();
              }}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#00B4BD]" />
              <span>Nạp bộ media mẫu (1 Video dọc & 3 Ảnh studio)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
