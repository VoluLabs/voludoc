---
title: "Viết Markdown & Frontmatter"
description: "Làm chủ metadata YAML frontmatter, bố cục trang, tác giả, ngày đăng, thẻ, bộ sưu tập động, include tái sử dụng và chuyển hướng tĩnh."
layout: doc
order: 4
tags: [markdown, frontmatter, yaml, metadata, tieng-viet]
---

# Viết Markdown & Frontmatter

VoluDoc hỗ trợ đầy đủ [CommonMark](https://commonmark.org) và GitHub Flavored Markdown (GFM), đồng thời mở rộng với **YAML Frontmatter** để quản lý metadata rõ ràng.

---

## Frontmatter là gì?

Frontmatter là khối YAML nằm giữa hai dòng ba dấu gạch ngang (`---`) ở ngay đầu tệp Markdown. Khối này cho phép bạn khai báo tiêu đề SEO, mô tả ngắn, bố cục trang, tác giả, ngày xuất bản, thẻ phân loại và nhiều tùy chọn khác.

Ví dụ:

```markdown
---
title: "Bắt đầu với Bộ nhớ đệm phân tán"
description: "Hướng dẫn chi tiết cách cấu hình cụm Redis và nhân bản dữ liệu."
layout: doc
order: 2
author: "Minh Anh"
publishedAt: 2026-08-29
categories: [architecture, backend]
tags: [redis, caching, scalability]
draft: false
---

# Bắt đầu với Bộ nhớ đệm phân tán

Nội dung chính bắt đầu ngay tại đây...
```

---

## Các trường Frontmatter được hỗ trợ

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `title` | `string` | Tiêu đề trang (hiển thị trên `<title>`, thẻ OpenGraph và đầu bài viết). |
| `description` | `string` | Mô tả ngắn dùng cho SEO và thẻ tóm tắt. |
| `layout` | `string` | Bố cục trang: `doc`, `post`, `profile`, `landing` hoặc `minimal`. |
| `order` | `number` | Vị trí sắp xếp trong danh sách và thanh điều hướng. |
| `publishedAt` | `date` | Ngày xuất bản (tự động định dạng trên bố cục blog/bài viết). |
| `author` | `string` | Tên hoặc biệt danh tác giả. |
| `ogImage` / `cover` | `string` | Ảnh chia sẻ mạng xã hội (`og:image` và `twitter:image`), ghi đè `ogImage` mặc định trong `config.yaml`. |
| `tags` | `string[]` | Danh sách từ khóa cho tìm kiếm và tự động sinh trang lưu trữ `/tags/`. |
| `categories` | `string[]` | Nhóm chủ đề dùng cho các trang bộ sưu tập (`collection`). |
| `redirect_from` | `string[]` | Các đường dẫn cũ sẽ tự động tạo trang HTML chuyển hướng sang tài liệu này. |
| `showFilters` | `boolean \| object` | Trên trang `kind: collection`, bật thanh lọc tương tác phía trình duyệt (`true` hoặc `{ search, categories, tags, sort }`). |
| `sections` | `Section[]` | Danh sách các khối trang chủ/landing chỉnh sửa được bằng YAML hoặc trực quan trong Page Builder của Studio. |
| `draft` | `boolean` | Khi đặt là `true`, loại bỏ trang này khỏi bản xuất bản chính thức. |

---

## Kế thừa & Giá trị mặc định

Nếu bạn không khai báo `title` trong frontmatter, VoluDoc sẽ tự động trích xuất tiêu đề `# Cấp 1` đầu tiên trong bài viết.

Nếu bài viết không có tiêu đề `#`, VoluDoc sẽ chuyển tên tệp thành tiêu đề dễ đọc (ví dụ `user-guides.md` &rarr; *"User Guides"*).

---

## Các bố cục trang chuyên biệt

VoluDoc hỗ trợ các bố cục phù hợp với từng loại nội dung:

### 1. `layout: doc` (Mặc định)
Bố cục tài liệu kỹ thuật tiêu chuẩn với thanh điều hướng bên trái có thể thu gọn, mục lục bài viết bên phải và nút chuyển Trang trước / Trang sau.

### 2. `layout: post`
Bố cục bài viết / blog hiển thị tác giả, thời gian đọc ước tính, ngày xuất bản và nhãn thẻ.

### 3. `layout: profile`
Bố cục hồ sơ cá nhân / portfolio với ảnh đại diện tròn, phần giới thiệu ngắn, liên kết mạng xã hội (GitHub, LinkedIn, X/Twitter, email) và danh sách dự án nổi bật.

```yaml
---
layout: profile
name: Minh Anh
bio: Kỹ sư phần mềm & Đóng góp mã nguồn mở
avatar: https://example.com/avatar.jpg
socials:
  github: https://github.com/username
  linkedin: https://linkedin.com/in/username
  email: minhanh@example.com
---
```

---

## Hỗ trợ Markdown nâng cao & HTML thuần

VoluDoc hỗ trợ đầy đủ Markdown tiêu chuẩn, GFM và mã HTML nội tuyến hoặc theo khối:

### 1. Thẻ HTML nội tuyến
Bạn có thể dùng trực tiếp các thẻ HTML ngữ nghĩa mà không cần thoát ký tự:
- Nhãn trạng thái: `<span style="background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: 600;">v0.1 LTS</span>`
- Phím tắt: `<kbd>Cmd</kbd> + <kbd>K</kbd>` hoặc `<kbd>Ctrl</kbd> + <kbd>P</kbd>`
- Đánh dấu chữ: `<mark>từ khóa nổi bật</mark>` và `<abbr title="Static Site Generator">SSG</abbr>`

### 2. Khối thu gọn `<details>` & `<summary>`
Hỗ trợ tự nhiên phần tử đóng/mở nội dung gốc của HTML:

```html
<details>
  <summary>Nhấn để mở tùy chọn nâng cao</summary>
  <p>Bên trong khối <code>&lt;details&gt;</code> này, bạn có thể chèn nội dung Markdown, đoạn mã hoặc danh sách!</p>
  <ul>
    <li>Tùy chọn A: Biên dịch tĩnh gia tăng</li>
    <li>Tùy chọn B: Xem trước trực tiếp trong bộ nhớ</li>
  </ul>
</details>
```

### 3. Danh sách công việc & Bảng GFM

- [x] Tuân thủ đầy đủ chuẩn CommonMark
- [x] Hỗ trợ thẻ HTML nội tuyến (<kbd>&lt;span&gt;</kbd>, <kbd>&lt;kbd&gt;</kbd>, <kbd>&lt;mark&gt;</kbd>)
- [x] Hỗ trợ khối đóng mở <kbd>&lt;details&gt;</kbd> và <kbd>&lt;summary&gt;</kbd>
- [x] Liên kết & hình ảnh dạng tham chiếu
- [ ] Plugin WebAssembly thử nghiệm

---

## Bộ sưu tập động & Bộ lọc tùy chọn (`kind: collection`)

Tạo danh sách bài viết hoặc trang tự động cập nhật bằng `kind: collection` kết hợp `filter`, `sort` và `limit`. Mặc định VoluDoc hiển thị danh sách thẻ tĩnh gọn gàng không kèm giao diện thừa; thêm `showFilters: true` (hoặc cấu hình chi tiết `{ search, categories, tags, sort }`) khi bạn muốn người đọc tự lọc ngay trên trang:

```yaml
---
kind: collection
title: Bài viết Kỹ thuật
filter:
  kind: post
  categories: [engineering]
sort:
  field: publishedAt
  direction: desc
limit: 10
showFilters: true        # Tùy chọn: bật thanh tìm kiếm, thẻ lọc & sắp xếp
showQuerySummary: false  # Tùy chọn: hiển thị dòng tóm tắt điều kiện lọc
---

Tổng hợp các bài viết kỹ thuật mới nhất.
```

---

## Chèn Markdown tái sử dụng (`<!-- @include -->`)

Dùng lại lưu ý chung, lệnh cài đặt hoặc cảnh báo ở nhiều trang mà không cần sao chép thủ công. Đặt tiền tố `_` cho tệp hoặc thư mục thành phần (ví dụ `_partials/install-note.md`) để VoluDoc tự động loại chúng khỏi URL xuất bản và thanh điều hướng:

```markdown
<!-- @include: ./_partials/install-note.md -->
```

VoluDoc xử lý include lồng nhau ngay lúc biên dịch, phát hiện vòng lặp include vô hạn và báo lỗi thiếu tệp khi bạn chạy `voludoc check`.

---

## Chuyển hướng tĩnh cấp trang (`redirect_from`)

Khi di chuyển hoặc đổi tên trang, hãy khai báo `redirect_from` trong frontmatter để mọi đường dẫn cũ và kết quả tìm kiếm vẫn dẫn đúng về trang mới bằng tệp HTML chuyển hướng tĩnh:

```yaml
---
title: Hướng dẫn khởi chạy nhanh
redirect_from:
  - /old-setup
  - /guides/getting-started
---
```

Với các chuyển hướng toàn trang hoặc trỏ ra ngoài, bạn cũng có thể khai báo mục `redirects:` trong `config.yaml`.

Tiếp theo, hãy khám phá sơ đồ, tab mã nguồn và công thức toán trong **[Bước 5: Sơ đồ, Tab mã nguồn & Toán học](04-diagrams-and-callouts.md)**.
