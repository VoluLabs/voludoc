---
title: "Cài đặt & Tham khảo CLI"
description: "Cài đặt VoluDoc qua npm hoặc npx, chọn mẫu khởi tạo phù hợp và làm chủ toàn bộ lệnh cũng như tùy chọn CLI."
layout: doc
order: 2
tags: [getting-started, cli, install, npx, packages, tieng-viet]
---

# Cài đặt & Tham khảo CLI

Để bắt đầu với **VoluDoc**, bạn chỉ cần [Node.js](https://nodejs.org) (phiên bản 18 trở lên). Lõi biên dịch chỉ dùng 3 thư viện runtime gọn nhẹ, cài đặt trong vài giây và hoạt động mượt mà với `npx`, `npm`, `pnpm` hoặc `bun`.

---

## 1. Chạy ngay với `npx` (Không cần cài đặt)

Khởi tạo và xem trước website đầu tiên của bạn trong chưa đầy 60 giây:

```bash
# Khởi tạo dự án mới trong thư mục 'my-site'
npx voludoc init my-site

# Đi vào thư mục dự án
cd my-site

# Khởi chạy máy chủ xem trước tự động tải lại
npx voludoc serve .
```

VoluDoc sẽ khởi động máy chủ nội bộ tại `http://localhost:3000` và tự động tải lại trình duyệt mỗi khi bạn lưu tệp Markdown, hình ảnh hoặc `config.yaml`.

---

## 2. Cài đặt `voludoc` hoặc `@volulabs/voludoc`

VoluLabs phát hành cùng một lõi biên dịch dưới hai tên gói được đồng bộ phiên bản — bạn có thể chọn cách gọi thuận tiện nhất:

```bash
# Tên gói ngắn gọn (wrapper tiện lợi)
npm install -g voludoc

# Gói theo tổ chức (lõi chính)
npm install -g @volulabs/voludoc
```

Cả hai gói đều cung cấp đúng hai lệnh CLI giống hệt nhau: **`voludoc`** và bí danh ngắn **`volu`**.

```bash
voludoc --version
volu --help
```

### Thêm vào kho mã nguồn hiện có (Khuyên dùng cho nhóm)

```bash
npm install --save-dev @volulabs/voludoc
```

Thêm các lệnh sau vào `package.json`:

```json
{
  "scripts": {
    "docs:dev": "voludoc serve ./docs",
    "docs:build": "voludoc export ./docs --output ./public",
    "docs:check": "voludoc check ./docs --strict"
  }
}
```

### Các gói mở rộng tùy chọn

Bộ giao diện mở rộng và giao diện trực quan Studio được tách riêng để giữ lõi biên dịch siêu nhẹ:

```bash
# Tùy chọn: giao diện cắm-là-chạy bổ sung (Landing Page, Tạp chí biên tập, Nhật ký phiên bản)
npm install --save-dev @volulabs/voludoc-themes

# Tùy chọn: trình soạn thảo trực quan & xem trước ngay trên trình duyệt
npx @volulabs/voludoc-studio
```

Tìm hiểu thêm về kiến trúc gói trong **[Bước 12: Gói cài đặt, Studio & API](11-ecosystem-and-api.md)**.

---

## 3. Khởi tạo dự án mẫu & Thư mục giao diện

Dùng `voludoc init --template` để tạo nhanh cấu trúc dựng sẵn:

```bash
# Cổng tài liệu kỹ thuật (mặc định)
npx voludoc init my-docs --template docs --title "Tài liệu Acme"

# Trang đích sản phẩm hoặc doanh nghiệp nhỏ (hero, tính năng, các bước, biểu mẫu đăng ký & liên hệ)
npx voludoc init my-landing --template landing --title "Acme Studio"

# Tạp chí biên tập & blog
npx voludoc init my-journal --template magazine --title "Tạp chí Acme"

# Nhật ký phát hành sản phẩm (changelog)
npx voludoc init my-releases --template changelog --title "Phiên bản Acme"

# Cổng nhà phát triển, hồ sơ cá nhân, ghi chú tối giản hoặc tài liệu API
npx voludoc init my-dev-hub --template developer
npx voludoc init my-portfolio --template portfolio
npx voludoc init my-notes --template minimal
npx voludoc init my-api --template api
```

Muốn tự tạo giao diện đa tệp kiểu Astro? Khởi tạo thư mục giao diện mẫu chỉ bằng một lệnh:

```bash
npx voludoc theme init ./my-theme --name "Giao Diện Của Tôi" --category docs
```

Lệnh này tạo sẵn `theme.yaml`, `layouts/`, `components/`, `styles/` và `scripts/` kết nối với các biến thiết kế `--volu-*`, sẵn sàng xem trước trực tiếp bằng `npx voludoc serve ./content --theme ./my-theme`.

---

## 4. Bảng tham khảo đầy đủ các lệnh CLI

| Lệnh | Bí danh | Mục đích |
| :--- | :--- | :--- |
| `voludoc init [dir]` | — | Khởi tạo dự án mẫu (`--template docs\|landing\|magazine\|changelog\|portfolio\|developer\|minimal\|api`, `--title`) |
| `voludoc theme init <dir>` | — | Tạo khung thư mục giao diện đa tệp kiểu Astro (`--id`, `--name`, `-c/--category`, `--author`) |
| `voludoc serve [dir]` | `dev` | Chạy máy chủ xem trước có tự tải lại SSE cho cả nội dung và thư mục theme ngoài (`-p/--port`, `-h/--host`, `-t/--theme`, `-c/--config`, `--css`, `--base-url`) |
| `voludoc export <dir>` | `generate`, `site` | Xuất website HTML tĩnh hoàn chỉnh kèm tệp SEO, trang thẻ và `llms.txt` (`-o/--output`, `-t/--theme`, `-c/--config`, `--css`, `--cname`, `--base-url`, `--site-url`, `--clean-urls`, `--github-workflow`) |
| `voludoc check [dir]` | — | Kiểm tra liên kết nội bộ, `#anchor`, tệp include và ảnh thiếu (`-c/--config`, `--format terminal\|json\|github`, `--strict`, `--no-fail-on-broken-links`) |
| `voludoc deploy-init <provider>` | — | Tạo tệp cấu hình triển khai cho `github-pages`, `cloudflare`, `netlify` hoặc `vercel` (`--content-dir`, `-o/--output`, `-b/--branch`, `--clean-urls`, `--base-url`) |
| `voludoc build <dir>` | — | Biên dịch nội dung thành JSON manifest chuẩn hóa và chỉ mục tìm kiếm (`-o/--output`, `--search-index`, `--no-search-index`, `--stdout`, `--strict`, `-s/--silent`) |
| `voludoc watch <dir>` | — | Theo dõi thư mục và biên dịch gia tăng mỗi khi tệp nội dung thay đổi (`-c/--config`, `-o/--output`) |
| `voludoc init-gh-pages` | — | Tạo nhanh `.github/workflows/deploy.yml` để triển khai tự động lên GitHub Pages (`-b/--branch`, `--cname`) |

:::tip THỨ TỰ ƯU TIÊN CHỌN GIAO DIỆN
Nếu bạn bỏ qua `--theme`, `voludoc serve` và `voludoc export` sẽ tự động đọc trường `theme:` trong `config.yaml` (hỗ trợ tên giao diện tích hợp, thư mục giao diện nội bộ và gói giao diện npm). Truyền `--theme` trực tiếp trên CLI sẽ ghi đè cấu hình trong lần chạy đó.
:::

Tiếp theo, hãy xem cách bố trí thư mục tự động trở thành thanh điều hướng website trong **[Bước 3: Cấu trúc thư mục & Kiến trúc](02-folder-structure.md)**.
