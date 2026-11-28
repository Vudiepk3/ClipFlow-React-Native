import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Share2,
  X,
  Loader2,
  Info,
  Smartphone,
} from 'lucide-react';
import { MediaItem, PreparedShareFile } from '../types/media';
import { formatFileSize } from '../utils/mediaFormatter';
import {
  downloadPreparedFile,
  isIOSDevice,
  prepareMediaForTikTok,
  triggerNativeShareIfSupported,
} from '../utils/tiktokShareHelper';

interface ShareModalProps {
  open: boolean;
  items: MediaItem[];
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  items,
  onClose,
}) => {
  const [preparing, setPreparing] = useState(false);
  const [prepared, setPrepared] = useState<PreparedShareFile[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isIOS = useMemo(() => isIOSDevice(), []);

  useEffect(() => {
    if (!open || items.length === 0) {
      setPrepared([]);
      setStatusMessage(null);
      setErrorMessage(null);
      return;
    }

    let cancelled = false;
    setPreparing(true);
    setStatusMessage(null);
    setErrorMessage(null);

    prepareMediaForTikTok(items)
      .then((res) => {
        if (!cancelled) {
          setPrepared(res);
          setPreparing(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Không thể chuẩn bị tệp chia sẻ.'
          );
          setPreparing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, items]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSystemShare = async () => {
    if (prepared.length === 0) return;
    const result = await triggerNativeShareIfSupported(prepared);
    if (result.shared) {
      setStatusMessage(
        isIOS
          ? 'Đã mở bảng chia sẻ iOS. Hãy chọn "Lưu hình ảnh" / "Lưu video" vào Ảnh rồi nhấn "Mở ứng dụng TikTok" bên dưới.'
          : 'Đã mở bảng chia sẻ hệ thống. Hãy chọn TikTok để hoàn tất đăng bài.'
      );
    } else if (result.reason) {
      setStatusMessage(result.reason);
    }
  };

  const handleDownloadAll = () => {
    for (const file of prepared) {
      downloadPreparedFile(file);
    }
    setStatusMessage(
      isIOS
        ? `Đã tải ${prepared.length} tệp chuẩn hóa (mở ứng dụng Tệp hoặc Ảnh trên iPhone rồi bấm "Mở ứng dụng TikTok").`
        : `Đã tải xuống ${prepared.length} tệp chuẩn hóa tương thích TikTok.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131A26] border-t sm:border border-slate-200 dark:border-slate-800 p-6 shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Chia sẻ lên TikTok ({items.length} tệp)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isIOS
                ? 'Trên iOS/iPhone, ứng dụng TikTok không nhận tệp trực tiếp từ bảng chia sẻ trình duyệt — hãy lưu tệp chuẩn hóa vào Ảnh rồi mở thẳng app TikTok.'
                : 'Tự động chuẩn hóa ảnh đặc thù (HEIC, WEBP, ảnh lớn) sang JPEG tiêu chuẩn để tránh lỗi xử lý trên TikTok.'}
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

        <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
          {preparing ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF3B5C]" />
              <span className="text-sm">Đang kiểm tra và chuẩn hóa định dạng TikTok...</span>
            </div>
          ) : errorMessage ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
              {errorMessage}
            </div>
          ) : (
            prepared.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {file.outputName}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pl-6">
                    <span className="font-mono-tabular">
                      {formatFileSize(file.sizeBytes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{file.note}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadPreparedFile(file)}
                  title="Tải tệp này"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {isIOS && (
          <div className="mt-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-white">
              Quy trình chuẩn trên iPhone / iPad:
            </div>
            <div>
              1. Nhấn <span className="font-semibold">Lưu vào Ảnh / Tệp</span> và chọn{' '}
              <span className="font-semibold">Lưu hình ảnh / Lưu video</span> trong bảng chia sẻ iOS.
            </div>
            <div>
              2. Nhấn <span className="font-semibold">Mở ứng dụng TikTok</span> để chuyển thẳng sang TikTok và chọn file vừa lưu.
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="mt-3 p-3 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 flex items-start gap-2.5 text-xs text-cyan-800 dark:text-cyan-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            disabled={preparing || prepared.length === 0}
            onClick={handleSystemShare}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>{isIOS ? 'Lưu vào Ảnh / Tệp (iOS)' : 'Chia sẻ qua hệ thống / TikTok'}</span>
          </button>

          <button
            type="button"
            disabled={preparing || prepared.length === 0}
            onClick={handleDownloadAll}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Tải tệp chuẩn</span>
          </button>

          {isIOS ? (
            <a
              href="https://www.tiktok.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#00B4BD]/50 bg-cyan-50/50 dark:bg-cyan-950/30 text-[#008C94] dark:text-[#22D3EE] text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mở ứng dụng TikTok</span>
            </a>
          ) : (
            <a
              href="https://www.tiktok.com/upload"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Mở TikTok</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
