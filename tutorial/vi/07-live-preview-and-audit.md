---
title: "Xem trước trực tiếp & Kiểm tra liên kết"
description: "Phát triển nội bộ với máy chủ tự tải lại SSE, kiểm tra liên kết/include/tài nguyên tự động trong CI/CD và soạn thảo trực quan bằng VoluDoc Studio."
layout: doc
order: 8
tags: [dev-server, live-preview, sse, auditing, diagnostics, ci-cd, tieng-viet]
---

# Xem trước trực tiếp & Kiểm tra liên kết

Trước khi xuất bản lên môi trường thật, VoluDoc trang bị hai công cụ tốc độ cao: **máy chủ xem trước nội bộ tự động tải lại** khi viết bài, và **trình kiểm tra tĩnh tự động** giúp phát hiện liên kết gãy, tệp include lỗi hay ảnh thiếu trước khi gộp mã.

---

## 1. Máy chủ xem trước nội bộ tự tải lại (`voludoc serve`)

Khởi chạy máy chủ phát triển trên bất kỳ thư mục Markdown nào:

```bash
npx voludoc serve ./content
```

VoluDoc sẽ tự động:
1. Đọc `config.yaml` (bao gồm `theme:`, biến thiết kế `--volu-*`, ngôn ngữ, `cleanUrls` và CSS/JS tùy chỉnh).
2. Khởi chạy máy chủ HTTP gọn nhẹ tại `http://localhost:3000`.
3. Theo dõi các tệp Markdown, hình ảnh, bố cục, component, `config.yaml`, **cùng mọi thư mục giao diện ngoài** được trỏ qua `--theme ./my-theme` hoặc `config.yaml` (`theme.yaml`, `layouts/`, `components/`, `styles/`, `scripts/`).
4. Biên dịch lại trong vài mili-giây và gửi tín hiệu làm mới qua **Server-Sent Events (SSE)** tại `/__voludoc_reload` để trình duyệt tự tải lại ngay lập tức mà không cần WebSocket bundler.

```text
⚡ VoluDoc Dev Server running at: http://localhost:3000/
📁 Serving content from: /my-repo/content
🎨 Watching theme folder: /my-repo/my-theme
👀 Live watching for edits (browser auto-reload enabled)...
```

### Các cờ hữu ích khi chạy máy chủ phát triển

```bash
# Đổi cổng và địa chỉ lắng nghe
npx voludoc serve ./content --port 8080 --host 127.0.0.1

# Xem trước với giao diện tích hợp, gói npm hoặc thư mục giao diện kiểu Astro (có tự tải lại!)
npx voludoc serve ./content --theme developer
npx voludoc serve ./content --theme @volulabs/voludoc-themes/landing
npx voludoc serve ./content --theme ./my-theme

# Mô phỏng triển khai theo đường dẫn con (ví dụ trang dự án trên GitHub Pages)
npx voludoc serve ./content --base-url /my-repo/
```

---

## 2. Kiểm tra tính toàn vẹn liên kết, include & tài nguyên (`voludoc check`)

Liên kết gãy, ảnh mất và tệp include không tìm thấy làm giảm độ tin cậy của tài liệu. Chạy `voludoc check` để rà soát tĩnh toàn bộ kho nội dung (mặc định kiểm tra thư mục `.` nếu không truyền đường dẫn):

```bash
npx voludoc check ./content
```

Bộ máy chẩn đoán sẽ xác minh:
- **Liên kết nội bộ**: Mọi liên kết `[nhãn](duong-dan.md)` đều trỏ tới tài liệu tồn tại.
- **Neo tiêu đề (`#anchor`)**: Mọi phần `#ten-muc` đều khớp với một ID tiêu đề có thật ở trang đích.
- **Hình ảnh & Tài nguyên**: Mọi đường dẫn hình ảnh hoặc media tương đối đều tồn tại trên ổ đĩa.
- **Include tái sử dụng**: Mọi tệp đích trong `<!-- @include: ... -->` đều tồn tại và không bị lặp vòng tròn.
- **Kiểm tra Frontmatter & Cấu hình**: Báo lỗi cú pháp YAML hoặc mục điều hướng không hợp lệ trong `config.yaml`.

---

## 3. Tích hợp CI/CD (`--strict`, `--fail-on-broken-links` & `--format github`)

Mặc định, `voludoc check` trả về mã thoát `1` ngay khi phát hiện liên kết gãy, tài nguyên thiếu hoặc tệp include lỗi. Hãy đưa lệnh này vào quy trình Pull Request để ngăn liên kết gãy lọt lên môi trường thật:

```bash
# Mặc định: dừng build khi có lỗi, liên kết gãy, ảnh thiếu hoặc include lỗi
npx voludoc check ./content

# Chỉ cảnh báo liên kết gãy mà không làm thất bại mã thoát
npx voludoc check ./content --no-fail-on-broken-links

# Trả mã thoát 1 khi có BẤT KỲ cảnh báo hoặc lỗi nào
npx voludoc check ./content --strict

# Xuất chú thích gốc cho GitHub Actions
npx voludoc check ./content --format github --strict

# Xuất JSON để tích hợp với công cụ tự động hóa khác
npx voludoc check ./content --format json
```

Với `--format github`, VoluDoc in trực tiếp các dòng `::error file=...,line=...::...` để GitHub hiển thị cảnh báo ngay trên từng dòng diff trong Pull Request.

---

## 4. Soạn thảo trực quan với VoluDoc Studio

Thích chỉnh sửa trên trình duyệt kèm xem trước tức thì? **VoluDoc Studio** chạy 100% trên trình duyệt với bất kỳ thư mục nội bộ hoặc mẫu khởi tạo nào và tích hợp sẵn:
- **Page Builder**: Chuyển đổi qua lại giữa **Markdown** và **Visual Builder** cho trang chủ (`index.md`) để thêm, sắp xếp và chỉnh sửa cả 14 khối giao diện kèm mẫu bố cục sẵn có.
- **Mở nhanh tệp (`Cmd/Ctrl+K`)**: Nhảy ngay đến bất kỳ tệp Markdown hoặc cấu hình nào trong tích tắc.
- **Cài đặt trang trực quan (Site Settings)**: Chỉnh tiêu đề, mô tả, giao diện, `baseUrl`, `siteUrl`, `cleanUrls` và biểu ngữ thông báo mà không cần sửa YAML bằng tay.
- **Kéo-thả / Dán hình ảnh**: Kéo thả hoặc dán ảnh chụp màn hình trực tiếp vào trình soạn thảo để tự lưu vào `assets/` và chèn sẵn cú pháp Markdown.
- **Quản lý tệp & Tự động lưu bản nháp**: Đổi tên hoặc nhân bản tệp ngay trên thanh bên, với mọi chỉnh sửa được tự động lưu tạm cục bộ trong trình duyệt cho tới khi bạn xuất bản hoặc lưu về ổ đĩa.

Tiếp theo, tìm hiểu về các tệp SEO tự động và triển khai GitHub Pages một lệnh trong **[Bước 9: SEO sản xuất, Clean URLs & GitHub Pages](08-github-pages-deployment.md)**.
