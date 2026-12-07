/* Landing-page live demo: same engine as the extension, running only in this page. */
(function () {
  'use strict';
  var E = window.HotphraseEngine;
  var ta = document.getElementById('demo');
  if (!E || !ta) return;
  var lang = document.documentElement.lang === 'ko' ? 'ko' : 'en';
  var SN = lang === 'ko' ? [
    ['/인사', '안녕하세요, 고객님! 문의 주셔서 감사합니다. {cursor}'],
    ['/배송', '주문하신 상품은 {date+2:M월 D일 (ddd)}에 발송될 예정입니다. 발송 후 송장번호를 문자로 안내드리겠습니다.'],
    ['/교환', '교환/반품은 상품 수령 후 7일 이내 신청 가능합니다. 마이페이지 > 주문내역에서 신청해 주세요.'],
    ['/감사', '추가로 궁금하신 점이 있으시면 언제든 편하게 문의해 주세요. 좋은 하루 보내세요! 😊']
  ] : [
    [';hi', 'Hi there, thanks for reaching out! {cursor}'],
    [';ship', 'Your order will ship on {date+2:ddd, MM/DD}. We will email you the tracking number once it is on its way.'],
    [';refund', 'You can request a return within 30 days of delivery from your account > Orders.'],
    [';thx', 'Let me know if there is anything else I can help with. Have a great day!']
  ];
  var snippets = SN.map(function (s, i) { return { id: 'd' + i, shortcut: s[0], body: s[1], createdAt: i }; });
  var status = document.getElementById('demoStatus');
  var count = 0, saved = 0;

  function check(e) {
    if (e && e.isComposing) return;
    var end = ta.selectionEnd;
    if (end !== ta.selectionStart) return;
    var before = ta.value.slice(0, end);
    var m = E.findMatch(before, snippets);
    if (!m) return;
    var r = E.render(m.body, { lang: lang });
    var start = end - m.shortcut.length;
    ta.setRangeText(r.text, start, end, 'end');
    ta.setSelectionRange(start + r.cursor, start + r.cursor);
    count++; saved += r.text.length - m.shortcut.length;
    status.textContent = lang === 'ko'
      ? '✨ ' + count + '번 자동 입력 · 타이핑 ' + saved + '자 절약'
      : '✨ ' + count + ' expansions · ' + saved + ' keystrokes saved';
  }
  ta.addEventListener('input', check);
  ta.addEventListener('compositionend', function () { setTimeout(check, 0); });
  document.querySelectorAll('[data-try]').forEach(function (b) {
    b.addEventListener('click', function () {
      ta.focus();
      var pos = ta.selectionEnd;
      var sep = pos > 0 && !/\s$/.test(ta.value.slice(0, pos)) ? ' ' : '';
      ta.setRangeText(sep + b.getAttribute('data-try'), pos, pos, 'end');
      check();
    });
  });
})();
