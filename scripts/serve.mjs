import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
// Mirror the Cloudflare policy on localhost, where the server uses HTTP.
const headers = Object.fromEntries((await readFile(resolve(root, '_headers'), 'utf8'))
  .split(/\r?\n/).filter(line => /^\s+[\w-]+:/.test(line)).map(line => {
    const separator = line.indexOf(':');
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
  }));
delete headers['Strict-Transport-Security'];

const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep) || !types[extname(file)] || pathname.split('/').some(part => part.startsWith('.'))) {
      res.writeHead(404, headers).end();
      return;
    }
    const content = await readFile(file);
    res.writeHead(200, {...headers, 'Content-Type': types[extname(file)]});
    res.end(content);
  } catch {
    res.writeHead(404, headers).end();
  }
});
let port = Number(process.argv[2] ?? 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('포트는 1~65535여야 합니다.');
server.on('error', error => {
  if (error.code !== 'EADDRINUSE' || port === 65535) throw error;
  console.log(`${port} 포트가 사용 중입니다. 다음 포트를 확인합니다.`);
  server.listen(++port, '127.0.0.1');
});
server.on('listening', () => console.log(`http://127.0.0.1:${port}`));
server.listen(port, '127.0.0.1');
