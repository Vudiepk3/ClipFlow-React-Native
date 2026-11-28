import React from 'react';
import { Globe, Layers, ShieldCheck, Smartphone } from 'lucide-react';

export const PlatformScreen: React.FC = () => {
  const platforms = [
    {
      name: 'Web (React + Vite / React Native Web)',
      icon: Globe,
      picker: 'File System Access API (showDirectoryPicker) & Multi-File Picker',
      storage: 'IndexedDB (clipflow_items) lưu cục bộ, không mất file gốc',
      share: 'Web Share API Level 2 + Canvas JPEG Normalization + TikTok Upload fallback',
    },
    {
      name: 'Android (React Native / Expo SDK 52)',
      icon: Smartphone,
      picker: 'Android Photo Picker & Storage Access Framework (OpenDocumentTree)',
      storage: 'AsyncStorage + FileSystem.documentDirectory cục bộ, không dùng READ_MEDIA_*',
      share: 'FileProvider + Intent.createChooser / phát hiện gói com.ss.android.ugc.trill & com.zhiliaoapp.musically',
    },
    {
      name: 'iOS (React Native / Expo SDK 52)',
      icon: Layers,
      picker: 'iOS PHPickerViewController (expo-image-picker) & Document Picker',
      storage: 'App Sandbox DocumentDirectory + AsyncStorage, không yêu cầu quyền Full Photo Access',
      share: 'UIActivityViewController (expo-sharing) + ImageManipulator HEIC sang JPEG + LSApplicationQueriesSchemes',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Kiến trúc đa nền tảng ClipFlow (Web · Android · iOS)
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          ClipFlow dùng chung mô hình dữ liệu, bộ định dạng siêu dữ liệu và logic chuẩn hóa TikTok cho cả trình duyệt Web và mã nguồn React Native / Expo (thư mục <code className="font-mono-tabular text-xs px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">/native-app</code>), tuân thủ chính sách quyền truy cập tối thiểu trên Google Play và App Store.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {platforms.map((p) => {
          const Icon = p.icon;
          return (
            <section
              key={p.name}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF3B5C]/12 text-[#FF3B5C] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {p.name}
                </h2>
              </div>

              <dl className="space-y-3 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold text-slate-700 dark:text-slate-200">
                    Truy xuất Media an toàn
                  </dt>
                  <dd className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {p.picker}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700 dark:text-slate-200">
                    Lưu trữ & Quản lý danh sách
                  </dt>
                  <dd className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {p.storage}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700 dark:text-slate-200">
                    Chuẩn hóa & Chia sẻ TikTok
                  </dt>
                  <dd className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {p.share}
                  </dd>
                </div>
              </dl>
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#00B4BD] shrink-0 mt-0.5" />
          <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Cam kết an toàn quyền truy cập & xử lý lỗi ổn định
            </h2>
            <p className="leading-relaxed">
              Mã nguồn React Native trong <code className="font-mono-tabular text-xs px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">native-app/app.json</code> chặn hoàn toàn các quyền nhạy cảm (<code className="font-mono-tabular text-xs">READ_MEDIA_IMAGES</code>, <code className="font-mono-tabular text-xs">READ_MEDIA_VIDEO</code>, <code className="font-mono-tabular text-xs">READ_EXTERNAL_STORAGE</code>), sử dụng trình chọn hệ thống trên từng nền tảng và tự động chuyển sang bảng chia sẻ mặc định nếu thiết bị chưa cài TikTok.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
