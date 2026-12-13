// build.js — генерирует /product/{slug}/index.html + sitemap.xml + robots.txt + товарные фиды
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

const CAT_NAMES = {
  necklaces: 'Колье и цепи',
  rings: 'Кольца',
  bracelets: 'Браслеты',
  accessories: 'Аксессуары'
};

function renderPage(p) {
  const related = relatedProducts(p);
  const relatedHtml = related.map(r => `
    <a href="/product/${r.slug}/" class="related-card">
      <img src="/${r.images[0]}" alt="${escapeHtml(r.name)}" loading="lazy" decoding="async" width="300" height="400">
      <div class="related-name">${escapeHtml(r.name)}</div>
      <div class="related-price">${r.price}</div>
    </a>`).join('');

  const thumbs = p.images.map((img, i) =>
    `<img src="/${img}" alt="${escapeHtml(p.name)} — фото ${i + 1}" class="thumb${i === 0 ? ' active' : ''}" data-src="${img}" loading="lazy" decoding="async" width="70" height="70">`
  ).join('');

  const shortDesc = `${p.name}. ${p.material}. Цена ${formatPrice(p.priceValue)}. Фирменная упаковка, доставка по Москве и России. ${BRAND}.`;

  const vars = {
    TITLE: `${p.name} — купить в Москве | ${BRAND}`,
    DESCRIPTION: escapeHtml(shortDesc.slice(0, 160)),
    CANONICAL: `${BASE_URL}/product/${p.slug}/`,
    OG_IMAGE: `${BASE_URL}/${p.images[0]}`,
    PRICE_VALUE: p.priceValue,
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

// --- Генерация sitemap.xml (с изображениями для Google Images) ---
const today = new Date().toISOString().slice(0, 10);
const sitemapHeader = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;
const urls = [
  `  <url><loc>${BASE_URL}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
  ...products.map(p => {
    const images = p.images.map(img => `      <image:image><image:loc>${BASE_URL}/${img}</image:loc></image:image>`).join('\n');
    return `  <url><loc>${BASE_URL}/product/${p.slug}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>\n${images}\n  </url>`;
  })
];
const sitemap = `${sitemapHeader}\n${urls.join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap);
console.log('\n✓ sitemap.xml (' + (products.length + 1) + ' URL, с изображениями)');

// --- Генерация robots.txt ---
const robots = [
  'User-agent: *',
  'Allow: /',
  '',
  'Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid&from /',
  '',
  'Host: https://luenchantee.ru',
  '',
  'Sitemap: ' + BASE_URL + '/sitemap.xml',
  ''
].join('\n');
fs.writeFileSync(path.join(__dirname, 'robots.txt'), robots);
console.log('✓ robots.txt');

// --- Генерация Яндекс.Товары / Яндекс.Маркет (YML) ---
function buildYml() {
  const cats = {};
  Object.keys(CAT_NAMES).forEach((k, i) => { cats[k] = i + 1; });

  const categoriesXml = Object.entries(CAT_NAMES)
    .map(([key, name], i) => `<category id="${i + 1}">${escapeHtml(name)}</category>`)
    .join('\n    ');

  const offers = products.map(p => {
    const pics = p.images.map(img => `      <picture>${BASE_URL}/${img}</picture>`).join('\n');
    const desc = escapeHtml(p.description.replace(/\s+/g, ' ').trim().slice(0, 3000));
    const gem = p.gemstone ? `\n      <param name="Камень">${escapeHtml(p.gemstone)}</param>` : '';
    return `    <offer id="${p.sku}" available="true">
      <url>${BASE_URL}/product/${p.slug}/</url>
      <price>${p.priceValue}</price>
      <currencyId>RUB</currencyId>
      <categoryId>${cats[p.category]}</categoryId>
${pics}
      <name>${escapeHtml(p.name)}</name>
      <vendor>${BRAND}</vendor>
      <description>${desc}</description>${gem}
      <param name="Материал">${escapeHtml(p.material)}</param>
    </offer>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE yml_catalog SYSTEM "shops.dtd">
<yml_catalog date="${today}">
  <shop>
    <name>${BRAND}</name>
    <company>${BRAND}</company>
    <url>${BASE_URL}</url>
    <currencies><currency id="RUB" rate="1"/></currencies>
    <categories>
    ${categoriesXml}
    </categories>
    <offers>
${offers}
    </offers>
  </shop>
</yml_catalog>
`;
}
fs.writeFileSync(path.join(__dirname, 'feed.yml'), buildYml());
console.log('✓ feed.yml (Яндекс.Товары / Маркет)');

// --- Генерация Google Shopping (RSS 2.0 + g:) ---
function buildGoogleShopping() {
  const items = products.map(p => {
    const desc = escapeHtml(p.description.replace(/\s+/g, ' ').trim().slice(0, 5000));
    return `    <item>
      <g:id>${p.sku}</g:id>
      <g:title>${escapeHtml(p.name)}</g:title>
      <g:description>${desc}</g:description>
      <g:link>${BASE_URL}/product/${p.slug}/</g:link>
      <g:image_link>${BASE_URL}/${p.images[0]}</g:image_link>
      ${p.images.length > 1 ? `<g:additional_image_link>${p.images.slice(1).map(i => BASE_URL + '/' + i).join(',')}</g:additional_image_link>` : ''}
      <g:price>${p.priceValue} RUB</g:price>
      <g:availability>in stock</g:availability>
      <g:condition>new</g:condition>
      <g:brand>${BRAND}</g:brand>
      <g:product_type>${escapeHtml(CAT_NAMES[p.category])}</g:product_type>
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${BRAND}</title>
    <link>${BASE_URL}</link>
    <description>Дизайнерская бижутерия из натуральных камней. Доставка по Москве и России.</description>
${items}
  </channel>
</rss>
`;
}
fs.writeFileSync(path.join(__dirname, 'google-shopping.xml'), buildGoogleShopping());
console.log('✓ google-shopping.xml (Google Merchant)');

console.log('\nГотово: ' + products.length + ' страниц товаров + sitemap + robots + фиды');
