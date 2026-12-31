---
title: "Giao diện, Biến thiết kế & Component"
description: "Chọn giao diện tích hợp hoặc gói npm cắm-là-chạy, tùy biến màu sắc & phông chữ bằng biến --volu-*, tạo trang chủ trực quan, lắp ghép component HTML với slot và ghi đè từng phần giao diện."
layout: doc
order: 7
tags: [themes, design-tokens, volu-tokens, layouts, components, swizzling, tieng-viet]
---

# Giao diện, Biến thiết kế & Component

Trong VoluDoc, **viết Markdown là trọng tâm** — giao diện chỉ là lớp cắm-là-chạy tùy chọn. Bạn có thể đổi toàn bộ diện mạo bằng một dòng trong `config.yaml`, chỉnh màu thương hiệu qua bộ biến `--volu-*` thống nhất hoặc ghi đè từng component riêng lẻ mà không cần tách nhánh (fork) cả giao diện.

---

## 1. 7 Giao diện tích hợp sẵn

Khai báo `theme:` trong `config.yaml` (hoặc truyền `--theme` khi chạy `voludoc serve` / `voludoc export`):

| Mã giao diện | Phù hợp nhất cho |
| :--- | :--- |
| `docs` | Tài liệu kỹ thuật có thanh điều hướng thu gọn, mục lục bài viết và tìm kiếm tức thì |
| `developer` | Cổng nhà phát triển và hướng dẫn SDK với thanh trên gọn gàng, tối ưu đọc mã nguồn |
| `hyperbook` | Sổ tay, khóa học và tài liệu hướng dẫn nhiều chương có cấu trúc rõ ràng |
| `workspace` | Trải nghiệm đọc tập trung kiểu không gian làm việc kèm thẻ thuộc tính trang |
| `minimal-stream` | Bài luận tối giản, ghi chú cá nhân và bản tin kỹ thuật |
| `api-console` | Tài liệu tham khảo API ba cột kèm bảng yêu cầu / phản hồi |
| `portfolio` *(bí danh: `personal`)* | Website cá nhân có phần giới thiệu nổi bật, danh mục dự án, blog và liên kết ngược |

```yaml
# config.yaml
theme: developer
```

---

## 2. Gói giao diện chính thức & Cộng đồng (`@volulabs/voludoc-themes`)

Cần thêm bố cục như trang đích sản phẩm, tạp chí biên tập hoặc nhật ký phiên bản? Hãy cài `@volulabs/voludoc-themes` (hoặc bất kỳ gói cộng đồng `voludoc-theme-*` nào) và khai báo ngay trong `config.yaml`:

```bash
npm install --save-dev @volulabs/voludoc-themes
```

```yaml
# Trang đích sản phẩm & doanh nghiệp nhỏ (hero, tính năng, các bước, biểu mẫu đăng ký & liên hệ)
theme: "@volulabs/voludoc-themes/landing"

# Tạp chí biên tập (bài nổi bật, lưới bài viết, thẻ chủ đề)
theme: "@volulabs/voludoc-themes/magazine"

# Nhật ký phiên bản sản phẩm (dòng thời gian phát hành)
theme: "@volulabs/voludoc-themes/changelog"
```

### Biểu mẫu tĩnh trong giao diện `landing`
Vì VoluDoc tạo website tĩnh 100%, giao diện `landing` tích hợp sẵn `<NewsletterForm />` và `<ContactForm />` hoạt động không cần máy chủ backend — chỉ cần cấu hình endpoint biểu mẫu trong `config.yaml` (`themeConfig.forms.newsletter` / `themeConfig.forms.contact`) cho **Formspree**, **Web3Forms**, **Netlify Forms**, **Mailchimp** hoặc webhook riêng (tích hợp sẵn trường honeypot chống spam).

### Khối trang chủ trực quan (`sections:`) & Page Builder trong Studio
Muốn thiết kế trang chủ đẹp mắt mà không cần viết HTML hay CSS? Khai báo danh sách `sections:` ngay trong frontmatter của `index.md` — hoặc nhấn **Page Builder** trong **VoluDoc Studio** để thêm, sắp xếp lại, chỉnh sửa và xem trước trực quan. VoluDoc cung cấp sẵn **14 loại khối đáp ứng** hoạt động mượt mà trên giao diện `landing` cũng như mọi giao diện tích hợp:

`hero`, `logos`, `stats`, `features`, `split`, `steps`, `testimonials`, `pricing`, `faq`, `gallery`, `about`, `latest-posts`, `cta` và `contact`.

```yaml
---
title: Acme Studio
sections:
  - type: hero
    eyebrow: "Thiết kế & Kỹ thuật"
    title: "Xây dựng phần mềm tinh gọn."
    subtitle: "Studio độc lập phát triển công cụ lập trình và tài liệu kỹ thuật."
    primaryCta: { label: "Xem sản phẩm", href: "#gallery" }
  - type: stats
    items:
      - { value: "40+", label: "Dự án ra mắt" }
      - { value: "99.9%", label: "Độ ổn định" }
  - type: latest-posts
    title: "Bài viết mới nhất"
    limit: 3
  - type: contact
    title: "Bắt đầu dự án cùng chúng tôi"
---
```

### Biểu ngữ thông báo toàn trang (`announcement:`)
Hiển thị thông báo phát hành, sự kiện hoặc cập nhật quan trọng trên mọi trang với thanh thông báo có thể đóng (tự ghi nhớ trạng thái) trong `config.yaml`:

```yaml
announcement:
  id: v0-1-release
  text: "VoluDoc v0.1 đã ra mắt cùng Trình tạo trang chủ trực quan (Page Builder)."
  linkText: "Xem có gì mới"
  linkHref: /changelog/
  dismissible: true
  variant: accent   # 'info' | 'accent' | 'warning'
```

VoluDoc tự động phân giải mã giao diện tích hợp, thư mục giao diện nội bộ (ví dụ `./my-theme`) và các gói giao diện npm trong cả `voludoc serve` lẫn `voludoc export`.

---

## 3. Bộ biến thiết kế chuẩn `--volu-*`

Mọi giao diện VoluDoc đều dùng chung quy ước biến CSS `--volu-*`. Khai báo màu thương hiệu, phông chữ hoặc độ bo góc **một lần duy nhất** trong `config.yaml` tại `themeConfig.tokens`, rồi thoải mái chuyển đổi giao diện mà không phải viết lại CSS:

```yaml
theme: docs
themeConfig:
  tokens:
    accent: "#e11d48"
    fontSans: "'Inter', system-ui, sans-serif"
    radius: "12px"
    dark:
      accent: "#fb7185"
      bg: "#090d16"
```

### Bảng tra cứu biến `--volu-*`

| Khóa trong `config.yaml` | Biến CSS | Công dụng |
| :--- | :--- | :--- |
| `bg` | `--volu-bg` | Màu nền trang |
| `surface` | `--volu-surface` | Thẻ nội dung, hộp thoại, khung nổi |
| `surfaceSubtle` | `--volu-surface-subtle` | Hộp chú thích, tiêu đề bảng, nền nhẹ |
| `sidebarBg` | `--volu-sidebar-bg` | Nền thanh điều hướng bên trái |
| `text` | `--volu-text` | Màu tiêu đề chính và chữ đậm |
| `textSecondary` | `--volu-text-secondary` | Màu chữ nội dung chính |
| `textMuted` | `--volu-text-muted` | Ngày đăng, chú thích, nhãn phụ |
| `border` | `--volu-border` | Đường kẻ mảnh, viền thẻ và phân cách |
| `accent` | `--volu-accent` | Màu nhấn thương hiệu, liên kết, mục đang chọn |
| `accentHover` | `--volu-accent-hover` | Màu nhấn khi rê chuột |
| `accentSoft` | `--volu-accent-soft` | Nền nhấn dịu nhẹ |
| `codeBg` / `codeText` | `--volu-code-bg` / `--volu-code-text` | Nền và chữ của khối mã nguồn |
| `fontSans` / `fontMono` | `--volu-font-sans` / `--volu-font-mono` | Phông chữ không chân & chữ đơn cách |
| `radius` | `--volu-radius` | Độ bo góc mặc định |
| `contentWidth` | `--volu-content-width` | Chiều rộng tối đa của vùng đọc văn bản |

:::tip KHÔNG BỊ KHÓA CỨNG GIAO DIỆN
Các biến thiết kế bạn khai báo sẽ được làm sạch an toàn và ánh xạ tự động sang cả giao diện dùng `--volu-*` (như `@volulabs/voludoc-themes`) lẫn toàn bộ 7 giao diện tích hợp — bao gồm cả trang `404.html`.
:::

---

## 4. Component lắp ghép & Ghi đè từng phần ("Swizzling")

Bộ máy template HTML gọn nhẹ của VoluDoc cho phép viết component và bố cục bằng thẻ HTML quen thuộc, slot và cấu trúc điều khiển kiểu Mustache mà không cần bước build JavaScript:

- **Điều kiện**: `{{#if posts}}...{{else}}...{{/if}}`, `{{#if page.kind == "post"}}...{{/if}}`
- **Vòng lặp**: `{{#each posts}}...{{/each}}` (hỗ trợ `this`, `@index`, `@first`, `@last`)
- **Thẻ Component & Slot**: `<Card title="Xin chào"><slot /></Card>` và slot đặt tên (`<div slot="actions">...</div>` &rarr; `<slot name="actions" />`)
- **Thoát HTML an toàn**: `{{ expr }}` tự động escape HTML; dùng `{{{ html }}}` cho HTML đã biên dịch tin cậy như `{{{content}}}`

### Ghi đè bất kỳ component nào mà không cần fork theme

Khi dùng giao diện lắp ghép (như `@volulabs/voludoc-themes/magazine`), chỉ cần đặt tệp `.html` trùng tên vào `components/` hoặc `.voludoc/overrides/` để thay riêng thành phần đó:

```html
<!-- .voludoc/overrides/Footer.html -->
<footer class="mag-footer">
  <div class="mag-footer-inner">
    <span>&copy; {{year}} {{siteTitle}} — Phát triển bởi đội ngũ của chúng tôi</span>
  </div>
</footer>
```

### Chèn Slot cho 7 giao diện tích hợp sẵn

Ngay cả khi dùng 7 giao diện tích hợp sẵn, đặt bất kỳ tệp nào dưới đây vào `components/` hoặc `.voludoc/overrides/` sẽ tự động chèn HTML vào đúng vị trí trên trang:
- `Banner.html` — Thanh thông báo ở đầu trang
- `BeforeContent.html` — Nội dung chèn ngay phía trên bài viết chính
- `AfterContent.html` — Nội dung chèn ngay bên dưới bài viết (ví dụ hộp đăng ký bản tin hoặc đánh giá bài viết)
- `Footer.html` — Chân trang tùy chỉnh

---

## 5. Component tái sử dụng ngay trong Markdown (`components/*.html`)

Đặt bất kỳ tệp HTML dùng chung nào vào `components/` (ví dụ `components/callout-card.html`) và gọi trực tiếp từ Markdown bằng thẻ PascalCase hoặc cú pháp khối:

```html
<!-- Cú pháp thẻ PascalCase -->
<CalloutCard title="Không cần bước build" badge="GỌN">
  HTML chuẩn + slot + biến thiết kế VoluDoc.
</CalloutCard>
```

```markdown
<!-- Cú pháp khối component -->
{{#component name="callout-card" title="Sẵn sàng cho đội ngũ" badge="PRO"}}
Tích hợp kiểm tra liên kết tự động, tìm kiếm tức thì và triển khai không cấu hình.
{{/component}}
```

*(Các đoạn mã nằm trong khối dấu nháy ngược ba lần tự động được bảo vệ nguyên văn, nên viết ví dụ `<CalloutCard>` trong tài liệu sẽ không bị thực thi nhầm.)*

### Ví dụ hiển thị trực tiếp

Đây là thẻ thực tế được dựng từ tệp `components/callout-card.html` trong chính kho tài liệu hướng dẫn này:

{{#component name="callout-card" title="Minh họa Component Tùy chỉnh Trực tiếp" badge="TRỰC QUAN"}}
Thẻ này được dựng từ `components/callout-card.html` bằng biến `--volu-*`. Hãy chỉnh tệp đó và xem nó cập nhật tức thì khi chạy `voludoc serve`!
{{/component}}

---

## 6. Bố cục trang tùy chỉnh (`layouts/*.html`) & Giao diện nội bộ (`theme/`)

### Bố cục trang tùy chỉnh
Tạo mẫu trang riêng trong `layouts/` (như `layouts/landing.html` hoặc `layouts/post.html`) và kích hoạt qua frontmatter (`layout: landing`).

Các biến giữ chỗ chính có sẵn trong bố cục và component:

| Biến giữ chỗ | Đầu ra / Mô tả |
| :--- | :--- |
| `{{{head}}}` | Thẻ meta SEO, canonical, OpenGraph, favicon, khởi tạo chế độ tối và phông chữ |
| `{{{styles}}}` / `{{{scripts}}}` | CSS đã biên dịch của giao diện và script trình duyệt (tìm kiếm, sáng/tối, sao chép, Mermaid) |
| `{{{content}}}` | Nội dung HTML biên dịch từ Markdown |
| `{{{sidebar}}}` / `{{{toc}}}` | Cây điều hướng đáp ứng và Mục lục tiêu đề bài viết |
| `{{{breadcrumbs}}}` / `{{{pagination}}}` | Đường dẫn phân cấp và nút chuyển Trang trước / Trang sau |
| `{{{searchModal}}}` / `{{{languagePicker}}}` | Hộp thoại tìm kiếm `Cmd/Ctrl+K` và bộ chuyển đổi ngôn ngữ |
| `{{title}}`, `{{description}}`, `{{siteTitle}}`, `{{homeHref}}`, `{{year}}` | Metadata của trang và toàn website |
| `posts`, `featuredPost`, `pages`, `navItems` | Mảng dữ liệu có cấu trúc dùng cho vòng lặp (`{{#each posts}}`) |
| `{{frontmatter.<field>}}` / `{{themeConfig.<field>}}` | Các trường tùy chỉnh từ frontmatter và `config.yaml` |

### Giao diện thư mục đa tệp kiểu Astro
Khởi tạo nhanh một thư mục giao diện gọn gàng ở bất kỳ đâu trên máy chỉ với một lệnh:

```bash
npx voludoc theme init ./my-theme --name "Giao Diện Của Tôi" --category docs
```

Hoặc tạo thư mục giao diện ngay trong `theme/` (hoặc `.voludoc/theme/`):

```text
my-theme/
├── theme.yaml               # id, name, extends, biến màu sáng/tối --volu-*
├── layouts/
│   ├── default.html
│   ├── home.html
│   └── post.html
├── components/              # tự quét đệ quy (hỗ trợ thư mục con như forms/)
│   ├── Header.html
│   ├── Footer.html
│   └── forms/
│       └── ContactForm.html
├── styles/                  # tự động gộp theo bảng chữ cái (01-base.css, 02-layout.css, ...)
│   └── 01-base.css
└── scripts/                 # tùy chọn JS phía trình duyệt (tự gộp theo bảng chữ cái)
    └── main.js
```

Xem trước thư mục giao diện với chế độ tự tải lại tức thì mỗi khi bạn sửa bất kỳ tệp HTML, CSS, JS hay `theme.yaml` nào:

```bash
npx voludoc serve ./content --theme ./my-theme
```

Tiếp theo, học cách xem trước trực tiếp và kiểm tra liên kết tự động trong **[Bước 8: Xem trước trực tiếp & Kiểm tra liên kết](07-live-preview-and-audit.md)**.
