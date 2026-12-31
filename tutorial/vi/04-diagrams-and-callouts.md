---
title: "Sơ đồ, Tab mã nguồn & Toán học"
description: "Hiển thị sơ đồ Mermaid tương tác, tab mã nguồn đồng bộ, công thức toán KaTeX tải lười, bảng GFM, hộp chú thích và tô màu cú pháp không phụ thuộc ngoài."
layout: doc
order: 5
tags: [mermaid, diagrams, code-tabs, katex, math, tables, callouts, syntax-highlighting, markdown, tieng-viet]
---

# Sơ đồ, Tab mã nguồn & Toán học

VoluDoc tích hợp sẵn **Bảng GFM**, **sơ đồ Mermaid.js**, **Tab mã nguồn đồng bộ**, **công thức toán KaTeX tải lười**, **Danh sách công việc**, **Hộp chú thích** và **tô màu cú pháp không phụ thuộc thư viện ngoài** — biến Markdown thuần thành tài liệu kỹ thuật sinh động mà không cần cài thêm plugin.

---

## 1. Bảng Markdown (Chuẩn GFM)

Bảng theo chuẩn GitHub Flavored Markdown hỗ trợ căn trái (`:---`), căn giữa (`:---:`) và căn phải (`---:`), tự động cuộn ngang gọn gàng trên màn hình nhỏ:

| Tính năng | Cú pháp | Mức hỗ trợ | Ghi chú |
| :--- | :---: | ---: | :--- |
| **Bảng dữ liệu** | `\| cột \| cột \|` | Tích hợp sẵn | Tự cuộn ngang và hỗ trợ căn lề cột |
| **Danh sách việc** | `- [x] Hoàn thành` | Tích hợp sẵn | Ô đánh dấu trực quan sắc nét |
| **Sơ đồ Mermaid** | ```` ```mermaid ```` | Tích hợp sẵn | Lưu đồ, sơ đồ tuần tự, sơ đồ lớp dạng SVG |
| **Tab mã nguồn** | `:::tabs` / `:::code-group` | Tích hợp sẵn | Chuyển tab đồng bộ trên toàn trang |
| **Công thức toán** | `$...$` & `$$...$$` | Tích hợp sẵn | KaTeX tải lười — không tải nếu trang không có toán |
| **Hộp chú thích** | `:::tip` | Tích hợp sẵn | Hộp nổi bật với tiêu đề tùy chỉnh |
| **Tô màu cú pháp** | ```` ```ts ```` | Tích hợp sẵn | Tô màu lúc biên dịch kèm nút sao chép |
| **Chú thích cuối trang** | `[^1]` | Tích hợp sẵn | Tự đánh số và tạo liên kết quay lại |
| **Tô sáng chữ** | `==văn bản==` | Tích hợp sẵn | Thẻ `<mark>` ngữ nghĩa nội tuyến |
| **Gạch ngang chữ** | `~~văn bản~~` | Tích hợp sẵn | Kiểu hiển thị `<del>` ngữ nghĩa |

---

## 2. Sơ đồ Mermaid tương tác

Viết cú pháp Mermaid chuẩn trong khối mã có nhãn `mermaid`. VoluDoc tự động dựng thành đồ họa vector SVG sắc nét và đồng bộ theo chế độ sáng/tối.

### Ví dụ Lưu đồ (Flowchart)

```mermaid
graph TD
  User([Yêu cầu người dùng]) --> Router{API Router}
  Router -->|GET /posts| Cache[(Redis Cache)]
  Router -->|POST /auth| AuthServer[Dịch vụ OAuth]
  Cache -->|Có dữ liệu| User
  Cache -->|Không có| DB[(PostgreSQL)]
```

### Ví dụ Sơ đồ tuần tự (Sequence Diagram)

```mermaid
sequenceDiagram
  autonumber
  actor Client as Trình duyệt
  participant Gateway as API Gateway
  participant Auth as Máy chủ xác thực
  participant Backend as Dịch vụ lõi

  Client->>Gateway: POST /login (thông tin đăng nhập)
  Gateway->>Auth: Kiểm tra thông tin
  Auth-->>Gateway: 200 OK (JWT Token)
  Gateway-->>Client: Trả về Bearer Token
```

---

## 3. Danh sách công việc & Ô đánh dấu

Theo dõi danh mục phát hành hoặc lộ trình tính năng bằng cú pháp GFM tiêu chuẩn:

- [x] Cài đặt VoluDoc CLI (`npm install -D @volulabs/voludoc`)
- [x] Cấu hình tiêu đề, `siteUrl` và giao diện trong `config.yaml`
- [x] Viết các chương Markdown và sơ đồ Mermaid
- [ ] Chạy kiểm tra liên kết: `voludoc check . --strict`
- [ ] Xuất bản website tĩnh: `voludoc export .`

---

## 4. Hộp chú thích (Callout Containers)

Làm nổi bật mẹo hay, cảnh báo, lưu ý bảo mật và tài liệu tham khảo bằng `:::type [TIÊU ĐỀ]`:

:::tip THỰC HÀNH TỐT
Luôn chạy `npx voludoc check . --strict` trong CI để phát hiện liên kết gãy và `#anchor` sai trước khi triển khai.
:::

:::warning THAY ĐỔI TƯƠNG THÍCH
Đổi tên tệp Markdown sẽ làm thay đổi URL đầu ra, trừ khi bạn cập nhật các liên kết nội bộ hoặc dùng `redirect_from` (`voludoc check` sẽ báo ngay cho bạn biết).
:::

:::danger LƯU Ý BẢO MẬT
Tuyệt đối không đưa khóa API bí mật hoặc thông tin đăng nhập sản xuất vào kho Markdown công khai.
:::

:::note THAM KHẢO
Các loại hộp chú thích được hỗ trợ gồm: `tip`, `warning`, `danger`, `info` và `note`.
:::

---

## 5. Tô màu cú pháp tích hợp sẵn (Không phụ thuộc ngoài)

VoluDoc tô màu khối mã **ngay trong bước biên dịch**, không cần thư viện highlighter nặng và không thêm JavaScript tải trang. Mỗi khối mã đều có sẵn:
- Bảng màu riêng cho chế độ sáng và tối
- Nút sao chép vào khay nhớ tạm kèm thông báo theo ngôn ngữ trang
- Hỗ trợ TypeScript, JavaScript, JSON, YAML, HTML/XML, CSS, Bash/Shell, Python, Go, Rust, SQL và nhiều ngôn ngữ khác

```typescript
import { compileContent, generateStaticSite } from '@volulabs/voludoc';

const { manifest } = await compileContent({
  contentDir: './docs',
});

const site = generateStaticSite(manifest, {
  theme: 'docs',
  siteUrl: 'https://docs.example.com',
});

console.log(`Đã tạo ${site.files.length} tệp (${site.stats.totalPages} trang).`);
```

---

## 6. Tab mã nguồn đồng bộ (`:::tabs` / `:::code-group`)

Trình bày lệnh cài đặt cho nhiều trình quản lý gói hoặc đoạn mã nhiều ngôn ngữ song song bằng `:::tabs` (hoặc `:::code-group`). Đặt nhãn từng khối mã với `[nhãn]` hoặc `title="nhãn"`:

````markdown
:::tabs
```bash [npm]
npm install -D @volulabs/voludoc
```
```bash [pnpm]
pnpm add -D @volulabs/voludoc
```
```bash title="yarn"
yarn add -D @volulabs/voludoc
```
:::
````

Ví dụ hiển thị trực tiếp:

:::tabs
```bash [npm]
npm install -D @volulabs/voludoc
```
```bash [pnpm]
pnpm add -D @volulabs/voludoc
```
```bash title="yarn"
yarn add -D @volulabs/voludoc
```
:::

Khi người đọc chuyển tab (ví dụ chọn **pnpm**), mọi nhóm `:::tabs` khác trên cùng trang có nhãn **pnpm** cũng tự động chuyển theo.

---

## 7. Công thức toán học (KaTeX tải lười)

Viết công thức nội tuyến bằng một cặp dấu đô-la (`$E = mc^2$`) và công thức độc lập bằng hai cặp dấu đô-la (`$$...$$`):

```markdown
Phương trình năng lượng nội tuyến: $E = mc^2$, với chỉ số $a_i + b^2 = c_n$.

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$
```

Ví dụ hiển thị trực tiếp:

Phương trình năng lượng nội tuyến: $E = mc^2$, với chỉ số $a_i + b^2 = c_n$.

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$

:::tip KHÔNG TỐN TÀI NGUYÊN & AN TOÀN VỚI ĐƠN VỊ TIỀN TỆ
VoluDoc chỉ chèn CSS và script KaTeX ở những trang thực sự có cú pháp toán học — các trang tài liệu thông thường hoàn toàn không phải tải KaTeX. Các số tiền thông thường như `$5 mỗi tháng và $10 mỗi tài khoản` được bỏ qua tự động.
:::

Tiếp theo, tìm hiểu cách VoluDoc xử lý liên kết nội bộ, đóng gói tài nguyên và nhận diện favicon trong **[Bước 6: Liên kết, Tài nguyên & Media](05-linking-and-assets.md)**.
