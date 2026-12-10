# Mẫu Prompt Zealakit (Prompt Templates)

[English](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/en.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/vi.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/cn.md)

Quay lại: [README_VI.md](https://github.com/zealakit/zealakit/blob/main/README_VI.md)

Copy và chỉnh lại các mẫu prompt tự nhiên dưới đây khi làm việc với trợ lý AI. Zealakit sẽ tự lo phần cấu trúc kỹ thuật và kiểm tra phía sau theo 4 nguyên tắc:

1. **Không hỏi lặt vặt:** Khi mục tiêu và nền tảng khớp nhau, AI tự chọn mặc định gọn nhẹ và bắt tay vào làm ngay thay vì hỏi những câu vụn vặt.
2. **Chỉ xác nhận 1 lần khi có xung đột thật sự:** Nếu yêu cầu mâu thuẫn với nền tảng đã chọn (ví dụ: cần đọc ghi file máy tính trực tiếp trên web thuần trình duyệt), AI dừng 1 lần đưa **Phương án A** (điều chỉnh tính năng cho khớp) và **Phương án B** (đổi hoặc gắn thêm nền tảng phù hợp).
3. **Chạy được ngay từ đầu:** App mới tạo luôn có sẵn màn hình khởi động và cấu hình/dữ liệu local mặc định — không bị trắng trang hay lỗi thiếu file cấu hình.
4. **Chạy thử thực tế trước khi báo xong:** Trước khi kết thúc, AI khởi chạy nhanh app, API hoặc CLI để chắc chắn chạy lên và phản hồi ổn, rồi tắt tiến trình tạm gọn gàng.

---

## 1. Tạo ứng dụng mới từ đầu (Web / Full-Stack Monorepo / API Service)

### Format

```text
Dùng zealakit để tạo một ứng dụng phục vụ <mục tiêu và các tính năng chính>. Nền tảng / hướng triển khai (không bắt buộc): <ví dụ: web app, monorepo web + API, hoặc API service>. Chỉ dừng xác nhận 1 lần nếu có yêu cầu xung đột với nền tảng đã chọn; nếu khớp thì tự chọn mặc định hợp lý không hỏi lặt vặt, nối sẵn màn hình khởi động và cấu hình/database local chạy được ngay, tuân thủ quy tắc cấu trúc của project, và chạy thử thực tế để chắc chắn app khởi động và phản hồi ổn trước khi báo xong.
```

### Example

```text
Dùng zealakit để tạo một ứng dụng quản lý công việc cho team, cho phép thêm, sửa, lọc công việc theo trạng thái hoặc nhãn, đặt hạn chót và độ ưu tiên, tìm kiếm, và chuyển đổi giữa dạng Danh sách và Kanban. Nền tảng / hướng triển khai: monorepo gồm web app React và một Node API gọn nhẹ lưu dữ liệu bằng SQLite local. Chỉ dừng xác nhận 1 lần nếu có yêu cầu xung đột với nền tảng đã chọn; nếu khớp thì tự chọn mặc định hợp lý không hỏi lặt vặt, nối sẵn màn hình khởi động và cấu hình/database local chạy được ngay, tuân thủ quy tắc cấu trúc của project, và chạy thử thực tế để chắc chắn cả web và API khởi động, phản hồi ổn trước khi báo xong.
```

---

## 2. Tạo dự án AI, Phân tích dữ liệu, Hệ thống hoặc Desktop (`Python` & `Rust`)

### Python (Hỏi đáp tài liệu, AI Agent, Phân tích dữ liệu, Chạy mô hình AI)

#### Format

```text
Dùng zealakit để tạo project Python cho bài toán <hỏi đáp tài liệu / AI agent tự động / phân tích dữ liệu / chạy mô hình AI> để xử lý <mô tả nhu cầu>. Chỉ dừng xác nhận 1 lần nếu yêu cầu xung đột với template đã chọn; nếu khớp thì dùng mặc định hợp lý, tách bạch phần đọc dữ liệu, xử lý chính và kết nối mô hình bên ngoài, có sẵn cấu hình local mặc định, và kiểm tra bằng tests cùng một lượt chạy thử thực tế trước khi báo xong.
```

#### Example

```text
Dùng zealakit để tạo project Python hỏi đáp tài liệu cho sổ tay kỹ thuật nội bộ bằng Markdown, hỗ trợ tìm kiếm thông tin và trả lời kèm trích dẫn nguồn. Chỉ dừng xác nhận 1 lần nếu yêu cầu xung đột với template đã chọn; nếu khớp thì dùng mặc định hợp lý, tách bạch phần nạp tài liệu, tìm kiếm, prompt và nhà cung cấp AI, có sẵn cấu hình local mặc định, và kiểm tra bằng tests cùng một lượt chạy thử thực tế trước khi báo xong.
```

### Rust (Xử lý file/media, CLI & Worker chạy nền, Service tải cao, Desktop App)

#### Format

```text
Dùng zealakit để tạo project Rust cho <xử lý file/media / CLI & worker chạy nền / backend service / ứng dụng desktop> để xử lý <mô tả nhu cầu>. Chỉ dừng xác nhận 1 lần nếu yêu cầu xung đột với template đã chọn; nếu khớp thì dùng mặc định hợp lý, tách phần xử lý cốt lõi khỏi lớp lệnh, mạng hoặc giao diện, và kiểm tra bằng các lệnh kiểm tra Rust, tests cùng một lượt chạy thử thực tế trước khi báo xong.
```

#### Example

```text
Dùng zealakit để tạo project Rust dạng CLI và worker chạy nền để theo dõi thư mục export local, kiểm tra file CSV/JSON hợp lệ và gửi theo lô lên webhook có thử lại và giới hạn thời gian chờ. Chỉ dừng xác nhận 1 lần nếu yêu cầu xung đột với template đã chọn; nếu khớp thì dùng mặc định hợp lý, tách phần xử lý cốt lõi khỏi CLI và kết nối mạng, và kiểm tra bằng các lệnh kiểm tra Rust, tests cùng một lượt chạy thử thực tế trước khi báo xong.
```

---

## 3. Thêm tính năng vào project có sẵn

### Format

```text
Xem cấu hình Zealakit và các hướng dẫn skill trong project trước, sau đó thêm <mô tả tính năng> vào project này. Chỉ dừng xác nhận 1 lần nếu tính năng xung đột với nền tảng hoặc stack hiện tại; nếu khớp thì đặt file đúng cấu trúc sẵn có, chạy đầy đủ kiểm tra và tests của project, rồi chạy thử để chắc chắn app vẫn mở và hoạt động bình thường.
```

### Example

```text
Xem cấu hình Zealakit và các hướng dẫn skill trong project trước, sau đó thêm tính năng lịch lặp lại cho công việc (hàng ngày, hàng tuần, hàng tháng) và nhắc việc quá hạn vào project này. Chỉ dừng xác nhận 1 lần nếu tính năng xung đột với nền tảng hoặc stack hiện tại; nếu khớp thì đặt file đúng cấu trúc sẵn có, chạy đầy đủ kiểm tra và tests của project, rồi chạy thử để chắc chắn app vẫn mở và hoạt động bình thường.
```

---

## 4. Mở rộng project có sẵn (Desktop App Shell, Docker, hoặc Hạ tầng tùy chọn)

### Format

```text
Xem cấu hình Zealakit của project trước, sau đó mở rộng project này với <desktop app shell / đóng gói Docker / Redis / Kafka>. Chỉ dừng xác nhận 1 lần nếu phần mở rộng xung đột với thiết lập hiện tại hoặc kéo thêm hạ tầng quá nặng so với quy mô; nếu phù hợp thì gắn gọn gàng sau các ranh giới sẵn có (tái sử dụng giao diện web hiện tại cho bản desktop mà không nhân bản code) và kiểm tra bằng Zealakit cùng một lượt chạy thử thực tế.
```

### Example

```text
Xem cấu hình Zealakit của project trước, sau đó gắn thêm desktop app shell cho macOS và Windows vào web app này và thêm cấu hình đóng gói Docker cho phần API. Chỉ dừng xác nhận 1 lần nếu phần mở rộng xung đột với thiết lập hiện tại; nếu phù hợp thì gắn phần desktop mà vẫn dùng chung giao diện web hiện có không nhân bản code, giữ phần Docker tách khỏi code ứng dụng, và kiểm tra bằng Zealakit cùng một lượt chạy thử thực tế.
```

---

## 5. Kiểm tra và dọn dẹp cấu trúc project

### Format

```text
Kiểm tra repo này bằng công cụ check cấu trúc của Zealakit và các hướng dẫn skill trong project. Liệt kê các file đặt sai chỗ, file quá lớn, cấu hình xử lý chưa an toàn hoặc phần code thiết kế rườm rà dư thừa, đề xuất cách sửa gọn nhất nếu có đánh đổi, rồi dọn dẹp và chạy lại kiểm tra, tests cùng một lượt chạy thử thực tế để chắc chắn app vẫn chạy ổn.
```

### Example

```text
Kiểm tra repo này bằng công cụ check cấu trúc của Zealakit và các hướng dẫn skill trong project. Liệt kê các file tính năng đặt sai chỗ, chỗ gọi trực tiếp thư viện ngoài bên ngoài lớp wrapper chung, file quá lớn hoặc phần trừu tượng thừa, đề xuất cách sửa gọn nhất nếu có đánh đổi, rồi dọn dẹp và chạy lại kiểm tra, tests cùng một lượt chạy thử thực tế để chắc chắn app vẫn chạy ổn.
```
