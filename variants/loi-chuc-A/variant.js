// Loi-chuc A: danh sach doc, ten dam + noi dung, 5 loi/luot + "Xem them".
// Ly do vi tri: dat ngay TRUOC #xac-nhan de khach doc loi nguoi khac roi
// thay form gui ngay ben duoi (form RSVP hien co, khong them form moi).
(function () {
  'use strict';
  var PLACEHOLDERS = {
    sampleGuests: ['Anh Tuấn', 'Cô Lan', 'Gia đình Minh Anh', 'Chị Hạnh', 'Quốc Bảo'],
    sampleWishes: ['Mẫu lời chúc hiển thị sau khi duyệt'],
    apiNote: 'Lời chúc sẽ hiện sau khi cô dâu chú rể xem qua.'
  };
  var WISHES_URL = 'https://staging1.api.miniai.vn/api/wedding-wishes?slug=chau-truc';
  var PAGE = 5, TIMEOUT_MS = 10000;
  var params = new URLSearchParams(location.search);
  var mode = params.get('wishes') || '5';

  var LONG = 'Chúc hai bạn trăm năm hạnh phúc, luôn bên nhau qua mỗi mùa nắng mưa, cùng nhau đi qua những ngày bình yên lẫn những ngày gian khó, mãi mãi là chỗ dựa vững chắc của nhau, con cháu đầy nhà, cười cười cả ngày, thương nhau đến già.';
  var NOSPACE = '';
  for (var i = 0; i < 500; i++) { NOSPACE += 'a'; }
  // 5 lời đầu là lời chúc tiếng Việt thật; chuỗi không dấu cách chỉ xuất
  // hiện ở tập ?wishes=500 (stress-test tràn ngang G6), không hiện mặc định.
  function baseWishes() {
    return [
      { name: 'Anh Tuấn', text: 'Chúc mừng hai bạn! Trăm năm hạnh phúc nhé 💐' },
      { name: 'Cô Lan', text: 'Cô chúc hai cháu luôn thương nhau, sớm có tin vui.' },
      { name: 'Gia đình Minh Anh', text: 'Chúc mừng gia đình mới! Mong hai bạn mãi bên nhau như ngày đầu. 🎉🥂' },
      { name: 'Em Thảo', text: 'Chúc anh chị một đám cưới thật trọn vẹn và ấm áp.' },
      { name: 'Chú Ba', text: 'Chúc mừng hai cháu, trăm năm hạnh phúc!' },
      { name: 'Bạn Linh', text: 'Từ hôm nay hai bạn là một nhà rồi. Chúc mừng! 💍✨' },
      { name: 'Chị Hạnh', text: LONG }
    ];
  }
  function makeWishes(n) {
    var out = baseWishes().slice();
    // Chi tap ?wishes=500 moi chen chuoi khong dau cach, o vi tri 5 de no
    // render ngay trang 1 (test tran ngang G6 khong bam "Xem them").
    if (n === 500) { out.splice(4, 0, { name: 'Quốc Bảo', text: NOSPACE }); }
    var texts = ['Chúc mừng hai bạn trăm năm hạnh phúc!', 'Chúc hai bạn mãi mãi bên nhau.', 'Chúc mừng ngày vui, trăm năm hạnh phúc nhé!'];
    for (var k = out.length; k < n; k++) {
      out.push({ name: 'Khách mời ' + (k + 1), text: texts[k % texts.length] });
    }
    return out.slice(0, n);
  }

  var origFetch = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    if (typeof url === 'string' && url.indexOf('wedding-wishes') !== -1) {
      if (mode === 'error') { return Promise.reject(new Error('mock network error')); }
      if (mode === 'error500') { return Promise.resolve(new Response('{}', { status: 500 })); }
      if (mode === 'hang') { return new Promise(function () {}); }
      if (mode === 'empty') { return Promise.resolve(new Response(JSON.stringify([]), { status: 200 })); }
      var n = mode === '50' ? 50 : mode === '500' ? 500 : 5;
      return new Promise(function (res) {
        setTimeout(function () { res(new Response(JSON.stringify(makeWishes(n)), { status: 200 })); }, 250);
      });
    }
    return origFetch(url, opts);
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }

  var rsvp = document.getElementById('xac-nhan');
  var sec = el('section', 'lc-a');
  sec.setAttribute('aria-label', 'Loi chuc');
  var h = el('h2', null, 'Lời chúc');
  sec.appendChild(h);
  var note = el('p', 'lc-a-note', 'Lời chúc sẽ hiện sau khi cô dâu chú rể xem qua.');
  sec.appendChild(note);
  function goToForm() {
    var msg0 = document.getElementById('message');
    var rsvp0 = document.getElementById('xac-nhan');
    if (rsvp0) { rsvp0.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (msg0) { setTimeout(function () { msg0.focus({ preventScroll: true }); }, 500); }
  }
  var cta = el('button', 'lc-a-cta', 'Gửi lời chúc');
  cta.type = 'button';
  cta.addEventListener('click', goToForm);
  sec.appendChild(cta);
  var state = el('p', 'lc-a-state', 'Đang tải lời chúc…');
  sec.appendChild(state);
  var list = el('ul', 'lc-a-list');
  sec.appendChild(list);
  var nextBtn = el('button', 'lc-a-next', 'Xem thêm');
  nextBtn.type = 'button';
  nextBtn.hidden = true;
  sec.appendChild(nextBtn);
  var count = el('p', 'lc-a-count');
  sec.appendChild(count);
  rsvp.parentNode.insertBefore(sec, rsvp);

  var wishes = [], shown = 0;
  function renderItem(w) {
    var li = el('li', 'lc-a-item');
    if (!w.pending) { li.setAttribute('data-draft', 'true'); }
    var name = el('p', 'lc-a-name', w.name);
    if (w.pending) {
      var badge = el('span', 'lc-a-badge', 'Chờ duyệt');
      name.appendChild(badge);
    }
    li.appendChild(name);
    var t = el('p', 'lc-a-text', w.text);
    t.classList.add('clamped');
    li.appendChild(t);
    if (w.text.length > 220 || w.text.split(/\s+/).length > 40) {
      var more = el('button', 'lc-a-more', 'Xem đầy đủ');
      more.type = 'button';
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        var open = t.classList.toggle('clamped');
        more.textContent = open ? 'Xem đầy đủ' : 'Thu gọn';
        more.setAttribute('aria-expanded', String(!open));
      });
      li.appendChild(more);
    }
    return li;
  }
  function renderPage() {
    var slice = wishes.slice(shown, shown + PAGE);
    slice.forEach(function (w) { list.appendChild(renderItem(w)); });
    shown += slice.length;
    nextBtn.hidden = shown >= wishes.length;
    count.textContent = wishes.length ? (shown + ' lời chúc') : '';
  }
  nextBtn.addEventListener('click', renderPage);

  var loaded = false;
  function load() {
    state.textContent = 'Đang tải lời chúc…';
    state.hidden = false;
    list.textContent = '';
    var timer = setTimeout(function () {
      if (loaded) { return; }
      state.textContent = 'Mạng chậm quá, chưa tải được lời chúc. Thử lại sau ít phút.';
      var retry = el('button', 'lc-a-retry', 'Thử lại');
      retry.type = 'button';
      retry.addEventListener('click', function () { retry.remove(); load(); });
      state.appendChild(retry);
    }, TIMEOUT_MS);
    window.fetch(WISHES_URL).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.json();
    }).then(function (data) {
      loaded = true;
      clearTimeout(timer);
      wishes = Array.isArray(data) ? data : [];
      shown = 0;
      if (!wishes.length) {
        state.textContent = 'Chưa có lời chúc nào — hãy là người đầu tiên gửi lời chúc.';
        count.textContent = '';
        return;
      }
      state.hidden = true;
      renderPage();
    }).catch(function () {
      if (loaded) { return; }
      clearTimeout(timer);
      state.textContent = 'Không tải được lời chúc. Kiểm tra mạng rồi thử lại.';
      var retry = el('button', 'lc-a-retry', 'Thử lại');
      retry.type = 'button';
      retry.addEventListener('click', function () { retry.remove(); load(); });
      state.appendChild(retry);
    });
  }
  load();

  // Nang cap #message hien co: bo dem, dan cat bot, chieu cao toi thieu.
  var msg = document.getElementById('message');
  if (msg) {
    msg.rows = 4;
    msg.setAttribute('enterkeyhint', 'send');
    msg.style.minHeight = '96px';
    var counter = el('p', 'lc-a-counter', '0/500');
    counter.setAttribute('aria-live', 'polite');
    msg.insertAdjacentElement('afterend', counter);
    var trim = el('p', 'lc-a-trim');
    trim.hidden = true;
    counter.insertAdjacentElement('afterend', trim);
    var fixHeight = function () {
      msg.style.height = 'auto';
      msg.style.height = Math.max(96, msg.scrollHeight) + 'px';
    };
    // S3: đếm theo UTF-16 (msg.value.length) để khớp maxlength=500 của
    // thu.html; Array.from đếm code point nên lệch với emoji. Trong lúc
    // gõ telex/IME (composition) chỉ cập nhật số, không co giãn ô hay
    // can thiệp chữ đang gõ.
    var composing = false;
    // S4: paste handler đặt cờ này trước khi dispatch 'input'; input handler
    // thấy cờ thì GIỮ thông báo trim (không ẩn ngay trong cùng lượt paste),
    // chỉ ẩn khi người dùng gõ phím sau đó.
    var trimShownByPaste = false;
    var updateCount = function () {
      var len = msg.value.length;
      counter.textContent = len + '/500';
      counter.classList.toggle('warn', len >= 450);
    };
    msg.addEventListener('compositionstart', function () { composing = true; });
    msg.addEventListener('compositionend', function () { composing = false; updateCount(); fixHeight(); });
    msg.addEventListener('input', function () {
      updateCount();
      if (trimShownByPaste) { trimShownByPaste = false; } else { trim.hidden = true; }
      if (!composing) { fixHeight(); }
    });
    function cutUtf16(s, n) {
      var c = s.slice(0, Math.max(0, n));
      if (c.length && n < s.length) {
        var last = c.charCodeAt(c.length - 1);
        if (last >= 0xD800 && last <= 0xDBFF) { c = c.slice(0, -1); }
      }
      return c;
    }
    msg.addEventListener('paste', function (e) {
      if (composing) { return; }
      var pasted = (e.clipboardData || window.clipboardData).getData('text');
      if (!pasted) { return; }
      var room = 500 - msg.value.length;
      if (pasted.length > room) {
        e.preventDefault();
        var cut = cutUtf16(pasted, room);
        var s = msg.selectionStart, en = msg.selectionEnd;
        msg.setRangeText(cut, s, en, 'end');
        trim.textContent = 'Đã cắt bớt cho vừa 500 ký tự.';
        trim.hidden = false;
        trimShownByPaste = true;
        msg.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    updateCount();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fixHeight, { once: true });
    } else { fixHeight(); }
  }

  // Sau khi RSVP gui xong: hien loi cua chinh minh o dau danh sach, kem "Cho duyet".
  var thanks = document.getElementById('thanks');
  var form = document.getElementById('rsvp-form');
  var nameInput = document.getElementById('guest-name');
  if (thanks) { thanks.setAttribute('role', 'status'); }
  if (thanks && form) {
    new MutationObserver(function () {
      if (thanks.hidden || !msg || !msg.value.trim()) { return; }
      wishes.unshift({ name: nameInput.value.trim() || 'Bạn', text: msg.value.trim(), pending: true });
      shown = 0;
      list.textContent = '';
      state.hidden = true;
      renderPage();
    }).observe(thanks, { attributes: true, attributeFilter: ['hidden'] });
  }
  window.__lcA = { placeholders: PLACEHOLDERS };
})();
