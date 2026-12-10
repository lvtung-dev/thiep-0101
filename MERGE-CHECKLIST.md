# Merge checklist — nhánh thiep-loi-chuc-chot → main
1. Điền `WEDDING_INFO` trong `thu.html` (dòng 2228–2238, thay `null` bằng chuỗi trong ngoặc đơn):
2. `bank`: tên ngân hàng, vd `'Vietcombank'` — để `null` thì ẩn dòng tên ngân hàng.
3. `holder`: tên chủ TK viết hoa như trên thẻ, vd `'DUONG NGOC CHAU'` — `null` thì ẩn dòng tên chủ TK.
4. `account`: số TK chỉ chữ số, vd `'0123456789'` — `null` thì hiện "Sẽ cập nhật", ẩn nút Chép số.
5. `qr`: đường dẫn ảnh QR, vd `'img/qr.png'` (QR phải là file ảnh, không dán chuỗi VietQR) — `null` thì ẩn cả mục phong bì.
6. `gate`: cổng vào, vd `'Cổng chính — Võ Thị Liễu'` — `null` thì ẩn bước 01 đường đi.
7. `car`: chỗ gửi ô tô, vd `'Bãi xe trong khuôn viên resort'` — `null` thì ẩn bước 02.
8. `bike`: chỗ gửi xe máy, vd `'Nhà xe bên phải cổng chính'` — `null` thì ẩn bước 03.
9. `phone`: SĐT 10 chữ số liền, vd `'0901234567'` — `null` thì ẩn bước 04 "Gọi".
10. `coords`: tọa độ cổng dạng `'vĩ độ,kinh độ'`, vd `'10.874512,106.724123'` — `null` thì ẩn nút Chỉ đường, giữ chữ địa chỉ.
11. Thêm file ảnh QR vào `img/` nếu đã điền `qr` (quét bằng app ngân hàng phải ra đúng tên + số TK ở trên).
12. Chạy tại gốc repo, cả hai đều phải PASS: `node scripts/check-placeholders.mjs` và `node scripts/gate.mjs all`.
13. Commit + push nhánh `thiep-loi-chuc-chot` (không force push).
14. Merge nhánh vào `main` trên GitHub (Pull request rồi bấm Merge, hoặc `git merge` local rồi push main).
15. Không đổi cài đặt GitHub Pages. Sau merge, link gốc tự mở `thu.html` (xem `index.html` mới); thiệp cũ vẫn còn tại `ban-cu.html`, không bị xóa.
16. Kiểm link thật sau merge: mở `https://lvtung-dev.github.io/thiep-0101/?to=TênKhách` → phải sang `thu.html?to=TênKhách` và hiện đúng tên khách.
17. Kiểm tiếp: mở phong bì, quét QR bằng app ngân hàng, bấm Chỉ đường, gọi SĐT; không còn "Sẽ cập nhật" khi dữ liệu đã có.
18. Kiểm xem trước link gốc trên Zalo/Messenger: tiêu đề, mô tả và ảnh bìa phải giống thiệp mới.
19. Xong: báo Tùng kiểm trên iPhone thật trước khi gửi link cho khách.
