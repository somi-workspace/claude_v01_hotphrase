(function () {
  'use strict';
  var C = window.HP_CONFIG || {};
  var ko = document.documentElement.lang === 'ko';
  document.querySelectorAll('[data-cws]').forEach(function (a) { a.href = C.chromeWebStoreUrl; a.rel = 'noopener'; a.target = '_blank'; });
  document.querySelectorAll('[data-checkout]').forEach(function (a) {
    if (C.checkoutUrl) { a.href = C.checkoutUrl; a.rel = 'noopener'; a.target = '_blank'; }
    else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.textContent = ko ? '결제 준비 중' : 'Coming soon'; a.style.opacity = '.6'; }
  });
  document.querySelectorAll('[data-email]').forEach(function (a) { a.href = 'mailto:' + C.supportEmail; a.textContent = C.supportEmail; });
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
