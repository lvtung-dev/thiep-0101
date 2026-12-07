# DESIGN.md — Thiệp Châu–Trúc (thu.html)

Lấy từ computed style của bản đang chạy https://lvtung-dev.github.io/thiep-0101/thu.html (07/12), không phải ý tưởng mới. Phần mới phải trông như **cùng một tờ thiệp in**, không như widget gắn vào. Ảnh mẫu thật: `mau-xacnhan.png`, `mau-lichtrinh.png`, `mau-diadiem.png`, `mau-invite.png`, `mau-closing.png`, `mau-trangphuc.png` cùng thư mục.

## Tinh thần
Old-World Romance · tactile luxury. Thẻ giấy ngà có khung lá vàng ép kim, đặt trên nền nhung đỏ rượu. Chữ serif cổ điển, nhãn small-caps giãn chữ, không có gì giống app.

## Token (biến CSS có sẵn trong `:root` của thu.html — dùng `var(--…)`, không gõ hex mới)
| Vai trò | Biến / giá trị |
|---|---|
| Nền trang (nhung) | body `#4a0d19` + ảnh nhung; KHÔNG vẽ nền mới |
| Thẻ giấy | `--card #fbf7f0`; frame nền `linear-gradient(#faf5ec,#f5eee1)` + khung lá vàng (class `.frame` có sẵn) |
| Chữ thường | `--ink #2a1f19`, `--muted #6a5b4e` |
| Đỏ rượu | `--wine #6e1423`, `--wine-2 #8f2236` |
| Vàng | `--gold-1 #7c5a23`, `--gold-2 #c9a45c`, `--gold-3 #f1dca4`, `--gold-ink #85612a`, `--foil` (gradient ép kim) |
| Chữ trên nền tối/ảnh | `--on-photo #fbf5ea` |
| Đường kẻ mảnh | `--hair rgba(150,112,58,.38)`; kẻ dòng ô gõ `#8a6a3a` 1px |
| Font | `--serif` Cormorant Garamond 500 · `--script` Pinyon Script · nhãn: "Cormorant SC" 600. **Không dùng `--sans` (Be Vietnam Pro) cho phần mới.** |
| Easing | `--enter`, `--soft` |

## Thang chữ (390px)
- h2 mục: Cormorant 40px/42px 500; từ thứ hai trong `<em class="foil">` (nghiêng, ép kim). Ví dụ "Xác nhận *tham dự*", "Lịch *trình*".
- Kicker / nhãn: Cormorant SC 13px 600, letter-spacing .12–.2em, UPPERCASE, màu `--gold-ink` trên ngà, `--gold-3` trên nền tối.
- Thân: Cormorant 19px/1.55, `--ink`. Ô gõ: Cormorant 17–22px, nền là dòng kẻ vàng 1px (không viền hộp).
- Chữ viết tay: Pinyon 40px chỉ cho câu kết/lời ngắn trang trọng.

## Thành phần có sẵn — TÁI DÙNG, không chế lại
- **Thẻ mục:** `<section class="sheet X"><div class="wrap"><div class="frame reveal">…` → khung lá vàng 3px, bo 3px, padding 64/28/28, có huy hiệu CT tròn ở mép trên (RSVP).
- **Nút chính:** `.btn.solid` trên ngà = chữ nhật đỏ rượu, bo 2px, viền trong 2 lớp (đỏ + vàng nhạt 60%), chữ Cormorant SC 13px giãn chữ, cao 56px.
- **Nút phụ trên nền tối:** `.btn.solid` trong `#dia-diem` = mảnh giấy cotton (`img/cotton.jpg`), chữ đỏ rượu SC, icon nét mảnh 1.5px.
- **Liên kết hành động:** `.btn` không nền = chữ SC + gạch chân mảnh + icon nét (vd "LƯU VÀO LỊCH").
- **Lựa chọn:** `.choice` = chữ serif, khi chọn có vòng elip mảnh đỏ rượu vẽ tay.
- **Danh sách 2 cột:** `.program li` = cột trái số/giá trị đỏ rượu serif, vạch dọc vàng mảnh, cột phải nhãn SC giãn chữ.
- **Huy hiệu:** `.mono` CT = medallion đỏ rượu viền lá vàng — dùng làm sáp niêm phong, KHÔNG vẽ sáp mới.
- **Gạch trang trí:** đường kẻ đôi mảnh dưới h2 (RSVP).

## Luật cho phần mới (cổng — trượt một điều là làm lại)
1. Không sửa phần cũ: diff `thu.html` so với main chỉ được **thêm** (0 dòng bị xoá/sửa). Không đè, không phủ hộp lên ảnh/khối có sẵn.
2. Không có font ngoài Cormorant / Cormorant SC / Pinyon. Không nút viên thuốc (border-radius > 3px cho nút/thẻ), không thẻ bo tròn kiểu app, không bóng mờ lớn, không icon tô đặc/emoji trang trí.
3. Mọi màu qua `var(--…)` ở bảng trên.
4. Một mục = một `.frame`. Một lời kêu gọi chính mỗi mục (không lặp nút).
5. Ảnh chụp kiểm chỉ hợp lệ khi `document.fonts.check('500 19px "Cormorant Garamond"')` và `document.fonts.check('600 13px "Cormorant SC"')` đều true — chữ Times/Arial trong ảnh = ảnh hỏng.
6. Đặt ảnh phần mới cạnh `mau-xacnhan.png` / `mau-lichtrinh.png`: người xem không chỉ ra được đâu là phần mới.
