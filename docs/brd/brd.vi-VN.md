# Yêu cầu nghiệp vụ Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout:** `1.0.0-beta.13` chưa publish. Các bề mặt cho agent và các lệnh nằm trong [spec kỹ thuật](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md).

## Ai dùng tài liệu này

Bạn đang làm một sản phẩm nhỏ với AI coding agent. Bạn cần agent dùng lại cùng thông tin sản phẩm, cùng cấu trúc file, và một danh sách rõ những gì còn chờ bạn review.

## Vấn đề

Thông tin sản phẩm bị nhắc lại ở mỗi phiên. App, guide và demo có thể lệch nhau sau một lần đổi tên. Phiên sau lại phải tìm lại những gì đã chốt và việc còn dở.

## Zealakit giúp gì

Zealakit hỗ trợ coding agent. Plugin, skill hoặc kết nối MCP giúp agent xem trước một thay đổi, chờ bạn duyệt, ghi dự án, và kiểm kết quả. Thông tin sản phẩm đã duyệt và bản ghi review nằm trong dự án, nên phiên sau hỏi được bước tiếp theo.

Bạn vẫn quyết định sản phẩm, review ảnh và video, và duyệt release. Zealakit không publish sản phẩm và không chọn model thay bạn.

## Ví dụ

Một freelancer cần danh sách liên hệ chạy local. Bạn duyệt một feature: `Export contacts to CSV`. Cloud sync vẫn ở mức đề xuất, nên không đưa vào trang launch và guide.

Bạn bắt đầu từ template Vite React, thêm phần export, và giữ một màu cùng giọng thương hiệu. Sau đó bạn chuẩn bị guide ngắn, trang launch, ảnh chụp thật và demo ngắn. Phiên sau đọc cùng các file đó và hiện bước còn dở. Nếu bạn đổi tên feature export, các output liên quan bị đánh dấu để review.

Walkthrough đã kiểm tra nằm ở [Theo một feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.vi-VN.md).

## Khi nào coi là đạt

| ID | Bạn có thể | Một lần kiểm đạt cho thấy |
| --- | --- | --- |
| B1 | Có cùng cấu trúc dự án khi chạy lại từ đầu | Hai lần create sạch lên plan cùng path và dependency. Thêm lại cùng recipe vẫn giữ chỉnh sửa thủ công. |
| B2 | Ghi audience, thuật ngữ, feature và brand một lần | Thư mục khác với thông tin khác vẫn tách riêng. Phiên mới mở lại được một feature từ file local. |
| B3 | Hỏi một capability và thấy vì sao một recipe phù hợp | Một recipe đơn giản và một recipe có hướng dẫn hiện kết quả khớp, lựa chọn bị loại, và bước thủ công còn lại. |
| B4 | Hoàn thành một ví dụ chạy được | App ví dụ build được, và CSV export khớp danh sách liên hệ kỳ vọng. |
| B5 | Giữ guide, page, screenshot và demo cùng một tên feature | Mỗi output dùng tên feature đã phát hành. Đổi tên feature đó thì các output bị ảnh hưởng bị đánh dấu. |
| B6 | Xem trạng thái ngắn và bước tiếp theo | Summary nằm trong giới hạn kích thước. Việc chưa xong nêu blocker hoặc hành động tiếp theo. |
| B7 | Giữ cách cài và workflow hiện tại vẫn chạy | Cài core và cài pack vẫn đạt, và báo cáo tách được check đã đạt, thất bại và đang chờ. |

Các dòng này là kết quả cần kiểm. Chúng không phải bản ghi rằng beta.13 đã qua nghiệm thu release.

## Việc nằm ngoài Zealakit

Bạn duyệt lời hứa sản phẩm và các file sáng tạo. Coding agent, hoặc chính bạn, làm app và chụp screenshot cùng demo. Đối chiếu CSV đã export với danh sách kỳ vọng là việc kiểm thủ công. Publish, lên lịch và host model thuộc về bạn hoặc công cụ đang chạy agent.
