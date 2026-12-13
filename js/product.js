/* ============================================================
   product.js — логика страницы товара
   Lu Enchantée
   ============================================================ */
(function () {
  var product = window.CURRENT_PRODUCT;
  var LU = window.LU;

  window.setYear();
  window.initHeaderUI();

  // Галерея: переключение главного фото по миниатюрам
  var mainImg = document.getElementById('mainImage');
  if (mainImg) {
    var thumbs = document.querySelectorAll('.thumb');
    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        mainImg.src = '/' + thumb.dataset.src;
        mainImg.style.transform = 'scale(1.02)';
        setTimeout(function () { mainImg.style.transform = 'scale(1)'; }, 250);
        thumbs.forEach(function (t) { t.classList.remove('active'); });
        thumb.classList.add('active');
      });
    });
  }

  // Бейдж корзины в шапке
  function updateCartBadge() {
    var el = document.getElementById('cartCount');
    if (el) el.textContent = window.LUStore.cartCount();
  }

  // Добавление в корзину
  var addBtn = document.getElementById('addBtn');
  if (addBtn) {
    addBtn.addEventListener('click', function () {
      window.LUStore.addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        priceValue: product.priceValue,
        image: product.image
      });
      var orig = addBtn.textContent;
      addBtn.textContent = '✓ Добавлено в корзину';
      addBtn.disabled = true;
      setTimeout(function () { addBtn.textContent = orig; addBtn.disabled = false; }, 2000);
      window.trackGoal('add_to_cart_product');
      updateCartBadge();
    });
  }

  // Покупка в 1 клик через WhatsApp
  var buyBtn = document.getElementById('buyBtn');
  if (buyBtn) {
    buyBtn.addEventListener('click', function () {
      var text = 'Здравствуйте! Интересует: ' + product.name + ' — ' + product.price + '.\nСсылка: ' + location.href;
      window.open('https://wa.me/' + LU.PHONE + '?text=' + encodeURIComponent(text), '_blank');
      window.trackGoal('buy_1click_product');
    });
  }

  updateCartBadge();
})();
