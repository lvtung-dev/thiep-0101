# Lời chúc A — Danh sách dọc, 5 lời/lượt
- Khái niệm: danh sách dọc, tên đậm + nội dung, mỗi lời cắt ≤4 dòng + "Xem đầy đủ".
- Nút "Gửi lời chúc" chỉ 1 chỗ, ngay dưới tiêu đề, dính (position: sticky) — cuộn hết danh sách vẫn bấm được ngay, khỏi cuộn ngược lên đầu, không thêm chiều cao khối.
- Vị trí: ngay TRƯỚC #xac-nhan — đọc lời người khác rồi thấy form gửi ngay bên dưới.
- Form: dùng form RSVP hiện có, nâng cấp #message (bộ đếm x/500, dán cắt bớt, cao ≥96px).
- Trạng thái: rỗng / đang tải / lỗi mạng / 500 / treo ≥10s (mock qua ?wishes=empty|5|50|500|error|error500|hang).
- Giữ chỗ: tên + lời chúc mẫu trong PLACEHOLDERS (variant.js đầu file); hiển thị công khai đang TẮT chờ xác minh máy chủ.
- Dữ liệu: mock fetch nội bộ cho URL lời chúc; không gọi API thật, không POST staging.
