import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaItem } from '../types/media';
import {
  formatDuration,
  formatFileSize,
  formatMimeLabel,
  formatRelativeDate,
  formatResolution,
} from '../utils/mediaFormatter';

interface DetailScreenProps {
  item: MediaItem;
  onBack: () => void;
  onRequestDelete: (id: string) => void;
  onShare: (item: MediaItem) => void;
}

export const DetailScreen: React.FC<DetailScreenProps> = ({
  item,
  onBack,
  onRequestDelete,
  onShare,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(
    item.durationMs > 0 ? item.durationMs / 1000 : 0
  );
  const [codecError, setCodecError] = useState<string | null>(null);
  const [showTikTokGuide, setShowTikTokGuide] = useState(false);

  // Lifecycle-safe ObjectURL creation & cleanup
  useEffect(() => {
    setCodecError(null);
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setDurationSec(item.durationMs > 0 ? item.durationMs / 1000 : 0);

    let createdObjectUrl = '';
    if (item.blob) {
      createdObjectUrl = URL.createObjectURL(item.blob);
      setMediaUrl(createdObjectUrl);
    } else if (item.staticAssetUrl) {
      setMediaUrl(item.staticAssetUrl);
    } else if (item.thumbnailUrl) {
      setMediaUrl(item.thumbnailUrl);
    } else {
      setMediaUrl('');
    }

    const videoEl = videoRef.current;
    return () => {
      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
      }
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [item]);

  // Pause automatically when browser tab becomes hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video || codecError) return;
    try {
      if (video.paused) {
        await video.play();
        setIsPlaying(true);
      } else {
        video.pause();
        setIsPlaying(false);
      }
    } catch {
      setCodecError(
        'Trình duyệt không phát được luồng video này (codec chưa được hỗ trợ trực tiếp), nhưng bạn vẫn có thể chia sẻ sang TikTok.'
      );
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextSec = Number(e.target.value);
    setCurrentTimeSec(nextSec);
    if (videoRef.current) {
      videoRef.current.currentTime = nextSec;
    }
  };

  const mimeLabel = formatMimeLabel(item.mimeType, item.name);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
            {item.name}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onRequestDelete(item.id)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa</span>
          </button>

          <button
            type="button"
            onClick={() => onShare(item)}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>Chia sẻ TikTok</span>
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Media Preview Stage */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
          <div className="relative flex items-center justify-center min-h-[380px] sm:min-h-[520px] max-h-[72vh] bg-black">
            {item.type === 'VIDEO' ? (
              codecError ? (
                <div className="p-8 text-center max-w-md space-y-3">
                  <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
                  <p className="text-sm font-medium text-white">{codecError}</p>
                  {item.thumbnailUrl && (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-40 mx-auto rounded-xl opacity-80"
                    />
                  )}
                </div>
              ) : (
                <video
                  ref={videoRef}
                  src={mediaUrl || undefined}
                  poster={item.thumbnailUrl || undefined}
                  playsInline
                  muted={isMuted}
                  onClick={togglePlay}
                  onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d) && d > 0) setDurationSec(d);
                  }}
                  onTimeUpdate={(e) => {
                    setCurrentTimeSec(e.currentTarget.currentTime || 0);
                  }}
                  onEnded={() => setIsPlaying(false)}
                  onError={() =>
                    setCodecError(
                      'Không thể phát trực tiếp định dạng video này trên trình duyệt — bạn vẫn có thể chia sẻ hoặc tải về để đăng lên TikTok.'
                    )
                  }
                  className="max-h-[70vh] w-auto max-w-full object-contain cursor-pointer"
                />
              )
            ) : (
              <img
                src={mediaUrl || item.thumbnailUrl}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            )}

            {/* Optional TikTok UI Safe-Zone Guide Overlay */}
            {showTikTokGuide && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-full aspect-[9/16] max-w-full border border-dashed border-[#22D3EE]/70">
                  <div className="absolute right-3 bottom-24 flex flex-col gap-3 items-center opacity-75">
                    <div className="w-8 h-8 rounded-full bg-white/25 border border-white/50" />
                    <div className="w-7 h-7 rounded-full bg-white/25" />
                    <div className="w-7 h-7 rounded-full bg-white/25" />
                  </div>
                  <div className="absolute left-3 right-14 bottom-6 space-y-1.5 opacity-75">
                    <div className="h-3 w-28 rounded bg-white/30" />
                    <div className="h-2.5 w-44 rounded bg-white/20" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Controls Bar */}
          <div className="p-4 bg-[#0F1520] border-t border-slate-800 space-y-3">
            {item.type === 'VIDEO' && !codecError && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát video'}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#FF3B5C] hover:bg-[#E11D48] text-white transition-colors shrink-0"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" />
                  )}
                </button>

                <span className="text-xs text-slate-300 font-mono-tabular shrink-0">
                  {formatDuration(currentTimeSec * 1000)}
                </span>

                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, durationSec)}
                  step={0.05}
                  value={Math.min(currentTimeSec, Math.max(0.1, durationSec))}
                  onChange={handleSeek}
                  aria-label="Thanh tua thời lượng video"
                  className="flex-1 accent-[#FF3B5C] cursor-pointer h-2"
                />

                <span className="text-xs text-slate-400 font-mono-tabular shrink-0">
                  {formatDuration(durationSec * 1000)}
                </span>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                {item.type === 'VIDEO' ? (
                  <Film className="w-4 h-4 text-[#FF3B5C]" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-[#22D3EE]" />
                )}
                <span>
                  {item.type === 'VIDEO' ? 'Trình xem trước Video' : 'Xem trước Ảnh độ nét cao'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowTikTokGuide((v) => !v)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showTikTokGuide
                    ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                    : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Khung an toàn TikTok 9:16</span>
              </button>
            </div>
          </div>
        </div>

        {/* Metadata & Compatibility Panel */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Thông tin chi tiết
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Siêu dữ liệu được đọc trực tiếp từ tệp đã chọn.
            </p>
          </div>

          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="py-3 flex items-start justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 shrink-0">Tên file</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 text-right break-all">
                {item.name}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Thời lượng</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {item.type === 'VIDEO'
                  ? formatDuration(item.durationMs || durationSec * 1000)
                  : 'Ảnh tĩnh'}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Định dạng</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {mimeLabel} ({item.mimeType})
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Dung lượng</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {formatFileSize(item.sizeBytes)}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Độ phân giải</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {formatResolution(item.width, item.height)}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Nguồn thêm</dt>
              <dd className="text-slate-900 dark:text-slate-100 text-right">
                {item.sourceLabel}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Đã thêm lúc</dt>
              <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
                {formatRelativeDate(item.addedAt)}
              </dd>
            </div>
          </dl>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <CheckCircle2
                className={`w-4 h-4 ${
                  item.needsNormalization ? 'text-[#00B4BD]' : 'text-emerald-500'
                }`}
              />
              <span>Tương thích đăng bài TikTok</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {item.normalizationNote}
            </p>
          </div>

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Lưu ý: Thao tác xóa trên ClipFlow chỉ gỡ mục này khỏi danh sách quản lý và dọn bộ nhớ tạm của ứng dụng, không làm mất tệp gốc trong thư viện thiết bị.
          </p>
        </aside>
      </div>
    </div>
  );
};
