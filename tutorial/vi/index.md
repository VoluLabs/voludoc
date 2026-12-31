---
title: "Chào mừng tới VoluDoc: Chỉ Cần Viết"
description: "Tài liệu chính thức và hướng dẫn từng bước biến thư mục Markdown thành website tĩnh tốc độ cao, chuẩn SEO với VoluDoc."
layout: doc
order: 1
tags: [tutorial, documentation, introduction, markdown, publishing, tieng-viet]
---

# Chào mừng tới VoluDoc — Chỉ Cần Viết

Chào mừng bạn đến với tài liệu hướng dẫn chính thức của **VoluDoc** bằng **Tiếng Việt**! Chính trang tài liệu này cũng được xây dựng bằng VoluDoc từ các tệp Markdown thuần.

**VoluDoc** là trình biên dịch website tĩnh lấy nội dung làm trung tâm do **VoluLabs** phát triển. Triết lý cốt lõi rất đơn giản: **người viết chỉ cần tập trung viết Markdown, không phải lo duy trì công cụ build, bundler hay framework giao diện phức tạp.**

```mermaid
graph LR
  A[📝 Thư Mục Markdown] --> B(⚡ Trình Biên Dịch VoluDoc)
  B --> C[🌐 HTML Tĩnh + SEO + RSS]
  B --> D[🔍 Chỉ Mục Tìm Kiếm Toàn Văn]
  B --> E[🔗 Kiểm Tra Liên Kết Tự Động]
  C --> F[🚀 GitHub Pages / Mọi Static Host]
```

:::tip TRIẾT LÝ: CHỈ CẦN VIẾT
Thư mục Markdown của bạn là nguồn dữ liệu duy nhất. Giao diện (themes), bộ biến thiết kế `--volu-*` và công cụ trực quan **VoluDoc Studio** đều là các lớp cắm-là-chạy (plug-and-play) tùy chọn — giúp bạn bắt đầu viết ngay và đổi diện mạo website bất cứ lúc nào mà không cần sửa nội dung.
:::

---

## Lộ Trình Hướng Dẫn Đầy Đủ

Hãy đọc lần lượt 12 chương sau, hoặc nhảy thẳng đến tính năng bạn cần:

1. **[Cài đặt & CLI](01-installation.md)** — Cài đặt `voludoc` hoặc `@volulabs/voludoc`, khởi tạo dự án mẫu hoặc thư mục giao diện bằng `npx`, và nắm vững mọi lệnh CLI.
2. **[Cấu trúc thư mục & Điều hướng](02-folder-structure.md)** — Cách ánh xạ thư mục sang URL sạch, tiền tố số thứ tự, `order` trong frontmatter và cấu hình điều hướng tường minh.
3. **[Markdown & Frontmatter](03-markdown-and-frontmatter.md)** — Metadata YAML, trang vs. bài viết, ảnh chia sẻ (`ogImage`), thẻ, bản nháp, bộ lọc động `kind: collection`, Markdown include tái sử dụng, chuyển hướng tĩnh và HTML thuần.
4. **[Sơ đồ, Tab mã nguồn & Toán học](04-diagrams-and-callouts.md)** — Bảng GFM, sơ đồ Mermaid SVG, tab mã nguồn đồng bộ (`:::tabs`), công thức toán KaTeX tải lười, hộp chú thích (`:::tip`) và tô màu cú pháp không phụ thuộc ngoài.
5. **[Liên kết, Tài nguyên & Media](05-linking-and-assets.md)** — Tự động viết lại liên kết `.md` tương đối, kiểm tra neo tiêu đề (`#anchor`), đóng gói tài nguyên tĩnh, favicon và CSS/JS tùy chỉnh.
6. **[Giao diện, Token & Component](06-themes-and-styling.md)** — 7 giao diện tích hợp sẵn, gói `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`), Trình tạo trang chủ trực quan (`sections:`), biểu ngữ thông báo (`announcement:`), biến thiết kế `--volu-*`, giao diện thư mục kiểu Astro và ghi đè component.
7. **[Xem trước & Kiểm tra liên kết](07-live-preview-and-audit.md)** — Máy chủ phát triển nội bộ tự tải lại qua SSE (cho cả thư mục theme ngoài), kiểm tra liên kết/include chặt chẽ trong CI/CD (`--format github`) và soạn thảo trực quan với VoluDoc Studio.
8. **[SEO, Clean URLs & GitHub Pages](08-github-pages-deployment.md)** — Tự động tạo `sitemap.xml` (kèm `hreflang`), `robots.txt`, `rss.xml`, `llms.txt`, trang lưu trữ thẻ, đường dẫn sạch (`cleanUrls: true`), thẻ `og:image` / Twitter, `404.html` và quy trình GitHub Actions.
9. **[Tên miền riêng & Triển khai](09-custom-domains-and-cicd.md)** — Cấu hình `CNAME`, HTTPS, lệnh `voludoc deploy-init` cho GitHub Pages, Cloudflare Pages, Netlify, Vercel và chuyển hướng tĩnh toàn trang.
10. **[Đa ngôn ngữ & i18n](10-multilingual-and-i18n.md)** — Tổ chức thư mục đa ngôn ngữ (`vi/`, `fr/`, `es/`), tự động ánh xạ thanh điều hướng, chỉ mục tìm kiếm riêng từng ngôn ngữ và tùy biến từ điển UI.
11. **[Gói cài đặt, Studio & API](11-ecosystem-and-api.md)** — Hệ sinh thái gói VoluLabs (`@volulabs/voludoc`, `voludoc`, `@volulabs/voludoc-themes`, `@volulabs/voludoc-studio`), xây dựng giao diện kiểu Astro và lập trình với TypeScript API.

---

## Những Điểm Nổi Bật

| Tính năng | Sẵn dùng ngay không cần cấu hình |
| :--- | :--- |
| **Lõi biên dịch siêu gọn** | Chỉ 3 thư viện runtime nhẹ (`commander`, `yaml`, `zod`). Trỏ VoluDoc vào bất kỳ thư mục Markdown nào và xuất bản website hoàn chỉnh trong vài mili-giây. |
| **Giao diện cắm-là-chạy** | 7 giao diện tích hợp sẵn (`docs`, `developer`, `hyperbook`, `workspace`, `minimal-stream`, `api-console`, `portfolio`) cùng gói `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`), giao diện thư mục kiểu Astro (`voludoc theme init`) và các gói cộng đồng `voludoc-theme-*`. |
| **Trình tạo trang chủ & Biến `--volu-*`** | Dựng trang chủ với 14 khối giao diện đáp ứng qua `sections:` hoặc trực quan trong Studio; chỉnh màu chủ đạo, phông chữ và chế độ tối một lần trong `config.yaml` (`themeConfig.tokens`). |
| **Template lắp ghép & Ghi đè từng phần** | Tạo component tái sử dụng (`<Component />` + `<slot />`, `{{#if}}`, `{{#each}}`) hoặc ghi đè bất kỳ thành phần nào của giao diện chỉ bằng cách đặt tệp `.html` vào `components/` hoặc `.voludoc/overrides/`. |
| **Tab mã nguồn, Toán học & Mermaid** | Tô màu cú pháp lúc biên dịch kèm nút sao chép, tab mã nguồn đồng bộ `:::tabs`, công thức toán KaTeX tải lười (`$...$` / `$$...$$`), chú thích cuối trang và sơ đồ Mermaid. |
| **Chuẩn SEO sản xuất, Thẻ & `llms.txt`** | Tự động tạo `.nojekyll`, `sitemap.xml` (kèm `hreflang`), `robots.txt`, `rss.xml`, `llms.txt`, trang lưu trữ `/tags/`, `404.html`, tùy chọn `cleanUrls: true`, thẻ canonical, thẻ chia sẻ OpenGraph/Twitter và favicon. |
| **Tìm kiếm tức thì & Tự tải lại giao diện** | Chỉ mục tìm kiếm theo từng tiêu đề (`Cmd/Ctrl+K`) và tự động tải lại trình duyệt bằng SSE cho cả nội dung lẫn thư mục giao diện ngoài khi chạy `voludoc serve`. |
| **Kiểm tra liên kết, include & tài nguyên** | Phát hiện liên kết nội bộ gãy, `#anchor` thiếu, tệp include lỗi và ảnh mất ngay trên máy hoặc hiển thị trực tiếp trên GitHub Pull Request. |

Sẵn sàng xây dựng website đầu tiên? Chuyển sang **[Bước 2: Cài đặt & Tham khảo CLI](01-installation.md)**.
