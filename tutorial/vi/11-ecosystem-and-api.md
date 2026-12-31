---
title: "Gói cài đặt, Studio & API lập trình"
description: "Khám phá hệ sinh thái gói npm VoluLabs, khởi chạy trình soạn thảo trực quan VoluDoc Studio, tự xây dựng giao diện và sử dụng TypeScript API."
layout: doc
order: 12
tags: [packages, studio, api, typescript, themes-sdk, ecosystem, tieng-viet]
---

# Gói cài đặt, Studio & API lập trình

VoluDoc được tổ chức thành một bộ gói gọn gàng và mô-đun hóa dưới tổ chức npm **VoluLabs**. Lõi biên dịch luôn siêu nhẹ (chỉ 3 thư viện runtime), trong khi gói giao diện mở rộng và trình soạn thảo trực quan hoàn toàn là tùy chọn.

---

## 1. Hệ sinh thái gói VoluLabs

| Tên gói | Vai trò | Cài đặt / Chạy nhanh |
| :--- | :--- | :--- |
| **`@volulabs/voludoc`** | Lõi biên dịch, bộ tạo website tĩnh, kiểm tra liên kết, máy chủ xem trước và CLI (`voludoc` / `volu`) | `npm i -D @volulabs/voludoc` |
| **`voludoc`** | Gói tên ngắn đồng bộ tự động với `@volulabs/voludoc`, cung cấp cùng lệnh CLI `voludoc` / `volu` | `npx voludoc init my-site` |
| **`@volulabs/voludoc-themes`** | Bộ giao diện cắm-là-chạy tùy chọn (`landing`, `magazine`, `changelog` và giao diện cộng đồng) dùng chuẩn `--volu-*` | `npm i -D @volulabs/voludoc-themes` |
| **`@volulabs/voludoc-studio`** | Ứng dụng web trực quan tùy chọn để mở thư mục nội bộ, dùng Page Builder, chỉnh sửa và xem trước Markdown | `npx @volulabs/voludoc-studio` |

---

## 2. Trình soạn thảo trực quan tùy chọn: VoluDoc Studio

Muốn có không gian làm việc ngay trên trình duyệt để dựng trang chủ bằng Page Builder, xem trước nhiều giao diện, kiểm tra cây điều hướng, thử tìm kiếm hoặc xuất site chỉ bằng một cú nhấp? Hãy chạy **VoluDoc Studio**:

```bash
npx @volulabs/voludoc-studio
```

VoluDoc Studio chạy hoàn toàn cục bộ ngay trên trình duyệt của bạn:
- Mở bất kỳ thư mục Markdown nào trên máy hoặc dùng ngay các dự án mẫu có sẵn
- Chuyển đổi giữa trình soạn Markdown và **Page Builder** trực quan cho trang chủ
- Xem trước trực tiếp trên toàn bộ giao diện ở cả chế độ sáng và tối
- Kiểm tra JSON manifest, chỉ mục tìm kiếm và danh sách cảnh báo liên kết
- Xuất gói HTML tĩnh, file ZIP hoặc sinh cấu hình triển khai cho GitHub Pages, Cloudflare, Netlify và Vercel

*(Bạn không bao giờ bắt buộc phải dùng VoluDoc Studio để build hay triển khai — đây hoàn toàn là công cụ hỗ trợ trực quan tùy chọn.)*

---

## 3. Tự tạo & Đóng góp Giao diện

Bạn có thể tạo giao diện theo 2 cách — cả hai đều tuân theo chuẩn biến thiết kế `--volu-*` và hỗ trợ ghi đè component (swizzling):

### Cách A: Giao diện thư mục đa tệp kiểu Astro (Khuyên dùng)

Khởi tạo khung giao diện bằng `voludoc theme init` và xem trước mọi thay đổi tức thì với `voludoc serve`:

```bash
npx voludoc theme init ./my-theme --name "Clean Notebook" --category minimal
npx voludoc serve ./content --theme ./my-theme
```

Mọi giao diện chính thức trong `@volulabs/voludoc-themes` (`landing`, `magazine`, `changelog`) đều được viết theo cấu trúc này trong `packages/voludoc-themes/themes/<ten>/` (`theme.yaml`, `layouts/`, `components/`, `styles/`, `scripts/`) và biên dịch thành gói ESM chạy được trên cả trình duyệt lẫn Node.js bằng `npm run build:packages`.

### Cách B: TypeScript SDK (`defineTheme`)

Với các gói npm độc lập (`voludoc-theme-<ten>`) hoặc giao diện tạo bằng mã nguồn, sử dụng `defineTheme`:

```typescript
import { defineTheme } from '@volulabs/voludoc';

export const notebookTheme = defineTheme({
  id: 'notebook',
  name: 'Clean Notebook',
  description: 'Giao diện sổ tay tối giản đa thành phần.',
  category: 'minimal',
  tokens: {
    bg: '#fafaf9',
    surface: '#ffffff',
    text: '#1c1917',
    textMuted: '#78716c',
    border: '#e7e5e4',
    accent: '#0d9488',
    dark: {
      bg: '#141210',
      surface: '#1c1917',
      text: '#f5f5f4',
      border: '#292524',
      accent: '#2dd4bf',
    },
  },
  styles: `
    body { background: var(--volu-bg); color: var(--volu-text); font-family: var(--volu-font-sans); }
    .nb-wrap { max-width: var(--volu-content-width); margin: 0 auto; padding: 3rem 1.5rem; }
  `,
  components: {
    Header: `<header class="nb-wrap"><a href="{{homeHref}}">{{siteTitle}}</a></header>`,
    Footer: `<footer class="nb-wrap"><slot>&copy; {{year}} {{siteTitle}}</slot></footer>`,
  },
  layouts: {
    default: `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>{{{head}}}<style>{{{styles}}}</style></head>
<body>
  <Header />
  <main class="nb-wrap prose">{{{content}}}</main>
  <Footer />
  {{{searchModal}}}
  <script>{{{scripts}}}</script>
</body>
</html>`,
  },
});

export default notebookTheme;
```

Mọi component bạn định nghĩa trong `components:` đều tự động cho phép chủ trang ghi đè dễ dàng qua `components/<Ten>.html` hoặc `.voludoc/overrides/<Ten>.html`.

---

## 4. API lập trình TypeScript & Node.js

Nhúng VoluDoc trực tiếp vào script build tùy chỉnh, quy trình CMS hoặc công cụ Node.js của riêng bạn:

```typescript
import {
  compileContent,
  generateStaticSite,
  resolveThemeAsync,
  exportStaticSiteCli,
} from '@volulabs/voludoc';

// Cách A: Xuất website tĩnh mức cao (đọc ổ đĩa, tự nạp theme npm/nội bộ, ghi ra thư mục)
await exportStaticSiteCli('./content', {
  outputDir: './public',
  siteUrl: 'https://docs.example.com',
  cleanUrls: true,
});

// Cách B: Biên dịch & tạo site trong bộ nhớ (hỗ trợ cả virtualFiles trên trình duyệt)
const { manifest, diagnostics } = await compileContent({
  contentDir: './content',
});

const customTheme = await resolveThemeAsync('@volulabs/voludoc-themes/magazine', './content');
const site = generateStaticSite(manifest, {
  customTheme,
  siteUrl: 'https://journal.example.com',
  cleanUrls: true,
});

console.log(`Đã tạo ${site.files.length} tệp với ${diagnostics.length} chẩn đoán.`);
```

---

## Mục lục điều hướng nhanh

- [1. Giới thiệu](index.md)
- [2. Cài đặt & CLI](01-installation.md)
- [3. Cấu trúc thư mục & Điều hướng](02-folder-structure.md)
- [4. Markdown & Frontmatter](03-markdown-and-frontmatter.md)
- [5. Sơ đồ, Tab mã nguồn & Toán học](04-diagrams-and-callouts.md)
- [6. Liên kết, Tài nguyên & Media](05-linking-and-assets.md)
- [7. Giao diện, Token & Component](06-themes-and-styling.md)
- [8. Xem trước & Kiểm tra liên kết](07-live-preview-and-audit.md)
- [9. SEO, Clean URLs & GitHub Pages](08-github-pages-deployment.md)
- [10. Tên miền riêng & Triển khai](09-custom-domains-and-cicd.md)
- [11. Đa ngôn ngữ & i18n](10-multilingual-and-i18n.md)
- [12. Gói cài đặt, Studio & API](11-ecosystem-and-api.md)

**Chỉ cần viết — mọi thứ còn lại hãy để VoluDoc lo.**
