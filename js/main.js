/* ============================================================
   main.js — логика главной страницы Lu Enchantée
   ============================================================ */
const myPhoneNumber = window.LU.PHONE;
let currentFilter = 'all';
let currentProduct = null;

let cart = window.LUStore.getCart();
let favorites = window.LUStore.getFavorites();
let recentlyViewed = window.LUStore.getRecent();

let searchQuery = '';
let minPrice = 0;
let maxPrice = Infinity;
let visibleCount = 12;
let filteredList = [];

function showToast(message) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 100);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

function bumpCart() {
  const cartBtn = document.getElementById('cartBtn');
  cartBtn.classList.add('cart-bump');
  setTimeout(() => cartBtn.classList.remove('cart-bump'), 400);
}

function updateCartUI() {
  window.LUStore.saveCart(cart);

  document.getElementById('cartCount').textContent = cart.length;
  const list = document.getElementById('cartList');
  const totalEl = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const upsellBlock = document.getElementById('cartUpsell');

  if (cart.length === 0) {
    list.innerHTML = '<div class="cart-empty">В корзине пусто.</div>';
    totalEl.style.display = 'none'; checkoutBtn.style.display = 'none'; upsellBlock.style.display = 'none'; return;
  }
  list.innerHTML = cart.map((item, index) => `
    <li class="cart-item">
      <div class="cart-item-info"><span class="cart-item-name">${item.name}</span><span class="cart-item-price">${item.price}</span></div>
      <button class="cart-item-remove" onclick="removeFromCart(${index})" title="Удалить">✕</button>
    </li>
  `).join('');

  const total = cart.reduce((sum, item) => sum + (item.priceValue || parseInt(String(item.price).replace(/\s|₽/g, ''))), 0);
  totalEl.style.display = 'flex';
  document.getElementById('totalPrice').textContent = total.toLocaleString('ru-RU') + ' ₽';
  checkoutBtn.style.display = 'block';

  const cartIds = cart.map(c => c.id);
  const upsellProduct = products.filter(p => !cartIds.includes(p.id)).sort((a, b) => a.priceValue - b.priceValue)[0];

  if (upsellProduct) {
    upsellBlock.style.display = 'block';
    document.getElementById('upsellName').textContent = `${upsellProduct.name} (${upsellProduct.price})`;
    document.getElementById('upsellItem').onclick = () => {
      cart.push(upsellProduct);
      updateCartUI();
      showToast('Товар добавлен в корзину!');
      bumpCart();
    };
  } else {
    upsellBlock.style.display = 'none';
  }
}

function addToCart() {
  if (!currentProduct) return;
  cart.push(currentProduct);
  updateCartUI();
  showToast('Товар добавлен в корзину!');
  bumpCart();
  window.trackGoal('add_to_cart');
}

function removeFromCart(index) { cart.splice(index, 1); updateCartUI(); }

document.getElementById('addToCartBtn').addEventListener('click', addToCart);
document.getElementById('cartBtn').addEventListener('click', () => { updateCartUI(); document.getElementById('cartModal').classList.add('active'); });

document.getElementById('checkoutBtn').addEventListener('click', () => {
  let text = "Здравствуйте! Хочу оформить заказ:\n";
  cart.forEach((item, i) => { text += `${i + 1}. ${item.name} — ${item.price}\n`; });
  const total = cart.reduce((sum, item) => sum + (item.priceValue || parseInt(String(item.price).replace(/\s|₽/g, ''))), 0);
  text += `\nИтого: ${total.toLocaleString('ru-RU')} ₽\n\nПромокод: LU10`;
  window.trackGoal('checkout_whatsapp');
  window.open(`https://wa.me/${myPhoneNumber}?text=${encodeURIComponent(text)}`, '_blank');
});

function updateWishlistUI() {
  document.getElementById('wishlistCount').textContent = favorites.length;
  document.querySelectorAll('.wishlist-btn').forEach(btn => btn.classList.toggle('active', favorites.includes(btn.dataset.id)));
}

function toggleWishlist(e, id) {
  e.stopPropagation();
  if (favorites.includes(id)) {
    favorites = favorites.filter(f => f !== id);
    showToast('Удалено из избранного');
  } else {
    favorites.push(id);
    showToast('Добавлено в избранное!');
    window.trackGoal('add_wishlist');
  }
  window.LUStore.saveFavorites(favorites);
  updateWishlistUI();
  if (currentFilter === 'favorites') filterAndRenderProducts();
}

function scrollToCatalog(filterName) {
  currentFilter = filterName;
  document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b.dataset.filter === filterName));
  filterAndRenderProducts();
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function updateRecentlyViewed(id) {
  if (!recentlyViewed.includes(id)) {
    recentlyViewed.unshift(id);
    if (recentlyViewed.length > 4) recentlyViewed.pop();
    window.LUStore.saveRecent(recentlyViewed);
  }
  renderRecentlyViewed();
}

function renderRecentlyViewed() {
  const section = document.getElementById('recently-viewed');
  const grid = document.getElementById('recentlyGrid');
  if (recentlyViewed.length === 0) { section.style.display = 'none'; return; }
  section.style.display = 'block';
  grid.innerHTML = recentlyViewed.map(id => {
    const p = products.find(item => item.id === id);
    if (!p) return '';
    return `
      <div class="recently-item" onclick="goToProductPage('${p.id}')">
        <img src="${p.images[0]}" class="recently-img" alt="Подарок девушке, маме на Новый год - ${escapeHtml(p.name)}" title="${escapeHtml(p.description)}" loading="lazy" decoding="async">
        <div class="recently-name">${p.name}</div>
        <div class="recently-price">${p.price}</div>
      </div>`;
  }).join('');
}

document.getElementById('searchInput').addEventListener('input', (e) => { searchQuery = e.target.value.toLowerCase(); filterAndRenderProducts(); });
document.getElementById('minPrice').addEventListener('input', (e) => { minPrice = e.target.value ? parseInt(e.target.value) : 0; filterAndRenderProducts(); });
document.getElementById('maxPrice').addEventListener('input', (e) => { maxPrice = e.target.value ? parseInt(e.target.value) : Infinity; filterAndRenderProducts(); });

document.querySelector('.filters').addEventListener('click', e => {
  if (!e.target.classList.contains('filter')) return;
  document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
  e.target.classList.add('active');
  currentFilter = e.target.dataset.filter;
  filterAndRenderProducts();
});

document.getElementById('loadMoreBtn').addEventListener('click', () => { visibleCount += 12; renderProductsToGrid(filteredList.slice(0, visibleCount)); checkLoadMoreBtn(); });
function checkLoadMoreBtn() { document.getElementById('loadMoreContainer').style.display = (visibleCount >= filteredList.length) ? 'none' : 'block'; }

function filterAndRenderProducts() {
  let list = products;
  if (currentFilter !== 'all' && currentFilter !== 'favorites') list = list.filter(p => p.category === currentFilter);
  if (currentFilter === 'favorites') list = list.filter(p => favorites.includes(p.id));
  if (searchQuery) list = list.filter(p => p.name.toLowerCase().includes(searchQuery) || p.material.toLowerCase().includes(searchQuery));
  list = list.filter(p => { const price = p.priceValue; return price >= minPrice && price <= maxPrice; });

  filteredList = list;
  visibleCount = 12;
  renderProductsToGrid(filteredList.slice(0, visibleCount));
  checkLoadMoreBtn();
}

// Переход: если есть slug — на страницу товара, иначе — модалка
function goToProductPage(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (p.slug) {
    window.location.href = `/product/${p.slug}/`;
  } else {
    openModal(p.id);
  }
}

function renderProductsToGrid(list) {
  const grid = document.getElementById('grid');
  if (list.length === 0) { grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 40px; color: var(--muted);">Ничего не найдено.</div>'; return; }

  grid.innerHTML = list.map((p, index) => {
    const hasMultiple = p.images.length > 1;
    const navArrows = hasMultiple ? `<button class="card-nav prev" onclick="event.stopPropagation(); prevImg(${index})">‹</button><button class="card-nav next" onclick="event.stopPropagation(); nextImg(${index})">›</button>` : '';
    const isFav = favorites.includes(p.id);
    return `
    <article class="product reveal active" onclick="goToProductPage('${p.id}')">
      <div class="product-media" id="media-${index}">
        ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
        <button class="wishlist-btn ${isFav ? 'active' : ''}" data-id="${p.id}" onclick="toggleWishlist(event, '${p.id}')"><svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg></button>

        <img src="${p.images[0]}" id="img-${index}" alt="Подарок на Новый год, девушке, маме - ${escapeHtml(p.name)}" title="${escapeHtml(p.description)}" loading="lazy" decoding="async">

        ${navArrows}
        <div class="product-action">Заказать</div>
      </div>
      <div class="product-info">
        <div class="product-cat">${getCatName(p.category)}</div>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-material">${p.material}</p>
        <p class="product-desc-short">${escapeHtml(p.description)}</p>
        <div class="product-price">${p.price}</div>
      </div>
    </article>`;
  }).join('');
  window.cardImageIndices = Array(list.length).fill(0);
  window.currentDisplayList = list;
}

function prevImg(index) {
  const p = window.currentDisplayList[index]; let i = window.cardImageIndices[index];
  i = (i - 1 + p.images.length) % p.images.length; window.cardImageIndices[index] = i;
  document.getElementById(`img-${index}`).src = p.images[i];
}
function nextImg(index) {
  const p = window.currentDisplayList[index]; let i = window.cardImageIndices[index];
  i = (i + 1) % p.images.length; window.cardImageIndices[index] = i;
  document.getElementById(`img-${index}`).src = p.images[i];
}

function updateSEOTags(product = null) {
  const canonicalLink = document.getElementById('canonicalLink');
  const schemaScript = document.getElementById('productSchema');
  const baseUrl = window.location.origin;
  const ogType = document.querySelector('meta[property="og:type"]');

  if (product) {
    const productUrl = `${baseUrl}/?product=${product.id}`;

    document.getElementById('ogTitle').content = `${product.name} — купить в Москве | Lu Enchantée`;
    document.getElementById('ogDesc').content = product.description.replace(/\s+/g, ' ').slice(0, 160);
    document.getElementById('ogImage').content = `${baseUrl}/${product.images[0]}`;
    document.getElementById('ogUrl').content = productUrl;
    if (ogType) ogType.setAttribute('content', 'product');

    // Единый источник данных о товаре — хелпер из products.js
    schemaScript.textContent = JSON.stringify(generateProductJSONLD(product, baseUrl));
  } else {
    canonicalLink.href = `${baseUrl}/`;
    document.getElementById('ogTitle').content = 'Купить дизайнерскую бижутерию в Москве — подарки девушке, маме | Lu Enchantée';
    document.getElementById('ogDesc').content = 'Эксклюзивные украшения из натуральных камней. Шоурум в ТРЦ Щелковский. Идеальный подарок на праздник.';
    document.getElementById('ogImage').content = `${baseUrl}/images/z1.webp`;
    document.getElementById('ogUrl').content = `${baseUrl}/`;
    if (ogType) ogType.setAttribute('content', 'website');
    schemaScript.textContent = "";
  }
}

let modalImageIndex = 0; let modalImagesArray = [];
function updateModalImage() {
  const mainImg = document.getElementById('modalMainImg');
  mainImg.src = modalImagesArray[modalImageIndex];

  if (currentProduct) {
    mainImg.alt = `Подарок - ${currentProduct.name} (фото ${modalImageIndex + 1})`;
    mainImg.title = currentProduct.description;
  }

  document.querySelectorAll('.modal-thumbnails img').forEach((t, i) => t.classList.toggle('active', i === modalImageIndex));
}
document.getElementById('modalPrevBtn').addEventListener('click', () => { modalImageIndex = (modalImageIndex - 1 + modalImagesArray.length) % modalImagesArray.length; updateModalImage(); });
document.getElementById('modalNextBtn').addEventListener('click', () => { modalImageIndex = (modalImageIndex + 1) % modalImagesArray.length; updateModalImage(); });

function openModal(id, updateUrl = true) {
  const p = products.find(item => item.id === id);
  if (!p) return;
  currentProduct = p;
  updateRecentlyViewed(id);

  modalImagesArray = p.images; modalImageIndex = 0;
  updateModalImage();

  const thumbs = document.getElementById('modalThumbs');
  if (p.images.length > 1) {
    thumbs.style.display = 'flex';
    thumbs.innerHTML = p.images.map((img, idx) => `<img src="${img}" onclick="changeMainImage(${idx})" class="${idx === 0 ? 'active' : ''}" alt="${escapeHtml(p.name)} - превью ${idx + 1}" loading="lazy" decoding="async">`).join('');
    document.getElementById('modalPrevBtn').style.display = 'flex';
    document.getElementById('modalNextBtn').style.display = 'flex';
  } else {
    thumbs.style.display = 'none';
    document.getElementById('modalPrevBtn').style.display = 'none';
    document.getElementById('modalNextBtn').style.display = 'none';
  }

  document.getElementById('modalCat').textContent = getCatName(p.category);
  document.getElementById('modalName').textContent = p.name;
  document.getElementById('modalMaterial').textContent = p.material;
  document.getElementById('modalPrice').textContent = p.price;
  document.getElementById('modalDesc').textContent = p.description;

  const text = `Здравствуйте! Хочу заказать: ${p.name} (${p.price}). Промокод LU10.`;
  document.getElementById('orderBtn').href = `https://wa.me/${myPhoneNumber}?text=${encodeURIComponent(text)}`;

  const relatedGrid = document.getElementById('relatedGrid');
  const related = products.filter(item => item.category === p.category && item.id !== p.id).slice(0, 2);
  if (related.length > 0) {
    document.getElementById('relatedProductsBlock').style.display = 'block';
    relatedGrid.innerHTML = related.map(r => `
      <div class="related-item" onclick="switchProductInModal('${r.id}')">
        <img src="${r.images[0]}" class="related-img" alt="${escapeHtml(r.name)}" title="${escapeHtml(r.description)}" loading="lazy" decoding="async">
        <div><div class="related-name">${r.name}</div><div class="related-price">${r.price}</div></div>
      </div>
    `).join('');
  } else {
    document.getElementById('relatedProductsBlock').style.display = 'none';
  }

  document.getElementById('productModal').classList.add('active');
  updateSEOTags(p);
  if (updateUrl) { history.pushState(null, null, `?product=${p.id}`); }
  window.trackGoal('open_product');
}

function switchProductInModal(id) {
  document.getElementById('productModal').classList.remove('active');
  setTimeout(() => openModal(id), 300);
}

function closeModal() {
  document.getElementById('productModal').classList.remove('active');
  history.pushState(null, null, window.location.pathname);
  updateSEOTags(null);
}

function changeMainImage(index) { modalImageIndex = index; updateModalImage(); }

const seedReviews = [
  { name: 'Анна', rating: 5, date: '12.10.2025', text: 'Заказывала колье в подарок маме — упаковка шикарная.' },
  { name: 'Мария', rating: 5, date: '28.09.2025', text: 'Наконец-то бижутерия, которая не темнеет!' }
];
function renderReviews() {
  document.getElementById('reviewsGrid').innerHTML = seedReviews.map(r => `
    <div class="review-card">
      <div class="review-stars">★★★★★</div>
      <p class="review-text">«${r.text}»</p>
      <div class="review-meta"><div class="review-avatar">${r.name[0]}</div><div><div class="review-name">${r.name}</div><div class="review-date">${r.date}</div></div></div>
    </div>
  `).join('');
}

function openBlog(id) {
  const articles = {
    care: { title: "Уход за украшениями", text: "<p>Надевайте украшения в последнюю очередь, снимайте в первую. Берегите от влаги и парфюма.</p>" },
    pearl: { title: "Уход за жемчугом", text: "<p>Жемчуг — живой материал. Берегите от парфюма. Храните в мягком мешочке.</p>" },
    stones: { title: "Чистка камней", text: "<p>Чистят теплой мыльной водой и мягкой щеткой. Ультразвук подходит не для всех.</p>" }
  };
  const a = articles[id];
  if (!a) return;
  document.getElementById('blogModalTitle').textContent = a.title;
  document.getElementById('blogModalText').innerHTML = a.text;
  document.getElementById('blogModal').classList.add('active');
}

const fabBtn = document.getElementById('fabBtn');
const contactMenu = document.getElementById('contactMenu');
fabBtn.addEventListener('click', () => { contactMenu.classList.toggle('active'); fabBtn.classList.toggle('open'); });

const burgerBtn = document.getElementById('burgerBtn');
const mobileNav = document.getElementById('mobileNav');
burgerBtn.addEventListener('click', () => mobileNav.classList.toggle('active'));

document.addEventListener('click', (e) => {
  if (!fabBtn.contains(e.target) && !contactMenu.contains(e.target)) { contactMenu.classList.remove('active'); fabBtn.classList.remove('open'); }
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('active');
    history.pushState(null, null, window.location.pathname);
    updateSEOTags(null);
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
    contactMenu.classList.remove('active'); fabBtn.classList.remove('open'); mobileNav.classList.remove('active');
    updateSEOTags(null);
  }
});

const header = document.getElementById('header');
const toTop = document.getElementById('toTop');
const scrollProgress = document.getElementById('scrollProgress');

window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
  toTop.classList.toggle('visible', window.scrollY > 600);

  const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
  const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  scrollProgress.style.width = (winScroll / height) * 100 + "%";
}, { passive: true });

toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ===== АНИМАЦИЯ ПОЯВЛЕНИЯ =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.reveal:not(.active)').forEach(el => revealObserver.observe(el));

// ===== РЕЙТИНГ В ФОРМЕ ОТЗЫВА =====
let selectedRating = 5;
const starsInput = document.getElementById('starsInput');
if (starsInput) {
  const starButtons = starsInput.querySelectorAll('button');
  starButtons.forEach((b, i) => {
    if (i < 5) b.classList.add('active');
  });
  starButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      selectedRating = parseInt(btn.dataset.v, 10);
      starButtons.forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.v, 10) <= selectedRating);
      });
    });
  });
}

// ===== ОТПРАВКА ФОРМЫ ОТЗЫВА =====
const reviewForm = document.getElementById('reviewForm');
if (reviewForm) {
  reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rvName').value.trim();
    const text = document.getElementById('rvText').value.trim();
    if (!name || !text) return;
    document.getElementById('reviewFormWrap').style.display = 'none';
    document.getElementById('reviewSuccess').style.display = 'block';
    showToast('Спасибо за отзыв!');
    setTimeout(() => {
      document.getElementById('reviewModal').classList.remove('active');
      document.getElementById('reviewFormWrap').style.display = 'block';
      document.getElementById('reviewSuccess').style.display = 'none';
      reviewForm.reset();
    }, 2200);
  });
}

// ===== ГОД В ФУТЕРЕ =====
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ===== ИНИЦИАЛИЗАЦИЯ =====
filterAndRenderProducts();
updateWishlistUI();
updateCartUI();
renderReviews();
renderRecentlyViewed();

// ===== ВОССТАНОВЛЕНИЕ ТОВАРА ИЗ URL (?product=id) =====
(function handleDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('product');
  if (productId) {
    const p = products.find(item => item.id === productId);
    if (p) {
      setTimeout(() => openModal(productId, false), 100);
    }
  }
})();
