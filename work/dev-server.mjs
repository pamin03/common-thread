import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = Number(process.env.PORT || 8000);
const designPreview = '/work/mockups/common-thread-directions.html';
const assets = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/styles.css', 'text/css; charset=utf-8'],
  ['/puzzles.js', 'text/javascript; charset=utf-8'],
  ['/app.js', 'text/javascript; charset=utf-8'],
  ['/work/dev-tools.js', 'text/javascript; charset=utf-8']
]);
const projectFile = path => new URL(`..${path}`, import.meta.url);

async function revision() {
  const files = await Promise.all([...assets.keys()].map(path => stat(projectFile(path))));
  return files.map(file => `${file.mtimeMs}-${file.size}`).join('_');
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const pathname = request.url.split('?')[0];
  const path = pathname === '/' ? '/index.html' : pathname;
  try {
    if (path === '/_dev/revision') {
      const currentRevision = await revision();
      response.writeHead(200, { 'Content-Type': 'text/plain' }).end(currentRevision);
      return;
    }

    if (path === '/designs') {
      try {
        const preview = await readFile(projectFile(designPreview), 'utf8');
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(preview);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        response.writeHead(404).end('No local design preview.');
      }
      return;
    }

    const type = assets.get(path);
    if (!type) {
      response.writeHead(404).end('Not found');
      return;
    }

    const currentRevision = path === '/index.html' ? await revision() : null;
    let body = await readFile(projectFile(path), 'utf8');
    if (currentRevision) {
      // The controls must set the preview date before the game initializes.
      const devScript = `<script src="/work/dev-tools.js" data-revision="${currentRevision}" defer></script>`;
      body = body.replace('    <script', `    ${devScript}\n    <script`);
    }
    response.writeHead(200, { 'Content-Type': type }).end(body);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end('Could not load Common Thread.');
  }
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Try PORT=8001 npm run dev.`);
  } else if (error.code === 'EACCES' || error.code === 'EPERM') {
    console.error(`This environment blocked the local server at ${host}:${port}. Run npm run dev from your regular terminal.`);
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
});

server.listen(port, host, () => {
  const url = `http://${host}:${server.address().port}/`;
  console.log(`Common Thread dev server is running at ${url}`);
  console.log(`Design previews are at ${url}designs`);
  if (process.platform === 'darwin' && process.argv.includes('--open')) {
    execFile('open', [url], error => {
      if (error) console.error(`Open ${url} in a browser to start playing.`);
    });
  }
});
