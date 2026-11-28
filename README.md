# ClipFlow — Quản lý Video & Ảnh đăng bài TikTok (Web · Android · iOS)

Ứng dụng hỗ trợ nhà sáng tạo nội dung quản lý danh sách video & ảnh chuẩn bị đăng lên TikTok, tự động chuẩn hóa định dạng tương thích (HEIC/WEBP/ảnh lớn → JPEG) và tuân thủ chính sách quyền truy cập tối thiểu (không dùng quyền đọc bộ nhớ rộng `READ_MEDIA_*` / `READ_EXTERNAL_STORAGE`).

## Cấu trúc dự án

- **Web App (`/` · `src/`)**: React 19 + Vite + Tailwind CSS v4 (IndexedDB lưu danh sách cục bộ, File System Access / Photo Picker, HTML5 Video Preview, Canvas Normalization, Web Share API).
- **React Native App (`/native-app/`)**: Expo SDK 52 hỗ trợ **Android**, **iOS** và **Web** (`expo-image-picker`, `expo-file-system` SAF, `expo-video`, `expo-image-manipulator`, `expo-sharing`).
- **CI/CD (`/.github/workflows/`)**: Tự động kiểm tra TypeScript và deploy bản Web lên **GitHub Pages**.

---

## 1. Hướng dẫn Deploy lên GitHub Pages

1. Tạo repository mới trên GitHub và đẩy toàn bộ mã nguồn lên nhánh `main`:

```bash
git init
git add .
git commit -m "Initial commit ClipFlow"
git branch -M main
git remote add origin https://github.com/<ten-tai-khoan>/<ten-repo>.git
git push -u origin main
```

2. Trên GitHub, vào **Settings → Pages**:
   - Tại mục **Build and deployment → Source**, chọn **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự động chạy `npm run lint`, `npm run build` (với `VITE_BASE_PATH` khớp tự động tên repository) và xuất bản trang web tại:
   `https://<ten-tai-khoan>.github.io/<ten-repo>/`

---

## 2. Chạy ứng dụng Web cục bộ

```bash
npm install
npm run dev
```

Kiểm tra lỗi TypeScript và build production:

```bash
npm run lint
npm run build
```

---

## 3. Chạy & Build bản Mobile (Android / iOS) bằng React Native Expo

```bash
cd native-app
npm install
npx expo start
```

- Quét mã QR bằng **Expo Go** hoặc chạy trực tiếp trên máy ảo (`npx expo run:android` / `npx expo run:ios`).
- Để đóng gói file `.apk` / `.aab` (Android) hoặc `.ipa` (iOS) trên cloud, sử dụng **EAS Build**:

```bash
npm install -g eas-cli
eas login
eas build --platform all
```
