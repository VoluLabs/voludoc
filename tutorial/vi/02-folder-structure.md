---
title: "Cấu trúc thư mục & Kiến trúc"
description: "Cách VoluDoc ánh xạ cây thư mục, thư mục con và các tệp index trực tiếp thành thanh điều hướng website."
layout: doc
order: 3
tags: [architecture, folders, navigation, config, tieng-viet]
---

# Cấu trúc thư mục & Kiến trúc

VoluDoc tuân theo **quy ước hệ thống tệp lấy nội dung làm trung tâm**. Cách bạn sắp xếp tệp và thư mục trên máy chính là cách cây điều hướng website được tạo ra tự động.

---

## Bố cục dự án chuẩn

Một kho tài liệu VoluDoc điển hình có cấu trúc như sau:

```text
my-website/
├── config.yaml          # Tùy chọn: Tiêu đề trang, giao diện và cấu hình điều hướng
├── index.md             # Trang chủ (xuất ra / hoặc index.html)
├── getting-started/     # Thư mục con tạo thành một mục điều hướng
│   ├── index.md         # Trang giới thiệu mục
│   ├── install.md       # Trang tại /getting-started/install.html
│   └── config.md        # Trang tại /getting-started/config.html
├── guides/
│   ├── deployment.md
│   └── plugins.md
├── assets/              # Hình ảnh, sơ đồ và tài nguyên tĩnh
│   ├── logo.svg
│   └── architecture.png
├── layouts/             # Tùy chọn: bố cục trang tùy chỉnh (landing.html, post.html)
│   └── landing.html
├── components/          # Tùy chọn: thành phần HTML / shortcode tái sử dụng
│   └── callout-card.html
├── theme/               # Tùy chọn: giao diện tùy chỉnh đặt trong dự án (hoặc .voludoc/theme/)
│   ├── theme.yaml
│   └── layout.html
├── style.css            # Tùy chọn: CSS ghi đè giao diện
└── script.js            # Tùy chọn: JavaScript phía trình duyệt tùy chỉnh
```

---

## Cách tạo URL và Slug

VoluDoc chuyển đổi đường dẫn tệp thành URL web rõ ràng và dễ đoán:

| Đường dẫn tệp Markdown | Tệp HTML xuất ra | Đường dẫn Web |
| :--- | :--- | :--- |
| `index.md` | `index.html` | `/` |
| `about.md` | `about.html` | `/about` |
| `guides/intro.md` | `guides/intro.html` | `/guides/intro` |
| `guides/index.md` | `guides/index.html` | `/guides/` |
| `api/v1/auth.md` | `api/v1/auth.html` | `/api/v1/auth` |

---

## Sắp xếp thứ tự thanh điều hướng

VoluDoc cung cấp 3 cách linh hoạt để sắp xếp trang trong thanh điều hướng bên trái:

### 1. Tiền tố số ở tên tệp (Tự động)
Đặt tên tệp kèm số thứ tự như `01-getting-started.md`, `02-architecture.md`, `03-deployment.md`. VoluDoc tự động lược bỏ tiền tố số khỏi tiêu đề hiển thị và sắp xếp thanh điều hướng đúng thứ tự tự nhiên.

### 2. Thuộc tính `order` trong Frontmatter
Thêm trường `order: 1` hoặc `order: 10` trong phần YAML đầu tệp:

```yaml
---
title: Hướng dẫn khởi chạy nhanh
order: 1
---
```

### 3. Khai báo `navigation` trong `config.yaml` (Toàn quyền kiểm soát)
Định nghĩa chính xác cây phân cấp và nhãn hiển thị trong `config.yaml`:

```yaml
title: "Nền tảng Nhà phát triển"
theme: "developer"

navigation:
  - source: index.md
    title: "Tổng quan"
  - title: "Bắt đầu"
    children:
      - source: getting-started/install.md
        title: "Cài đặt"
      - source: getting-started/config.md
        title: "Cấu hình"
  - title: "Tài liệu API"
    children:
      - source: api/authentication.md
      - source: api/endpoints.md
```

---

## Tổ chức nội dung đa ngôn ngữ (i18n)

Khi xuất bản nhiều ngôn ngữ, VoluDoc hỗ trợ **chiến lược tổ chức theo thư mục ngôn ngữ**:

### 1. Đặt ngôn ngữ mặc định ở thư mục gốc (Khuyên dùng)
Đặt các tệp của ngôn ngữ mặc định ở thư mục gốc, và đặt mỗi ngôn ngữ bổ sung vào một thư mục con riêng theo mã ngôn ngữ:

```text
my-website/
├── config.yaml
├── index.md             # Ngôn ngữ mặc định (Tiếng Anh) -> /index.html
├── guides/
│   └── install.md       # Ngôn ngữ mặc định -> /guides/install.html
├── vi/                  # Thư mục Tiếng Việt
│   ├── index.md         # -> /vi/index.html
│   └── guides/
│       └── install.md   # -> /vi/guides/install.html
├── fr/                  # Thư mục Tiếng Pháp
│   └── index.md         # -> /fr/index.html
└── es/                  # Thư mục Tiếng Tây Ban Nha
    └── index.md         # -> /es/index.html
```

### 2. Thư mục ngôn ngữ đối xứng
Bạn cũng có thể đặt tất cả nội dung vào các thư mục theo mã ngôn ngữ (`en/`, `vi/`, `fr/`, `es/`). Ngôn ngữ được chọn làm `defaultLocale` (ví dụ `en`) sẽ tự động biên dịch ra thư mục gốc (`/index.html`).

:::tip TỆP CẤU HÌNH LÀ TÙY CHỌN
Nếu không tạo `config.yaml`, VoluDoc vẫn tự động quét thư mục, lấy tên thư mục làm tiêu đề trang và tự khám phá toàn bộ tệp Markdown theo thứ tự bảng chữ cái hoặc tiền tố số!
:::

Tiếp theo, hãy tìm hiểu cách làm giàu tài liệu Markdown bằng frontmatter trong **[Bước 4: Viết Markdown & Frontmatter](03-markdown-and-frontmatter.md)**.
