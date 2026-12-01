const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json'};
const server = http.createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep) || !types[path.extname(file)]) throw Error();
    const body = await fs.readFile(file);
    res.writeHead(200, {'Content-Type': types[path.extname(file)], 'Cache-Control':'no-store'}); res.end(body);
  } catch { res.writeHead(404); res.end('Niet gevonden'); }
});
if (require.main === module) server.listen(8000, '127.0.0.1', () => console.log('Dobble-demo: http://127.0.0.1:8000'));
module.exports = server;
