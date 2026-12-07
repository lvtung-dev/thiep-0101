# Lời chúc B — "Sổ lưu bút", thẻ ngang cuộn
- Khái niệm: thẻ ngang cuộn (mỗi lần đúng 1 thẻ trọn, không lộ mép thẻ kế), cắt ≤4 dòng + "Xem đầy đủ", nút Trước/Sau.
- Điều hướng chính bằng nút Trước/Sau + chỉ báo vị trí 1/5 (nút mờ ở đầu/cuối); vuốt ngang vẫn dùng được nhưng không còn dòng gợi ý vuốt.
- Vị trí: SAU #xac-nhan, trước .closing — như trang lưu bút cuối thiệp; nút "Gửi lời chúc" nằm cố định ngay dưới tiêu đề, cuộn về form RSVP hiện có.
- Form: dùng form RSVP hiện có, nâng cấp #message như A (bộ đếm x/500, dán cắt bớt, cao ≥96px).
- Trạng thái: rỗng / đang tải / lỗi mạng / 500 / treo ≥10s (mock qua ?wishes=empty|5|50|500|error|error500|hang).
- Giữ chỗ: tên + lời chúc mẫu trong PLACEHOLDERS (variant.js đầu file); hiển thị công khai đang TẮT chờ xác minh máy chủ.
- Dữ liệu: mock fetch nội bộ cho URL lời chúc; không gọi API thật, không POST staging.
