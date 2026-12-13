// server.js — простой локальный статический сервер для предпросмотра
// Запуск: node server.js  (или: npm run dev)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Кеширование статики: картинки/CSS/JS — надолго, HTML — без кеша для актуальности
const IMMUTABLE = ['image/webp', 'image/jpeg', 'image/png', 'image/svg+xml', 'text/css', 'text/javascript'];
function cacheHeader(mime) {
  if (IMMUTABLE.indexOf(mime) !== -1) return 'public, max-age=31536000, immutable';
  if (mime.indexOf('text/html') !== -1) return 'no-cache';
  return 'public, max-age=3600';
}

http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';

  let filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) filePath = path.join(filePath, 'index.html');

    fs.readFile(filePath, (err2, data) => {
      if (err2) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('404 Not Found');
      }
      const mime = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': cacheHeader(mime),
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(data);
    });
  });
}).listen(PORT, () => {
  console.log('Сервер запущен: http://localhost:' + PORT);
});
