# Phong bì A — Phong bì đứng, nắp tam giác mở xuống
- Khái niệm: phong bì đứng kiểu bìa thiệp; nắp tam giác xoay mở xuống (rotateX), QR hiện trong thân phong bì.
- Lý do hình dáng: đứng như thiệp mời, nắp tam giác là dạng phong bì cổ điển, người lớn tuổi nhận ra ngay.
- Cách mở: 1 chạm (button, aria-expanded), đóng bằng nút "Đóng lại" hoặc Esc; mở 0,6s, reduced-motion mở tức thì.
- Vị trí: ngay sau #xac-nhan, trước .closing — khách đọc xong RSVP mới gặp, không ở hero/bìa.
- Chữ ngoài phong bì: "Một lời nhắn nhỏ / Chạm để mở" (7 từ, không nhắc mừng cưới).
- Giữ chỗ: tên NH, tên chủ TK (giữ chỗ "Tên Giữ Chỗ"), số TK, chuỗi QR "PLACEHOLDER-QR" trong PLACEHOLDERS; mọi chỗ có data-draft; QR vẽ client bằng qrcode-generator.
