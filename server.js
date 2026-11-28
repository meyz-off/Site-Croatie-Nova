const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, code, body, headers) {
  res.writeHead(code, headers || { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
  } catch {
    send(res, 400, 'Requete invalide');
    return;
  }

  if (urlPath.endsWith('/')) urlPath += 'index.html';

  const clean = path.normalize(urlPath).replace(/^([.][.][/\\])+/, '');
  const filePath = path.join(ROOT, clean);

  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    send(res, 403, 'Interdit');
    return;
  }

  if (clean.split(path.sep).some(seg => seg.startsWith('.'))) {
    send(res, 404, 'Introuvable');
    return;
  }

  let target = filePath;
  if (path.extname(target) === '') {
    const withHtml = target + '.html';
    if (fs.existsSync(withHtml)) target = withHtml;
  }

  fs.stat(target, (err, st) => {
    if (err || !st.isFile()) {
      send(res, 404, '404 — Page introuvable');
      return;
    }
    const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=300' });
    fs.createReadStream(target).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Site de la Croatie en ligne sur le port ' + PORT);
});
