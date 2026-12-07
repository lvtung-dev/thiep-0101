// Loi-chuc B: "So luu but" — the ngang cuon, moi the 1 loi, cat <=4 dong.
// Ly do vi tri: dat SAU #xac-nhan (truoc .closing) de thep doc xong moi
// gap loi chuc nhu trang luu but cuoi thiep; form gui mo bang nut "Gui loi
// chuc" keo ve khung RSVP hien co (khong them form moi).
(function () {
  'use strict';
  var PLACEHOLDERS = {
    sampleGuests: ['Anh Tuấn', 'Cô Lan', 'Gia đình Minh Anh', 'Chị Hạnh', 'Quốc Bảo'],
    sampleWishes: ['Mẫu lời chúc hiển thị sau khi duyệt'],
    apiNote: 'Lời chúc sẽ hiện sau khi cô dâu chú rể xem qua.'
  };
  var WISHES_URL = 'https://staging1.api.miniai.vn/api/wedding-wishes?slug=chau-truc';
  var TIMEOUT_MS = 10000;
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
  var closing = document.querySelector('.closing');
  var sec = el('section', 'lc-b');
  sec.setAttribute('aria-label', 'So luu but');
  sec.appendChild(el('h2', null, 'Sổ lưu bút'));
  sec.appendChild(el('p', 'lc-b-note', 'Lời chúc sẽ hiện sau khi cô dâu chú rể xem qua.'));
  var state = el('p', 'lc-b-state', 'Đang tải lời chúc…');
  sec.appendChild(state);
  var rail = el('div', 'lc-b-rail');
  rail.setAttribute('role', 'region');
  rail.setAttribute('aria-label', 'Danh sach loi chuc, cuon ngang');
  rail.setAttribute('tabindex', '0');
  sec.appendChild(rail);
  var pos = el('p', 'lc-b-pos', '');
  pos.setAttribute('aria-live', 'polite');
  sec.appendChild(pos);
  var nav = el('div', 'lc-b-nav');
  var prev = el('button', null, '‹ Trước');
  prev.type = 'button';
  prev.setAttribute('aria-label', 'Xem lời chúc trước');
  var next = el('button', null, 'Sau ›');
  next.type = 'button';
  next.setAttribute('aria-label', 'Xem lời chúc sau');
  nav.appendChild(prev);
  nav.appendChild(next);
  nav.hidden = true;
  sec.appendChild(nav);
  // S1: phân trang ≤5 lời/lượt như A, không render cả 500 lời.
  var PAGE = 5, shown = 0;
  var nextBtn = el('button', 'lc-b-next', 'Xem thêm');
  nextBtn.type = 'button';
  nextBtn.hidden = true;
  sec.appendChild(nextBtn);
  var cta = el('button', 'lc-b-cta', 'Gửi lời chúc');
  cta.type = 'button';
  sec.insertBefore(cta, state);
  closing.parentNode.insertBefore(sec, closing);

  function card(w) {
    var c = el('article', 'lc-b-card');
    if (!w.pending) { c.setAttribute('data-draft', 'true'); }
    var name = el('p', 'lc-b-name', w.name);
    if (w.pending) { name.appendChild(el('span', 'lc-b-badge', 'Chờ duyệt')); }
    c.appendChild(name);
    var t = el('p', 'lc-b-text', w.text);
    t.classList.add('clamped');
    c.appendChild(t);
    if (w.text.length > 220 || w.text.split(/\s+/).length > 40) {
      var more = el('button', 'lc-b-more', 'Xem đầy đủ');
      more.type = 'button';
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        var open = t.classList.toggle('clamped');
        more.textContent = open ? 'Xem đầy đủ' : 'Thu gọn';
        more.setAttribute('aria-expanded', String(!open));
      });
      c.appendChild(more);
    }
    return c;
  }
  var step = function () {
    var c = rail.querySelector('.lc-b-card');
    return c ? c.getBoundingClientRect().width + 14 : 300;
  };
  function updatePos() {
    var idx = Math.min(shown, Math.max(1, Math.round(rail.scrollLeft / step()) + 1));
    pos.textContent = wishes.length ? (idx + ' / ' + wishes.length) : '';
    prev.disabled = idx <= 1;
    next.disabled = idx >= shown;
  }
  var scrollQueued = false;
  rail.addEventListener('scroll', function () {
    if (scrollQueued) { return; }
    scrollQueued = true;
    requestAnimationFrame(function () { scrollQueued = false; updatePos(); });
  }, { passive: true });
  prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: 'smooth' }); });
  next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: 'smooth' }); });
  cta.addEventListener('click', function () {
    var msg = document.getElementById('message');
    document.getElementById('xac-nhan').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (msg) { setTimeout(function () { msg.focus({ preventScroll: true }); }, 500); }
  });

  var wishes = [];
  var loaded = false;
  function renderPage() {
    var slice = wishes.slice(shown, shown + PAGE);
    slice.forEach(function (w) { rail.appendChild(card(w)); });
    shown += slice.length;
    nextBtn.hidden = shown >= wishes.length;
    nav.hidden = !wishes.length;
    updatePos();
  }
  nextBtn.addEventListener('click', renderPage);
  function showLoadError(text) {
    state.textContent = text;
    pos.textContent = '';
    nav.hidden = true;
    nextBtn.hidden = true;
    var retry = el('button', 'lc-b-retry', 'Thử lại');
    retry.type = 'button';
    retry.addEventListener('click', function () { retry.remove(); load(); });
    state.appendChild(retry);
  }
  function load() {
    state.textContent = 'Đang tải lời chúc…';
    state.hidden = false;
    rail.textContent = '';
    shown = 0;
    nav.hidden = true;
    nextBtn.hidden = true;
    var timer = setTimeout(function () {
      if (loaded) { return; }
      showLoadError('Mạng chậm quá, chưa tải được lời chúc. Thử lại sau ít phút.');
    }, TIMEOUT_MS);
    window.fetch(WISHES_URL).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.json();
    }).then(function (data) {
      loaded = true;
      clearTimeout(timer);
      wishes = Array.isArray(data) ? data : [];
      if (!wishes.length) {
        state.textContent = 'Chưa có lời chúc nào — hãy là người đầu tiên gửi lời chúc.';
        pos.textContent = '';
        nav.hidden = true;
        nextBtn.hidden = true;
        return;
      }
      state.hidden = true;
      renderPage();
    }).catch(function () {
      if (loaded) { return; }
      clearTimeout(timer);
      showLoadError('Không tải được lời chúc. Kiểm tra mạng rồi thử lại.');
    });
  }
  load();

  var msg = document.getElementById('message');
  if (msg) {
    msg.rows = 4;
    msg.setAttribute('enterkeyhint', 'send');
    msg.style.minHeight = '96px';
    var counter = el('p', 'lc-b-counter', '0/500');
    counter.setAttribute('aria-live', 'polite');
    msg.insertAdjacentElement('afterend', counter);
    var trim = el('p', 'lc-b-trim');
    trim.hidden = true;
    counter.insertAdjacentElement('afterend', trim);
    var fixHeight = function () {
      msg.style.height = 'auto';
      msg.style.height = Math.max(96, msg.scrollHeight) + 'px';
    };
    // S3: đếm theo UTF-16 (msg.value.length) để khớp maxlength=500 của
    // thu.html; trong lúc gõ telex/IME chỉ cập nhật số, không can thiệp
    // chữ đang gõ.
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
        msg.setRangeText(cut, msg.selectionStart, msg.selectionEnd, 'end');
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

  var thanks = document.getElementById('thanks');
  var nameInput = document.getElementById('guest-name');
  if (thanks) { thanks.setAttribute('role', 'status'); }
  if (thanks) {
    new MutationObserver(function () {
      if (thanks.hidden || !msg || !msg.value.trim()) { return; }
      wishes.unshift({ name: nameInput.value.trim() || 'Bạn', text: msg.value.trim(), pending: true });
      shown = 0;
      rail.textContent = '';
      renderPage();
      rail.scrollTo({ left: 0 });
    }).observe(thanks, { attributes: true, attributeFilter: ['hidden'] });
  }
  window.__lcB = { placeholders: PLACEHOLDERS };
})();
