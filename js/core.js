/* ============================================================
   core.js — конфигурация, хранилище и общие UI-хелперы
   Lu Enchantée
   ============================================================ */
(function () {
  window.LU = window.LU || {};
  Object.assign(window.LU, {
    PHONE: '79048101213',
    PHONE_DISPLAY: '+7 (904) 810-12-13',
    METRIKA: 114023069,
    BASE_URL: 'https://luenchantee.ru',
    CART_KEY: 'lu_cart',
    FAV_KEY: 'lu_favorites',
    RECENT_KEY: 'lu_recently_viewed'
  });

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || fallback); }
    catch (e) { try { return JSON.parse(fallback); } catch (e2) { return []; } }
  }
  function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  window.LUStore = {
    getCart: function () { return readJSON(window.LU.CART_KEY, '[]'); },
    saveCart: function (c) { writeJSON(window.LU.CART_KEY, c); },
    cartCount: function () { return window.LUStore.getCart().length; },
    addToCart: function (item) { var c = this.getCart(); c.push(item); this.saveCart(c); return c; },

    getFavorites: function () { return readJSON(window.LU.FAV_KEY, '[]'); },
    saveFavorites: function (f) { writeJSON(window.LU.FAV_KEY, f); },
    isFavorite: function (id) { return this.getFavorites().indexOf(id) !== -1; },
    toggleFavorite: function (id) {
      var f = this.getFavorites();
      var on = f.indexOf(id) === -1;
      f = on ? f.concat(id) : f.filter(function (x) { return x !== id; });
      this.saveFavorites(f);
      return on;
    },

    getRecent: function () { return readJSON(window.LU.RECENT_KEY, '[]'); },
    saveRecent: function (r) { writeJSON(window.LU.RECENT_KEY, r); },
    addRecent: function (id) {
      var r = this.getRecent();
      if (r.indexOf(id) === -1) {
        r.unshift(id);
        if (r.length > 8) r.pop();
        writeJSON(window.LU.RECENT_KEY, r);
      }
      return r;
    }
  };

  window.trackGoal = function (goal) {
    if (typeof ym === 'function') ym(window.LU.METRIKA, 'reachGoal', goal);
  };

  window.setYear = function () {
    var el = document.getElementById('year');
    if (el) el.textContent = new Date().getFullYear();
  };

  window.initHeaderUI = function () {
    var header = document.getElementById('header');
    if (header) {
      window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', window.scrollY > 40);
      }, { passive: true });
    }
    var burger = document.getElementById('burgerBtn');
    var mobileNav = document.getElementById('mobileNav');
    if (burger && mobileNav) {
      burger.addEventListener('click', function () { mobileNav.classList.toggle('active'); });
    }
  };
})();
