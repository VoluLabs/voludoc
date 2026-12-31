---
title: "Website Đa ngôn ngữ & Nhiều vùng (i18n)"
description: "Biên soạn tài liệu đa ngôn ngữ với thư mục con theo mã ngôn ngữ, tự động ánh xạ thanh điều hướng, bộ chuyển ngôn ngữ và tìm kiếm tách biệt từng ngôn ngữ."
layout: doc
order: 11
tags: [i18n, multilingual, localization, locales, sidebar, navigation, tieng-viet]
---

# Website Đa ngôn ngữ & Nhiều vùng (i18n)

VoluDoc giúp bạn viết, tổ chức và xuất bản tài liệu kỹ thuật hoặc website bằng nhiều ngôn ngữ mà không cần nhân bản tệp cấu hình hay tự lập trình bộ định tuyến phức tạp.

---

## 1. Cấu trúc thư mục

### Đơn ngôn ngữ vs. Đa ngôn ngữ
- **Đơn ngôn ngữ (Mặc định)**: Đặt toàn bộ tệp `.md` trực tiếp trong thư mục `content/` như bình thường. Không cần cấu hình thêm.
- **Đa ngôn ngữ**: Giữ ngôn ngữ mặc định ở thư mục `content/` và đặt mỗi ngôn ngữ bổ sung trong thư mục con khớp với mã ngôn ngữ đó (ví dụ `content/vi/`, `content/fr/`, `content/es/`):

```text
content/
├── config.yaml
├── index.md                   <-- Tiếng Anh (Ngôn ngữ mặc định: /index.html)
├── guides/
│   ├── getting-started.md     <-- Tiếng Anh: /guides/getting-started.html
│   └── advanced.md            <-- Tiếng Anh: /guides/advanced.html
└── vi/
    ├── index.md               <-- Tiếng Việt (/vi/index.html)
    └── guides/
        └── getting-started.md <-- Tiếng Việt (/vi/guides/getting-started.html)
```

---

## 2. Cấu hình ngôn ngữ trong `config.yaml`

Bật chế độ đa ngôn ngữ bằng cách khai báo mục `locales` trong `config.yaml`:

```yaml
title: "Tài liệu Acme"

locales:
  en:
    label: "English"
    lang: "en-US"
  vi:
    label: "Tiếng Việt"
    lang: "vi-VN"
```

VoluDoc sẽ tự động:
- Hiển thị nút chuyển đổi ngôn ngữ trên thanh điều hướng ở mọi giao diện (`personal`, `docs`, `developer`, `hyperbook`, `workspace`, v.v.).
- Gắn đúng thuộc tính `<html lang="..." dir="...">`.
- Chèn thẻ SEO `<link rel="alternate" hreflang="..." />`.
- Cung cấp sẵn từ điển giao diện (Tiếng Anh, Tiếng Việt, Tiếng Pháp, Tiếng Tây Ban Nha) cho mục lục, ô tìm kiếm, nút sao chép và nút Trang trước/Trang sau.

---

## 3. Thanh điều hướng bên trái ở chế độ đa ngôn ngữ

Khi người đọc đổi ngôn ngữ, thanh điều hướng tự động cập nhật theo ngôn ngữ đang chọn. VoluDoc hỗ trợ hai mô hình điều hướng:

### Cách A: Điều hướng dùng chung (Tự động ánh xạ xuyên ngôn ngữ)
Khai báo một khối `navigation:` duy nhất. VoluDoc tự động ánh xạ từng mục sang bản dịch tương ứng ở ngôn ngữ đích và bỏ qua gọn gàng các trang chưa có bản dịch (**Chiến lược trang chưa dịch**):

```yaml
navigation:
  - source: index.md
    title: "Home"
  - source: guides/getting-started.md
    title: "Getting Started"
  - source: guides/advanced.md
    title: "Advanced Topics"
```

**Kết quả**:
- Ở bản Tiếng Anh: Hiển thị đủ cả ba trang.
- Ở bản Tiếng Việt: Tự động liên kết tới `vi/index.md` và `vi/guides/getting-started.md` bằng tiêu đề đã dịch. Nếu `guides/advanced.md` chưa có bản Tiếng Việt, mục đó sẽ tự ẩn để người đọc không bao giờ gặp lỗi 404.

### Cách B: Điều hướng riêng cho từng ngôn ngữ
Nếu muốn cấu trúc mục lục, thứ tự hoặc nhãn tiêu đề hoàn toàn riêng cho từng ngôn ngữ, khai báo `navigation:` ngay bên dưới mỗi locale:

```yaml
locales:
  en:
    label: "English"
    navigation:
      - source: index.md
        title: "Home"
      - source: guides/getting-started.md
        title: "Getting Started"
  vi:
    label: "Tiếng Việt"
    navigation:
      - source: vi/index.md
        title: "Trang chủ"
      - source: vi/huong-dan/bat-dau.md
        title: "Bắt đầu nhanh"
```

### Đảm bảo tôn trọng cấu hình tường minh
Khi đã khai báo `navigation:`, các tệp không nằm trong danh sách (như bản nháp, ghi chú nội bộ hoặc tệp thuộc ngôn ngữ khác) sẽ **không bao giờ** bị tự động nối thêm vào thanh bên.

---

## 4. Bộ chuyển đổi ngôn ngữ tương tác

Ở mọi giao diện (kể cả `personal` / `portfolio`), danh sách chuyển đổi ngôn ngữ:
- Mở và đóng mượt mà khi nhấn.
- Tự đóng khi nhấn ra ngoài hoặc bấm <kbd>Escape</kbd>.
- Sinh đường dẫn tương đối từ gốc để chuyển ngôn ngữ chính xác từ mọi trang con sâu bên trong.
- Giữ nguyên bài viết bạn đang đọc sang ngôn ngữ mới nếu đã có bản dịch; nếu chưa có, tự động đưa an toàn về trang chủ của ngôn ngữ đích.

---

## 5. Nhãn giao diện bản địa hóa & Từ điển tùy chỉnh

VoluDoc tích hợp sẵn từ điển Tiếng Anh, Tiếng Việt, Tiếng Pháp và Tiếng Tây Ban Nha xuyên suốt mọi giao diện. Không có nhãn UI nào (như bảng thuộc tính, tiêu đề mục lục, nút phân trang hay ô tìm kiếm) bị viết cứng.

### Ví dụ nhãn bản địa hóa theo giao diện
- **Workspace**:
  - `📄 Type` &rarr; Tiếng Việt: `Loại` (`Trang` / `Bài viết`)
  - `⏱️ Reading Time` &rarr; Tiếng Việt: `Thời gian đọc` (`phút`)
  - `👤 Author` &rarr; Tiếng Việt: `Tác giả`
  - `🏷️ Category` &rarr; Tiếng Việt: `Danh mục`
- **Hyperbook**:
  - `{min} phút đọc`, `{count} từ`, Mục lục (`Mục lục`)
- **Portfolio**:
  - `Dự án nổi bật`, `Bài viết & Ghi chú gần đây`, `Được liên kết tại:`
- **Minimal-Stream**:
  - `Trang chủ`, `← Trang trước`, `Trang sau →`
- **API-Console**:
  - `YÊU CẦU`, `PHẢN HỒI`

### Tùy chỉnh nhãn UI trong `config.yaml`

Bạn có thể đổi bất kỳ nhãn nào theo 3 cách thuận tiện:

1. **Theo từng ngôn ngữ** (`locales.<lang>.dict`):
   ```yaml
   locales:
     vi:
       label: "Tiếng Việt"
       dict:
         type: "Phân loại"
         readingTimeLabel: "Ước lượng thời gian"
         author: "Chủ bút"
         featuredProjects: "Dự án tiêu biểu"
   ```

2. **Toàn cục** (`dict`):
   ```yaml
   dict:
     readingTimeLabel: "Thời gian đọc"
     minuteShort: "phút"
     author: "Tác giả"
   ```

3. **Theo cấu hình giao diện** (`themeConfig.labels`):
   ```yaml
   themeConfig:
     labels:
       type: "Định dạng tài liệu"
       recentNotes: "Cập nhật gần đây"
   ```

---

## 6. SEO đa ngôn ngữ (`hreflang` & Tìm kiếm riêng từng ngôn ngữ)

Khi xuất bản website đa ngôn ngữ, VoluDoc tự động tạo:
- Thẻ `<link rel="alternate" hreflang="..." />` trong `<head>` của mọi trang HTML
- Các mục `<xhtml:link rel="alternate" hreflang="..." />` trong `sitemap.xml`
- Gói chỉ mục tìm kiếm tách riêng cho từng ngôn ngữ (`search-index-<lang>.json`) giúp kết quả tìm kiếm luôn khớp đúng ngôn ngữ người đọc đang xem

Tiếp theo, khám phá hệ sinh thái gói VoluLabs, VoluDoc Studio và TypeScript API trong **[Bước 12: Gói cài đặt, Studio & API](11-ecosystem-and-api.md)**.
