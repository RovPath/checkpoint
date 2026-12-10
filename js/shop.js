(function () {
  var cart = document.querySelector('[data-cart]'), n = 0;
  document.querySelectorAll('[data-buy]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.classList.contains('is-in')) return;
      n++; cart.textContent = n; cart.parentNode.setAttribute('aria-label', 'Корзина, товаров: ' + n);
      b.classList.add('is-in'); b.textContent = 'В корзине';
    });
  });
  document.querySelectorAll('[data-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) { e.preventDefault(); f.querySelector('.form__ok').hidden = false; f.querySelector('[type=submit]').disabled = true; });
  });
})();
