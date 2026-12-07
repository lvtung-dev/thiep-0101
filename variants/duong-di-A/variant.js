// Duong-di A: khoi chu ngan 4 y, dau dong tu khoa in ro (Cong · Xe · Goi),
// + 2 nut ban do (nut "Chi duong" cu giu nguyen, them nut mo Google Maps
// theo toa do cong + nut goi). Ly do: khach doc 4 dong la du de toi noi,
// khong can mo them the hay ban do lon.
(function () {
  'use strict';
  var PLACEHOLDERS = {
    gateNote: 'Cổng chính, mặt đường Võ Thị Liễu',
    motoNote: 'Xe máy gửi trong sân, miễn phí',
    carNote: 'Ô tô gửi bãi ngoài, miễn phí',
    phone: '0900000000',
    gateCoords: '10.000000,106.000000',
    mapsDirUrl: 'https://www.google.com/maps/dir/?api=1&destination=10.000000,106.000000'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }
  function line(key, text) {
    var p = el('p');
    p.appendChild(el('b', null, key + ': '));
    p.appendChild(document.createTextNode(text));
    p.setAttribute('data-draft', 'true');
    return p;
  }

  var venue = document.getElementById('dia-diem');
  var inner = venue.querySelector('.venue-inner');
  var actions = venue.querySelector('.venue-actions');

  // 5a: chỉ giữ MỘT nút chỉ đường — nút "Chỉ đường" cũ của thu.html (link
  // search theo tên địa điểm) trùng với nút "Mở Google Maps" mới (link dir
  // theo tọa độ cổng) nên ẩn nút cũ; "Lưu vào lịch" giữ nguyên vì là
  // hành động khác. Chỉ ẩn qua DOM lúc chạy, không sửa thu.html.
  var oldDir = actions ? actions.querySelector('a.btn.solid') : null;
  if (oldDir && oldDir.textContent.indexOf('Chỉ đường') !== -1) {
    oldDir.style.display = 'none';
    oldDir.setAttribute('data-hidden-by-variant', 'true');
  }

  var block = el('div', 'dd-a');
  block.setAttribute('role', 'region');
  block.setAttribute('aria-label', 'Duong di');
  block.appendChild(line('Cổng', 'vào cổng chính mặt đường.'));
  block.appendChild(line('Xe máy', 'gửi trong sân, miễn phí.'));
  block.appendChild(line('Ô tô', 'gửi bãi ngoài, miễn phí.'));
  var callLine = el('p');
  callLine.appendChild(el('b', null, 'Gọi: '));
  var tel = el('a', null, PLACEHOLDERS.phone);
  tel.href = 'tel:' + PLACEHOLDERS.phone;
  tel.setAttribute('data-draft', 'true');
  tel.style.color = 'inherit';
  callLine.appendChild(tel);
  callLine.appendChild(document.createTextNode(' khi cần hỏi đường.'));
  callLine.setAttribute('data-draft', 'true');
  block.appendChild(callLine);
  actions.insertAdjacentElement('afterend', block);

  var extra = el('div', 'dd-a-actions');
  var dir = el('a', 'btn solid', 'Mở Google Maps');
  dir.href = PLACEHOLDERS.mapsDirUrl;
  dir.target = '_blank';
  dir.rel = 'noopener';
  dir.setAttribute('data-draft', 'true');
  extra.appendChild(dir);
  var callBtn = el('a', 'btn', 'Gọi hỏi đường');
  callBtn.href = 'tel:' + PLACEHOLDERS.phone;
  callBtn.setAttribute('data-draft', 'true');
  extra.appendChild(callBtn);
  block.insertAdjacentElement('afterend', extra);
  var msg = document.getElementById('message');
  if (msg) {
    msg.rows = 4;
    msg.setAttribute('enterkeyhint', 'send');
    msg.style.minHeight = '96px';
    var fixH = function () { msg.style.height = 'auto'; msg.style.height = Math.max(96, msg.scrollHeight) + 'px'; };
    msg.addEventListener('input', fixH);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fixH, { once: true });
    } else { fixH(); }
  }
  window.__ddA = { placeholders: PLACEHOLDERS };
})();
