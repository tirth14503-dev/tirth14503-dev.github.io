'use strict';
/* MarginGuard homepage, December 2026.
   1. The phone menu.
   2. The check on the sample invoice line: change the unit price and the price check, the amount and the result are
      worked out again, in whole cents. Nothing is sent anywhere. */
(function () {
  var menu = document.querySelector('.menu-button'), nav = document.getElementById('site-menu');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.focus(); }
    });
  }

  var sheet = document.getElementById('check'), price = document.getElementById('price');
  if (!sheet || !price) return;
  var ordered = Math.round(Number(sheet.dataset.ordered) * 100), quantity = Number(sheet.dataset.qty);
  var check = document.getElementById('price-check'), state = document.getElementById('price-state');
  var note = document.getElementById('price-note'), amount = document.getElementById('amount'), result = document.getElementById('result');

  function money(cents) {
    var whole = Math.floor(cents / 100), part = String(cents % 100).padStart(2, '0');
    return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + part;
  }
  function text(node, value) { node.textContent = value; }

  function run() {
    var typed = price.value.trim();
    sheet.setAttribute('data-touched', '');  // the entrance has done its job; marks now follow the figures at once
    result.setAttribute('aria-live', 'polite');
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(typed)) {
      sheet.setAttribute('data-ok', '');
      check.classList.remove('bad');
      text(state, 'Not checked. ');
      text(note, 'Type a price like 14.00');
      text(amount, '');
      text(result, 'Type a unit price, such as 14.00, to run the check.');
      return;
    }
    var billed = Math.round(Number(typed) * 100), over = billed - ordered;
    text(amount, money(billed * quantity));
    text(note, money(billed) + ' billed, ' + money(ordered) + ' ordered');
    if (over > 0) {
      sheet.removeAttribute('data-ok');
      check.classList.add('bad');
      text(state, 'Failed. ');
      result.textContent = '';
      result.append(quantity + ' × ' + money(over) + ' = ');
      var found = document.createElement('mark');
      found.textContent = '$' + money(over * quantity);
      result.append(found, ' likely overpaid, to check with Acme Industrial.');
    } else {
      sheet.setAttribute('data-ok', '');
      check.classList.remove('bad');
      text(state, 'Passed. ');
      text(result, over === 0 ? 'The price matches the order. Nothing to claim on this line.' : 'Billed below the order. Nothing to claim on this line.');
    }
  }
  // ?still=1 shows the finished state at once (for screenshots and checks)
  if (/[?&]still=1/.test(location.search)) sheet.setAttribute('data-touched', '');
  price.addEventListener('input', run);
  price.addEventListener('focus', function () { price.select(); });
})();
