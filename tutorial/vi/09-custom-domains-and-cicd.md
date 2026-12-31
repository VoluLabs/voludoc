---
title: "Tên miền riêng & Triển khai"
description: "Cấu hình tên miền riêng (CNAME), HTTPS, chuyển hướng tĩnh toàn trang và tạo cấu hình triển khai cho GitHub Pages, Cloudflare Pages, Netlify hoặc Vercel."
layout: doc
order: 10
tags: [custom-domain, cname, ssl, dns, hosting, vercel, netlify, cloudflare, tieng-viet]
---

# Tên miền riêng & Triển khai

Vì `voludoc export` xuất ra HTML, CSS, JavaScript và tài nguyên tĩnh hoàn toàn độc lập, bạn có thể gắn tên miền riêng và lưu trữ website ở bất kỳ đâu mà không cần máy chủ chạy ứng dụng.

---

## 1. Tên miền riêng trên GitHub Pages (`CNAME`)

Truyền cờ `--cname` khi xuất bản hoặc tạo workflow:

```bash
npx voludoc export ./content --output ./public --cname docs.mycompany.com --site-url https://docs.mycompany.com
```

VoluDoc tự động ghi tệp `CNAME` vào thư mục đầu ra và sử dụng `https://docs.mycompany.com` cho thẻ canonical, `sitemap.xml` và `rss.xml`.

### Cấu hình bản ghi DNS

- **Tên miền phụ (ví dụ `docs.mycompany.com`)**:
  - Loại: `CNAME` &bull; Host: `docs` &bull; Giá trị: `<ten-github-cua-ban>.github.io.`
- **Tên miền gốc (ví dụ `myname.dev`)**:
  - Loại: `A` &bull; Host: `@` &bull; Giá trị: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`

Sau đó vào GitHub **Settings** &rarr; **Pages**, nhập tên miền của bạn và bật **Enforce HTTPS**.

---

## 2. Tạo cấu hình triển khai đa nền tảng một lệnh (`voludoc deploy-init`)

Thay vì tự viết tệp cấu hình hosting thủ công, bạn có thể khởi tạo sẵn cấu hình chuẩn cho nhà cung cấp mình chọn chỉ bằng một lệnh (hoặc xuất trực tiếp trong hộp thoại **Export** của VoluDoc Studio):

```bash
# GitHub Pages (.github/workflows/deploy.yml)
npx voludoc deploy-init github-pages --content-dir ./content --output ./public --branch main

# Cloudflare Pages
npx voludoc deploy-init cloudflare --content-dir ./content --output ./dist

# Netlify (netlify.toml)
npx voludoc deploy-init netlify --content-dir ./content --output ./public --clean-urls

# Vercel (vercel.json)
npx voludoc deploy-init vercel --content-dir ./content --output ./public --clean-urls
```

### Tham số cài đặt thủ công trên các nền tảng

- **Vercel**: Lệnh build `npx voludoc export ./content --output ./public`, Thư mục đầu ra `public`
- **Netlify**: Lệnh build `npx voludoc export ./content --output ./public`, Thư mục xuất bản `public`
- **Cloudflare Pages**: Lệnh build `npx voludoc export ./content --output ./dist`, Thư mục đầu ra `dist`

---

## 3. Chuyển hướng tĩnh toàn trang (`redirects:` trong `config.yaml`)

Giữ lại mọi đường dẫn cũ hoạt động trên mọi nền tảng hosting tĩnh (kể cả những nơi không hỗ trợ quy tắc rewrite ở máy chủ) bằng cách khai báo bản đồ `redirects:` trong `config.yaml`:

```yaml
redirects:
  /old-docs: /guides/installation
  /legacy/pricing.html: /pricing/
```

VoluDoc tự động tạo các trang HTML chuyển hướng tĩnh chuẩn (kèm `<meta http-equiv="refresh">`, thẻ canonical và JavaScript dự phòng) cho từng mục, song song với danh sách `redirect_from` ở cấp trang.

---

## 4. Cổng kiểm tra CI khuyên dùng trước khi triển khai

Kết hợp `voludoc check` và `voludoc export` để mọi liên kết gãy đều chặn quá trình triển khai trước khi lên sóng:

```bash
npx voludoc check ./content --strict --format github && npx voludoc export ./content --output ./public
```

Tiếp theo, học cách xuất bản tài liệu đa ngôn ngữ trong **[Bước 11: Đa ngôn ngữ & i18n](10-multilingual-and-i18n.md)**.
