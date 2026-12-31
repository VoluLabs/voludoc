---
title: "SEO sản xuất, Clean URLs & GitHub Pages"
description: "Tự động tạo sitemap.xml, robots.txt, rss.xml, llms.txt, trang lưu trữ thẻ, đường dẫn sạch cleanUrls, ảnh chia sẻ og:image, trang 404.html và triển khai GitHub Pages tự động."
layout: doc
order: 9
tags: [seo, sitemap, rss, llms-txt, clean-urls, tags, deployment, github-pages, github-actions, tieng-viet]
---

# SEO sản xuất, Clean URLs & GitHub Pages

Khi chạy `voludoc export`, VoluDoc tạo ra một website tĩnh hoàn chỉnh, độc lập và sẵn sàng lên sóng — kèm đầy đủ tệp SEO kỹ thuật, thẻ chia sẻ mạng xã hội, trang tổng hợp thẻ và chỉ mục `llms.txt` thân thiện với AI hoàn toàn tự động.

---

## 1. Các đầu ra SEO & Hosting tự động

Khai báo tên miền gốc công khai và tùy chọn mặc định trong `config.yaml` (hoặc truyền qua cờ CLI):

```yaml
# config.yaml
title: "Tài liệu Acme"
siteUrl: "https://docs.acme.com"
ogImage: "assets/social-card.png"   # Ảnh og:image / twitter:image mặc định (ghi đè được theo từng trang)
cleanUrls: true                     # Xuất /guides/install/ thay vì /guides/install.html
```

Khi chạy `npx voludoc export ./content --output ./public`, VoluDoc tự động tạo ra:

| Tệp / Thẻ đầu ra | Tác dụng |
| :--- | :--- |
| **`sitemap.xml`** | Sơ đồ XML cho toàn bộ trang công khai và trang thẻ kèm ngày `lastmod` — và tự động thêm `xhtml:link` `hreflang` cho trang đa ngôn ngữ |
| **`robots.txt`** | Quy tắc chuẩn cho công cụ tìm kiếm trỏ thẳng tới `sitemap.xml` |
| **`rss.xml`** | Nguồn cấp RSS 2.0 chuẩn tự động tạo khi có bài viết (`kind: post`), kèm `<link rel="alternate" type="application/rss+xml">` trong `<head>` |
| **`llms.txt`** | Chỉ mục dạng Markdown súc tích (`# Tiêu đề`, `> Mô tả`, danh sách liên kết toàn bộ trang, bài viết và thẻ) tối ưu cho AI agent và trình thu thập LLM (tự bỏ qua nếu bạn có sẵn `llms.txt` riêng hoặc đặt `generateLlmsTxt: false`) |
| **Trang lưu trữ thẻ tự động** | Tự động tạo `/tags.html` + `/tags/<the>.html` (hoặc `/tags/` + `/tags/<the>/` khi bật `cleanUrls: true`) nếu nội dung có khai báo `tags` (không bao giờ ghi đè tệp `tags.md` tự viết; tắt bằng `generateTagPages: false`) |
| **`404.html`** | Trang báo lỗi đồng bộ phong cách theo biến thiết kế `--volu-*` của bạn (tự động bỏ qua nếu bạn tự tạo `404.md`) |
| **`.nojekyll`** | Ngăn GitHub Pages bỏ qua các thư mục bắt đầu bằng `_` hoặc chạy Jekyll lên sản phẩm xuất ra |
| **`search-index.json`** | Chỉ mục tìm kiếm toàn văn gọn nhẹ (và tách riêng `search-index-<lang>.json` cho từng ngôn ngữ trên site đa ngôn ngữ) |
| **Thẻ chia sẻ, Canonical & Favicon** | `<link rel="canonical">`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `twitter:card` (`summary_large_image` khi có ảnh, ngược lại `summary`), `twitter:image` và `<link rel="icon">` |

### Đường dẫn sạch (`cleanUrls: true`)

Mặc định VoluDoc xuất dạng `about.html` để tương thích tối đa khi mở trực tiếp tệp trên máy hoặc mọi máy chủ tĩnh. Bật `cleanUrls: true` trong `config.yaml` (hoặc truyền `--clean-urls` cho `voludoc export`) để xuất tệp theo thư mục (`about/index.html`) và đường dẫn sạch kết thúc bằng dấu gạch chéo (`/about/`) đồng bộ xuyên suốt thanh điều hướng, phân trang, tìm kiếm, chuyển ngôn ngữ, canonical, `sitemap.xml`, `rss.xml` và `llms.txt`:

```bash
npx voludoc export ./content --output ./public --clean-urls
```

---

## 2. Triển khai GitHub Pages chỉ với một lệnh

```mermaid
sequenceDiagram
  autonumber
  actor Author as ✍️ Bạn (Người viết)
  participant Git as 📦 Kho GitHub
  participant Action as ⚡ GitHub Actions
  participant Pages as 🌐 GitHub Pages

  Author->>Git: git push origin main
  Git->>Action: Kích hoạt Workflow triển khai
  Action->>Action: npx voludoc export ./content --output ./public
  Action->>Pages: Tải lên gói HTML tĩnh
  Pages-->>Author: https://username.github.io/repo/
```

### Bước 1: Tạo tệp `.github/workflows/deploy.yml`

Chạy `init-gh-pages` ngay trong kho mã của bạn (hoặc truyền `--github-workflow` khi chạy `voludoc export`):

```bash
npx voludoc init-gh-pages
# Tùy chọn: chỉ định nhánh git hoặc tên miền riêng
npx voludoc init-gh-pages --branch main --cname docs.mycompany.com
```

### Bước 2: Bật GitHub Actions trong cài đặt kho

1. Mở kho mã nguồn của bạn trên GitHub.
2. Vào **Settings** &rarr; **Pages**.
3. Trong mục **Build and deployment**, chọn **Source** là **GitHub Actions**.

### Bước 3: Đẩy nội dung Markdown lên

```bash
git add .
git commit -m "docs: publish with VoluDoc"
git push origin main
```

:::tip TRIỂN KHAI THEO ĐƯỜNG DẪN CON (`baseUrl` vs `siteUrl`)
Nếu website chạy ở đường dẫn con như `https://username.github.io/my-repo/`, hãy cấu hình:
- `siteUrl: "https://username.github.io"` (miền gốc công khai dùng cho thẻ canonical, `sitemap.xml` và `rss.xml`)
- `baseUrl: "/my-repo"` (tiền tố đường dẫn cho liên kết nội bộ và tài nguyên)
:::

Tiếp theo, tìm hiểu cách gắn tên miền riêng và tạo cấu hình triển khai cho Vercel, Netlify hoặc Cloudflare Pages trong **[Bước 10: Tên miền riêng & Triển khai](09-custom-domains-and-cicd.md)**.
