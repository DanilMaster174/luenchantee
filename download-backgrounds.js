// download-backgrounds.js
// Скачивает профессиональные фоновые фото (Unsplash) в локальную папку images/bg/
// уже сжатыми в WebP нужного размера — для быстрой загрузки с вашего сервера.
//
// Запуск:  node download-backgrounds.js
// Требования: установленный Node.js (https://nodejs.org), интернет.
// Никаких npm-зависимостей не нужно.

'use strict';

const https = require('https');
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, 'images', 'bg');
const QUALITY = 70; // качество WebP (меньше — легче файл, 70 — оптимум качество/вес)

// Слоты фонов: имя файла, фото Unsplash (id), ширина/высота.
// Если основной id недоступен — используется fallback (проверенный id).
const SLOTS = [
  // Главный экран (hero): кольца с бриллиантами на тёмном фоне
  { file: 'hero-640.webp',  id: 'photo-1515562141207-74388fbfddf0', w: 640 },
  { file: 'hero-1280.webp', id: 'photo-1515562141207-74388fbfddf0', w: 1280 },
  { file: 'hero-1920.webp', id: 'photo-1515562141207-74388fbfddf0', w: 1920 },

  // Баннер-цитата: изящные украшения на тёмном фоне (fallback — фото hero)
  { file: 'quote-1920.webp', id: 'photo-1611591437281-460bfbe1220a', w: 1920, h: 1080,
    fallback: 'photo-1515562141207-74388fbfddf0' },

  // Секция «Почему выбирают»: жемчуг (полупрозрачная подложка)
  { file: 'why-1600.webp', id: 'photo-1599643478514-4a4204c5e828', w: 1600, h: 1000 },

  // «О бренде»: украшения/камни (fallback — фото цитаты)
  { file: 'about-1000.webp', id: 'photo-1605100804763-247f67b254be', w: 1000, h: 1250,
    fallback: 'photo-1611591437281-460bfbe1220a' },

  // Карточки «Журнал» (16:9)
  { file: 'blog-care-600.webp',   id: 'photo-1611591437281-460bfbe1220a', w: 600, h: 338 },
  { file: 'blog-pearl-600.webp',  id: 'photo-1599643478514-4a4204c5e828', w: 600, h: 338 },
  { file: 'blog-stones-600.webp', id: 'photo-1605100804763-247f67b254be', w: 600, h: 338 },
];

function buildUrl(id, w, h) {
  let u = `https://images.unsplash.com/${id}?q=${QUALITY}&w=${w}&fm=webp&auto=format`;
  if (h) u += `&h=${h}&fit=crop`;
  return u;
}

function download(url, redirects) {
  redirects = redirects || 0;
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'luenchantee-downloader/1.0' } }, (res) => {
      // Редиректы (Unsplash иногда перекидывает на CDN)
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 3) return reject(new Error('Слишком много редиректов: ' + url));
        return resolve(download(res.headers.location, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode + ' для ' + url));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.setTimeout(30000, () => { req.destroy(new Error('Таймаут: ' + url)); });
    req.on('error', reject);
  });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let ok = 0;
  const sizes = [];

  for (const slot of SLOTS) {
    const targets = [slot.id];
    if (slot.fallback && slot.fallback !== slot.id) targets.push(slot.fallback);

    let buf = null;
    let used = null;
    for (const id of targets) {
      try {
        buf = await download(buildUrl(id, slot.w, slot.h));
        used = id;
        break;
      } catch (e) {
        console.log('  ! ' + (id === slot.id ? '' : 'fallback ') + id + ': ' + e.message);
      }
    }
    if (!buf) {
      console.error('  ✖ Не удалось скачать ' + slot.file);
      process.exitCode = 1;
      continue;
    }

    const dest = path.join(OUT_DIR, slot.file);
    fs.writeFileSync(dest, buf);
    const kb = (buf.length / 1024).toFixed(0);
    sizes.push(slot.file + ' — ' + kb + ' КБ');
    ok++;
    console.log('  ✓ ' + slot.file + ' (' + used + ', ' + kb + ' КБ)');
  }

  console.log('\nГотово: ' + ok + '/' + SLOTS.length + ' файлов в images/bg/');
  console.log('Итоговые размеры (для контроля скорости):');
  sizes.forEach((s) => console.log('   ' + s));
  if (process.exitCode) console.log('\nЧасть файлов не скачалась — проверьте интернет и запустите ещё раз.');
}

main().catch((e) => { console.error(e); process.exit(1); });
