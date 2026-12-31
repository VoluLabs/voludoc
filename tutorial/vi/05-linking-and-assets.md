---
title: "Liên kết, Tài nguyên & Media"
description: "Tự động viết lại liên kết Markdown tương đối, kiểm tra neo tiêu đề, đóng gói tệp nhị phân/văn bản, favicon và tải CSS/JS tùy chỉnh."
layout: doc
order: 6
tags: [links, images, assets, favicon, anchors, verification, tieng-viet]
---

# Liên kết, Tài nguyên & Media

Một trong những vấn đề hay gặp nhất khi xuất bản tài liệu Markdown lên web là quản lý liên kết tương đối, neo tiêu đề (`#anchor`), hình ảnh và tài nguyên tĩnh. **VoluDoc tự động hóa hoàn toàn việc phân giải liên kết, đóng gói tài nguyên và kiểm tra liên kết gãy.**

---

## 1. Tự động viết lại liên kết Markdown tương đối

Hãy viết liên kết bằng đường dẫn `.md` tương đối tiêu chuẩn để chúng hoạt động tốt trên cả VS Code, Obsidian, GitHub lẫn website VoluDoc:

```markdown
Đọc [Hướng dẫn cài đặt](01-installation.md).
Xem thêm [Cấu trúc thư mục](02-folder-structure.md#bo-cuc-du-an-chuan).
```

Trong lúc biên dịch, VoluDoc sẽ tự động:
1. Kiểm tra xem tệp đích có thực sự tồn tại hay không.
2. Chuyển đích `.md` sang đường dẫn HTML đầu ra (ví dụ `01-installation.html`), tôn trọng cả `baseUrl`, `cleanUrls` và tiền tố ngôn ngữ hiện hành.
3. Kiểm tra xem neo `#tieu-de` có khớp với một tiêu đề thực tế trong tài liệu đích hay không.
4. Xây dựng đồ thị liên kết và danh sách liên kết ngược (backlinks) nội bộ.

---

## 2. Phân giải neo tiêu đề (`#anchor`)

Mọi tiêu đề (`#`, `##`, `###`) đều tự động nhận một ID slug cố định:

```markdown
## Standard Project Layout
```

Sẽ tạo ra `#standard-project-layout`, cho phép bạn liên kết ngay trong trang hoặc từ trang khác:

```markdown
[Đi tới Bố cục](#standard-project-layout)
[Đi tới mục ở trang khác](02-folder-structure.md#standard-project-layout)
```

---

## 3. Đóng gói tài nguyên tĩnh (Nhị phân & Văn bản)

Đặt hình ảnh (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`), tệp PDF, phông chữ hoặc tài liệu tải xuống vào bất kỳ đâu trong thư mục nội dung (ví dụ `assets/` hoặc `images/`):

```text
my-docs/
├── index.md
├── favicon.svg
└── assets/
    ├── hero.png
    └── architecture.svg
```

Chèn vào bài viết bằng cú pháp hình ảnh Markdown chuẩn:

```markdown
![Sơ đồ kiến trúc hệ thống](assets/architecture.svg)
```

Khi chạy `voludoc export` và `voludoc serve`, VoluDoc đọc trọn vẹn cả tệp **nhị phân** lẫn **văn bản**, sao chép nguyên vẹn vào thư mục đầu ra và phục vụ đúng kiểu MIME.

---

## 4. Biểu tượng trang — Favicon (Tự động hoặc Cấu hình)

VoluDoc tự động chèn thẻ `<link rel="icon" ...>` vào mọi trang:
- **Tự phát hiện không cần cấu hình**: Đặt `favicon.svg`, `favicon.png` hoặc `favicon.ico` ở thư mục gốc nội dung hoặc trong `assets/`.
- **Khai báo tường minh**: Chỉ định đường dẫn hoặc URL trong `config.yaml`:

```yaml
favicon: "assets/brand-icon.svg"
```

---

## 5. CSS & JavaScript tùy chỉnh (`customCss` / `customJs`)

Cần tinh chỉnh nhẹ giao diện hoặc chèn script thống kê/widget mà không cần sửa theme?

- **Tự động phát hiện**: Mọi tệp `.css` (như `style.css`, `custom.css`) và `script.js` / `custom.js` trong thư mục nội dung sẽ tự động được nhận diện và chèn vào trang.
- **Khai báo tường minh**: Chỉ định chính xác tệp hoặc URL ngoài trong `config.yaml`:

```yaml
customCss:
  - "style.css"
customJs:
  - "custom.js"
```

---

## 6. Công cụ kiểm tra liên kết & tài nguyên

Chạy `voludoc check` trước khi xuất bản để rà soát toàn bộ liên kết nội bộ, `#anchor` và đường dẫn hình ảnh:

```bash
npx voludoc check ./content --strict
```

Nếu phát hiện đường dẫn thiếu hoặc sai, VoluDoc sẽ báo rõ tên tệp, số dòng và đích bị lỗi để bạn sửa ngay trước khi triển khai.

Tiếp theo, hãy tìm hiểu cách chọn giao diện cắm-là-chạy, tùy biến biến thiết kế `--volu-*` và tạo component trong **[Bước 7: Giao diện, Token & Component](06-themes-and-styling.md)**.
