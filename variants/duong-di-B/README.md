# Đường đi B — Thẻ ghim riêng từng ý + bản đồ thu nhỏ
- Khái niệm: 4 ý riêng (Cổng, Xe máy, Ô tô, Gọi) dạng dòng chữ tĩnh, không viền/bóng kiểu nút — chỉ ô "Gọi" là link tel: thật, trông như nút bấm được (viền + nền nút rõ).
- Địa chỉ trong khối địa điểm tăng lên 16px chữ thường (ghi đè lớp base 12px Cormorant SC viết hoa hết).
- Vị trí: mở rộng khối #dia-diem hiện có, ngay dưới nút "Chỉ đường" / "Lưu vào lịch" cũ (giữ nguyên 2 nút cũ).
- Nút thêm: "Mở Google Maps" trong khung bản đồ thu nhỏ + "Gọi hỏi đường" (tel:) dưới khối.
- Nút "Gọi hỏi đường" là nút viền thật (ghi đè kiểu gạch chân của .venue .btn gốc); scrim tối sau chữ ở khối địa điểm để chữ trắng đọc được trên ảnh.
- Giữ chỗ: ghi chú cổng/xe, số điện thoại hỏi đường, toạ độ cổng, link dir — trong PLACEHOLDERS; mọi chỗ có data-draft.
- Lưu ý: số điện thoại giữ chỗ tính Trượt (S13) cho tới khi có số thật.
