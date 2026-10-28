# CI/CD

Mọi app Wellbits dùng chung 4 workflow trong `.github/workflows`. Mỗi app một repo riêng trên GitHub, một project Expo riêng, một Firebase riêng.

| Workflow            | Chạy khi                                                 | Làm gì                                                                                                                                         |
| ------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`            | Mỗi lần push lên `main`/`develop` và mỗi PR              | typecheck, lint, format, test, expo-doctor                                                                                                     |
| `build-android.yml` | Bấm tay (Actions → Build Android → Run workflow)         | Chạy CI rồi build trên máy GitHub (không tốn lượt EAS). `production` ra `.aab`, `staging` ra `.apk`. Chọn `track` để đẩy thẳng lên Google Play |
| `release.yml`       | Push tag `v*`, ví dụ `git tag v1.0.1 && git push --tags` | Build `.aab`, gắn vào GitHub Release, đẩy lên Play track `alpha` (test kín) dạng nháp                                                          |
| `ota-update.yml`    | Bấm tay                                                  | Đẩy bản cập nhật JS/ảnh qua mạng (EAS Update) cho người đã cài, không cần build lại                                                            |

## Cài một lần cho mỗi repo

Settings → Secrets and variables → Actions:

| Loại     | Tên                         | Lấy ở đâu                                                                                       | Bắt buộc                           |
| -------- | --------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------- |
| Secret   | `EXPO_TOKEN`                | expo.dev → Account settings → Access tokens → Create                                            | Có                                 |
| Secret   | `PLAY_SERVICE_ACCOUNT_JSON` | Google Cloud service account có quyền Release trong Play Console, dán nguyên nội dung file JSON | Chỉ khi muốn tự đẩy lên Play       |
| Variable | `PLAY_TRACK`                | `internal`, `alpha`, `beta` hoặc `production`                                                   | Không, mặc định `alpha`            |
| Variable | `ANDROID_PACKAGE`           | Tên gói, ví dụ `com.khanhduc.yumwell`                                                           | Chỉ khi repo không có `brand.json` |

Một `EXPO_TOKEN` và một service account dùng được cho mọi repo.

## Quy trình phát hành

1. Làm việc trên nhánh, mở PR → CI phải xanh mới merge vào `main`.
2. Sửa nhỏ (chữ, giao diện, logic JS): chạy **OTA update** kênh `production`.
3. Đổi phần native (thêm thư viện native, quyền, plugin) hoặc lên phiên bản mới: tăng `version` trong `app.config.ts`, rồi `git tag v<version> && git push --tags`.
4. Vào Play Console → Test kín → xem bản nháp → Xuất bản.

Bản đầu tiên của một app mới phải tải `.aab` lên Play bằng tay một lần (Play chưa cho API tải lên khi app chưa có bản nào). Từ bản thứ hai trở đi dùng `release.yml`.

`versionCode` tăng tự động (`autoIncrement` + `appVersionSource: remote` trong `eas.json`).
