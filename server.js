const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const page = fs.readFileSync(path.join(__dirname, 'index.html'));

const server = http.createServer((req, res) => {
  res.writeHead(503, {
    'Content-Type': 'text/html; charset=utf-8',
    'Retry-After': '3600',
    'Cache-Control': 'no-store'
  });
  res.end(page);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Site de la Croatie en maintenance sur le port ' + PORT);
});
