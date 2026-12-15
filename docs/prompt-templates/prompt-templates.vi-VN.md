# Mẫu Prompt Zealakit (Prompt Templates)

[English](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.de-DE.md)

Quay lại: [Tổng quan](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md)

Copy và chỉnh lại các mẫu prompt tự nhiên dưới đây khi làm việc với trợ lý AI. Zealakit sẽ tự lo phần cấu trúc kỹ thuật, quy ước và kiểm tra phía sau theo 6 nguyên tắc:

1. **Không hỏi lặt vặt:** Khi mục tiêu và nền tảng khớp nhau, AI tự chọn mặc định gọn nhẹ (như bộ thành phần giao diện mặc định của Zealakit nếu bạn chưa chọn thư viện UI khác) và bắt tay vào làm ngay thay vì hỏi những câu vụn vặt.
2. **Chỉ xác nhận 1 lần khi có xung đột thật sự:** Nếu yêu cầu mâu thuẫn với nền tảng đã chọn (ví dụ: cần đọc ghi file máy tính trực tiếp trên web thuần trình duyệt), AI dừng 1 lần đưa **Phương án A** (điều chỉnh tính năng cho khớp) và **Phương án B** (đổi hoặc gắn thêm nền tảng phù hợp).
3. **Duyệt nhanh thiết kế & công nghệ trước khi tạo:** Trước khi khởi tạo dự án mới, agent sẽ hiển thị bảng tóm tắt ngắn gọn về Thiết kế hệ thống & Tech Stack để bạn duyệt nhanh một lần (hoặc góp ý/hỏi thêm) trước khi sinh code.
4. **Chạy được ngay từ đầu:** App và workspace mới luôn được tạo trong thư mục riêng `<project-name>/` với màn hình khởi động và cấu hình/dữ liệu local mặc định sẵn sàng — không bị trắng trang hay lỗi thiếu cấu hình.
5. **Kiểm tra cấu trúc & kiểm tra tĩnh trước khi báo xong (bạn tự chạy app):** Trước khi báo hoàn thành, agent rà soát cấu trúc, quy ước và chạy các kiểm tra tĩnh, build cùng unit test, rồi gửi bạn câu lệnh chính xác để tự khởi động và kiểm thử.
6. **Mặc định modular monolith qua HTTP (giao thức phụ & microservices là opt-in):** Hệ thống nhỏ đến vừa mặc định dùng một modular monolith qua HTTP, không tự ý thêm message broker hay tách microservices. Chỉ thêm giao thức phụ (EventBus/Redis Streams, gRPC, WebSocket/SSE, GraphQL) hoặc tách dịch vụ khi bạn hoặc Solution Architect (SA) yêu cầu rõ ràng, hoặc khi bạn ghi rõ dùng cho học tập, nghiên cứu, thử nghiệm.

---

## 1. Demo Nhỏ / Prototype Nhanh / Landing Page

### Format

> Dùng zealakit để tạo một bản demo tương tác nhanh hoặc landing page cho <ý tưởng và các màn hình chính>. Chỉ làm phần giao diện với dữ liệu mẫu thực tế để mở lên trình duyệt chạy được ngay mà không cần backend hay database. Tự chọn mặc định hợp lý không hỏi lặt vặt, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

### Example

> Dùng zealakit để tạo một bản demo giới thiệu sản phẩm và bảng tính giá cho "PulseNote" (hero section, xem trước tính năng gắn thẻ ghi chú trực tiếp, nút chuyển gói giá và FAQ). Chỉ làm phần giao diện với dữ liệu mẫu để chạy ngay trên trình duyệt, không hỏi lặt vặt, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

---

## 2. Ứng Dụng Web Hoàn Chỉnh

### Format

> Dùng zealakit để xây dựng ứng dụng web hoàn chỉnh cho <mục tiêu, luồng người dùng và các màn hình chính>. Chỉ dừng xác nhận 1 lần nếu có yêu cầu xung đột với web app; nếu không thì tự chọn mặc định hợp lý không hỏi lặt vặt, nối sẵn điều hướng, form, bộ lọc và dữ liệu local chạy được ngay, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

### Example

> Dùng zealakit để xây dựng ứng dụng web quản lý tài chính cá nhân với điều hướng nhiều màn hình (Tổng quan, Giao dịch, Ngân sách, Cài đặt), form có kiểm tra dữ liệu, bộ lọc và lưu dữ liệu local. Chỉ dừng xác nhận 1 lần nếu có xung đột với web app; nếu không thì tự chọn mặc định hợp lý, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

---

## 3. Ứng Dụng Full-Stack Một Repo (Next.js / Astro)

### Format

> Dùng zealakit để xây dựng ứng dụng web full-stack trong một repo duy nhất (dùng Next.js hoặc Astro) cho <sản phẩm, luồng người dùng và nhu cầu dữ liệu> gồm cả giao diện, xử lý phía server và database local mà không cần tách thành workspace nhiều app. Chỉ dừng xác nhận 1 lần nếu có xung đột thật sự; nếu không thì tự chọn mặc định hợp lý, nối sẵn màn hình khởi động và database local chạy được ngay, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

### Example

> Dùng zealakit để xây dựng ứng dụng Next.js full-stack một repo cho hệ thống đặt lịch và cổng khách hàng gồm trang giới thiệu công khai, quản lý lịch hẹn có đăng nhập, xử lý phía server và lưu SQLite local trong cùng một dự án. Chỉ xác nhận 1 lần nếu có xung đột; nếu không thì tự chọn mặc định hợp lý, nối sẵn dữ liệu local chạy được ngay, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build và gửi tôi câu lệnh để tự chạy.

---

## 4. Monorepo Full-Stack Quy Mô Lớn

### Format

> Dùng zealakit để tạo một không gian làm việc full-stack trong thư mục dự án riêng cho <sản phẩm, vai trò người dùng và luồng nghiệp vụ chính> gồm web hoặc mobile frontend, một backend API modular monolith qua HTTP (<chọn Hono/Go cho API gọn nhẹ hoặc NestJS cho hệ thống nhiều module, phân quyền RBAC phức tạp và mở rộng dài hạn>) và database local. Giữ cấu hình workspace gọn nhẹ theo mặc định (chỉ thêm bộ nhớ đệm build, giao thức phụ hay tách service nếu tôi/SA yêu cầu rõ hoặc dùng để học tập/thử nghiệm), chỉ dừng xác nhận 1 lần nếu có xung đột thật sự, nối sẵn màn hình khởi động và database local chạy được ngay, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build/test và gửi tôi câu lệnh để tự khởi động cả web lẫn backend.

### Example

> Dùng zealakit để tạo một không gian làm việc full-stack quản lý vận hành doanh nghiệp (nhiều phòng ban, phân quyền RBAC theo vai trò, phê duyệt nhiều bước, nhật ký kiểm toán và job nền định kỳ), gồm web app React (Next.js hoặc Vite React) và backend NestJS có cấu trúc module rõ ràng với database SQLite/PostgreSQL local. Tạo vào thư mục dự án riêng, giữ cấu hình workspace gọn nhẹ theo mặc định, chỉ dừng xác nhận 1 lần nếu có xung đột, nối sẵn mặc định chạy được ngay, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh/build/test và gửi tôi câu lệnh để tự khởi động cả web lẫn API.

---

## 5. Ứng Dụng Desktop & Mobile

### Format

> Dùng zealakit để tạo ứng dụng <desktop (Tauri) hoặc mobile (React Native / Lynx)> cho <mục tiêu và các thao tác file, hệ điều hành hoặc luồng di động>. Với ứng dụng mobile chưa nêu rõ ràng buộc runtime, hãy hỏi trước 3–4 câu ngắn (mức độ SDK native không có Expo Config Plugin, giới hạn dung lượng/khởi động hoặc nhúng vào host app native, công cụ build Xcode/Android Studio cục bộ so với Expo CNG, và nhu cầu cập nhật OTA) trước khi chọn Expo CNG (`react-native`), Bare React Native (kèm nguyên tắc không tự sửa `ios/`/`android/` khi chưa được phạm vi hóa và kiểm chứng), hoặc `lynx`. Tách bạch gọn gàng phần giao diện khỏi phần xử lý hệ thống/native/background, tạo vào thư mục dự án riêng, tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build, unit test và gửi tôi câu lệnh để tự chạy ứng dụng.

### Example

> Dùng zealakit để tạo ứng dụng desktop quản lý ghi chú Markdown và tài nguyên cho phép chọn thư mục trên máy tính, tìm kiếm ghi chú, xem trước Markdown và xuất gói dữ liệu. Tách riêng phần truy cập file khỏi giao diện, tạo vào thư mục dự án riêng, không hỏi lặt vặt, tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build và gửi tôi câu lệnh để tự mở ứng dụng.

---

## 6. Backend API Độc Lập & Background Workers

### Format

> Dùng zealakit để tạo một dịch vụ backend API modular monolith độc lập qua HTTP (và worker nền nếu cần) bằng <Hono/Go cho dịch vụ gọn nhẹ hiệu năng cao, NestJS cho hệ thống nhiều module, phân quyền phức tạp và quy mô doanh nghiệp, hoặc Rust Axum (mặc định) / Actix Web cùng SQLx hoặc SeaORM cho dịch vụ hệ thống hiệu năng cao> cho <nghiệp vụ, endpoints hoặc job định kỳ> với ranh giới trách nhiệm rõ ràng và cấu hình/database local sẵn sàng ngay. Không tự ý thêm message broker, gRPC, GraphQL, WebSocket/SSE hay tách microservices trừ khi tôi hoặc SA yêu cầu rõ (hoặc tôi ghi rõ để học tập/thử nghiệm). Tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh, build, unit test và gửi tôi câu lệnh để tự chạy và kiểm tra health check.

### Example

> Dùng zealakit để tạo một dịch vụ backend NestJS độc lập cho hệ thống quản lý đơn hàng và phân quyền doanh nghiệp (module Auth/RBAC, Orders, Billing, webhook receiver, job nền định kỳ, health check, kiểm tra dữ liệu đầu vào và lưu SQLite/PostgreSQL local). Tự chọn mặc định hợp lý không hỏi lặt vặt, tuân thủ chuẩn dự án, kiểm tra cấu trúc, chạy kiểm tra tĩnh, build, unit test và gửi tôi câu lệnh để tự khởi động dịch vụ.

---

## 7. AI, Hỏi Đáp Tài Liệu, Agents & Dữ Liệu/Phân Tích (Python)

### Format

> Dùng zealakit để tạo dự án Python <trợ lý AI / hỏi đáp tài liệu / agent / phân tích dữ liệu> cho <luồng xử lý và đầu vào/ra>. Tách rõ phần nạp dữ liệu, xử lý hoặc truy xuất, và phần kết nối mô hình với cấu hình local chạy được ngay. Tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test và gửi tôi câu lệnh để tự chạy.

### Example

> Dùng zealakit để tạo dịch vụ Python hỏi đáp tài liệu giúp đọc tài liệu PDF và Markdown trên máy rồi trả lời kèm trích dẫn nguồn. Tách rõ phần nạp tài liệu, tìm kiếm/truy xuất và kết nối mô hình với mặc định local hợp lý, tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test và gửi tôi câu lệnh để tự chạy.

---

## 8. Công Cụ CLI & Hệ Thống Hiệu Năng Cao (Rust)

### Format

> Dùng zealakit để xây dựng <công cụ dòng lệnh / worker nền / dịch vụ hiệu năng cao> bằng Rust cho <tác vụ xử lý chính>. Tách bạch phần xử lý cốt lõi khỏi phần đọc tham số dòng lệnh, đọc ghi file hoặc xử lý mạng. Tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test và gửi tôi câu lệnh để tự chạy.

### Example

> Dùng zealakit để xây dựng công cụ dòng lệnh Rust phân tích log, đọc file log nén, tính phân vị độ trễ và xuất ra JSON hoặc bảng tổng hợp. Tách riêng phần tính toán cốt lõi khỏi phần xử lý file và dòng lệnh, tuân thủ chuẩn dự án, kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test trên file mẫu và gửi tôi câu lệnh để tự chạy.

---

## 9. Thêm Tính Năng Vào Dự Án Hiện Có

### Format

> Kiểm tra thiết lập và hướng dẫn sẵn có của dự án trước, sau đó thêm <mô tả tính năng hoặc luồng mới> gọn gàng trong đúng ranh giới hiện tại. Không để sót phần code mẫu thừa, chạy kiểm tra cấu trúc, kiểm tra tĩnh, build và test trước khi báo xong, rồi gửi tôi câu lệnh để tự chạy.

### Example

> Kiểm tra thiết lập và hướng dẫn sẵn có của dự án trước, sau đó thêm tính năng "Công việc lặp lại" (lịch lặp, bộ lọc nhanh và lưu trữ lâu dài) theo đúng bố cục và quy ước hiện tại của dự án. Không để sót code mẫu thừa, chạy kiểm tra cấu trúc, kiểm tra tĩnh, build và test trước khi báo xong, rồi gửi tôi câu lệnh để tự chạy.

---

## 10. Mở Rộng Quy Mô & Hạ Tầng Cho Dự Án Hiện Có

### Format

> Kiểm tra thiết lập và hướng dẫn sẵn có của dự án trước, sau đó mở rộng thêm <ví dụ: đóng gói container, giao diện desktop, hoặc hạ tầng/giao thức opt-in do SA yêu cầu hoặc để học tập> một cách gọn gàng, không lặp lại màn hình sẵn có hay làm phức tạp hóa các phần nhỏ. Chạy kiểm tra cấu trúc và xác minh khởi chạy ổn trước khi báo xong.

### Example

> Kiểm tra thiết lập và hướng dẫn sẵn có của không gian làm việc này trước, sau đó thêm cấu hình đóng gói container cho web app và API mà không làm thay đổi hành vi tính năng hiện có hay thêm phần dư thừa. Chạy kiểm tra cấu trúc, kiểm tra tĩnh và build trước khi báo xong, rồi gửi tôi câu lệnh để tự khởi động.

---

## 11. Kiểm Toán, Tái Cấu Trúc & Dọn Dẹp Repository Đang Phình To

### Format

> Kiểm tra toàn bộ repository theo các hướng dẫn cấu trúc và quy ước. Báo cáo các file đặt sai chỗ, file quá lớn, đoạn xử lý thiếu an toàn hoặc lớp trừu tượng dư thừa kèm đánh đổi, dọn dẹp các vấn đề đã xác nhận, rồi kiểm tra lại bằng kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test và gửi tôi câu lệnh để tự chạy.

### Example

> Kiểm tra toàn bộ repository theo các hướng dẫn cấu trúc và quy ước. Báo cáo các thư mục đặt sai chỗ, file quá lớn hoặc cách đặt tên chưa đồng nhất kèm đánh đổi rõ ràng, sắp xếp lại gọn gàng đúng vị trí, rồi kiểm tra lại bằng kiểm tra cấu trúc, kiểm tra tĩnh, build, chạy test và gửi tôi câu lệnh để tự chạy.
