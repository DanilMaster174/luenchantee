// build.js — генерирует /product/{slug}/index.html + sitemap.xml + robots.txt
const fs = require('fs');
const path = require('path');
const {
  products,
  generateProductJSONLD,
  BASE_URL,
  BRAND,
  formatPrice,
  escapeHtml,
  getCatName,
  relatedProducts
} = require('./products.js');

const OUT_DIR = path.join(__dirname, 'product');
const TEMPLATE_PATH = path.join(__dirname, 'product-template.html');
const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');

function renderPage(p) {
  const related = relatedProducts(p);
  const relatedHtml = related.map(r => `
    <a href="/product/${r.slug}/" class="related-card">
      <img src="/${r.images[0]}" alt="${escapeHtml(r.name)}" loading="lazy" width="300" height="400">
      <div class="related-name">${escapeHtml(r.name)}</div>
      <div class="related-price">${r.price}</div>
    </a>`).join('');

  const thumbs = p.images.map((img, i) =>
    `<img src="/${img}" alt="${escapeHtml(p.name)} — фото ${i + 1}" class="thumb${i === 0 ? ' active' : ''}" data-src="${img}" loading="lazy" width="70" height="70">`
  ).join('');

  const shortDesc = `${p.name}. ${p.material}. Цена ${formatPrice(p.priceValue)}. Фирменная упаковка, доставка по Москве и России. ${BRAND}.`;

  const vars = {
    TITLE: `${p.name} — купить в Москве | ${BRAND}`,
    DESCRIPTION: escapeHtml(shortDesc.slice(0, 160)),
    CANONICAL: `${BASE_URL}/product/${p.slug}/`,
    OG_IMAGE: `${BASE_URL}/${p.images[0]}`,
    NAME: escapeHtml(p.name),
    CATEGORY: getCatName(p.category),
    MATERIAL: escapeHtml(p.material),
    PRICE: p.price,
    BADGE: p.badge ? `<span class="badge">${escapeHtml(p.badge)}</span>` : '',
    DESCRIPTION_TEXT: escapeHtml(p.description),
    MAIN_IMAGE: p.images[0],
    THUMBS: thumbs,
    RELATED: relatedHtml,
    SCHEMA: JSON.stringify(generateProductJSONLD(p)),
    BREADCRUMB: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: BASE_URL + '/' },
        { '@type': 'ListItem', position: 2, name: 'Каталог', item: BASE_URL + '/#catalog' },
        { '@type': 'ListItem', position: 3, name: p.name, item: `${BASE_URL}/product/${p.slug}/` }
      ]
    }),
    PRODUCT_JSON: JSON.stringify({
      id: p.id, name: p.name, price: p.price, priceValue: p.priceValue,
      image: '/' + p.images[0]
    })
  };

  return template.replace(/{{(\w+)}}/g, (_, k) => vars[k] ?? '');
}

// --- Проверка уникальности slug ---
const slugs = products.map(p => p.slug);
if (new Set(slugs).size !== slugs.length) {
  console.error('Ошибка: обнаружены дубликаты slug.');
  process.exit(1);
}

// --- Генерация страниц ---
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

products.forEach(p => {
  const dir = path.join(OUT_DIR, p.slug);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderPage(p));
  console.log('✓ /product/' + p.slug + '/');
});

// --- Генерация sitemap.xml ---
const today = new Date().toISOString().slice(0, 10);
const urls = [
  `  <url><loc>${BASE_URL}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
  ...products.map(p =>
    `  <url><loc>${BASE_URL}/product/${p.slug}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
  )
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap);
console.log('\n✓ sitemap.xml (' + (products.length + 1) + ' URL)');

// --- Генерация robots.txt ---
const robots = `User-agent: *\nAllow: /\n\nClean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid&from /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`;
fs.writeFileSync(path.join(__dirname, 'robots.txt'), robots);
console.log('✓ robots.txt');

console.log('\nГотово: ' + products.length + ' страниц товаров');
