# Phong bì B — Phong bì ngang thư tay, nắp đôi gặp nhau ở giữa
- Khái niệm: phong bì ngang kiểu thư tay; nắp ĐÔI — nắp trên + nắp dưới là 2 tam giác gặp nhau ở giữa thân phong bì, dấu sáp đặt đúng điểm gặp; mở thì 2 nắp trượt ra 2 phía, tấm thiệp mang QR "rút ra" từ trong phong bì.
- Lý do hình dáng: ngang như thư gửi bưu điện, khác hẳn dạng đứng của A (chỉ 1 nắp trên chữ V); nắp đôi + dấu sáp ở giữa nhìn ra phong bì ngay, không lệch một bên như nắp hông cũ.
- Cách mở: 1 chạm (button, aria-expanded), đóng bằng nút "Đóng lại" hoặc Esc; mở 0,6s, reduced-motion mở tức thì.
- Vị trí: ngay sau #xac-nhan, trước .closing — giống A để so sánh công bằng.
- Chữ ngoài phong bì: "Một món quà nhỏ / Chạm để mở" (8 từ, không nhắc mừng cưới/tiền mừng).
- Thẻ mở có dòng hướng dẫn "Quét mã, hoặc chép số rồi chuyển khoản."; nút chép rút gọn "Sao chép số" để tổng chữ mở ≤30 từ.
- Nắp đôi có viền vàng dọc mép gấp (drop-shadow, vì border bị clip-path cắt mất) + bóng đổ rõ + dấu sáp đặt đúng điểm 2 nắp gặp nhau (giữa phong bì); nhãn "Một món quà nhỏ / Chạm để mở" nằm trên nắp dưới, vẫn đọc được.
- Giữ chỗ: tên NH, tên chủ TK (giữ chỗ "Tên Giữ Chỗ"), số TK, chuỗi QR "PLACEHOLDER-QR" trong PLACEHOLDERS; mọi chỗ có data-draft; QR vẽ client bằng qrcode-generator.
