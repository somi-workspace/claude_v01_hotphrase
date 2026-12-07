/* Starter snippets shown on first install. */
(function (root) {
  'use strict';
  const KO = [
    ['/인사', '첫 인사', '안녕하세요, 고객님! 문의 주셔서 감사합니다. {cursor}'],
    ['/배송', '배송 안내', '주문하신 상품은 {date+2:M월 D일 (ddd)}에 발송될 예정입니다. 발송 후 송장번호를 문자로 안내드리겠습니다.'],
    ['/교환', '교환·반품 안내', '교환/반품은 상품 수령 후 7일 이내 신청 가능합니다. 마이페이지 > 주문내역에서 신청해 주세요.\n단순 변심의 경우 왕복 배송비가 발생할 수 있습니다.'],
    ['/감사', '마무리 인사', '추가로 궁금하신 점이 있으시면 언제든 편하게 문의해 주세요. 좋은 하루 보내세요! 😊'],
    ['/주문확인', '빈칸 채우기 예시 (Pro)', '{input:고객명}님, 주문번호 {input:주문번호} 확인했습니다. {cursor}'],
    [';날짜', '오늘 날짜', '{date:YYYY년 M월 D일 (ddd)}'],
  ];
  const EN = [
    [';hi', 'Greeting', 'Hi there, thanks for reaching out! {cursor}'],
    [';ship', 'Shipping ETA', 'Your order will ship on {date+2:ddd, MM/DD}. We will email you the tracking number once it is on its way.'],
    [';refund', 'Refund policy', 'You can request a return within 30 days of delivery from your account > Orders.\nRefunds are processed within 5 business days after we receive the item.'],
    [';thx', 'Sign-off', 'Let me know if there is anything else I can help with. Have a great day!'],
    [';order', 'Fill-in example (Pro)', 'Hi {input:Name}, I found your order #{input:Order number}. {cursor}'],
    [';date', "Today's date", '{date:YYYY-MM-DD}'],
  ];
  function build(lang) {
    const t = Date.now();
    return (lang === 'ko' ? KO : EN).map(([shortcut, title, body], i) => ({
      id: 's_default_' + i,
      shortcut,
      title,
      body,
      createdAt: t + i,
      updatedAt: t + i,
    }));
  }
  const api = { build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HotphraseDefaults = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
