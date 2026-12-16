import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TrumperBee Profile Preview</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #0d1117; color: #f0f6fc; transition: 0.2s; }
    body.light { background: #ffffff; color: #1f2328; }
    .bar { max-width: 1012px; margin: 0 auto 20px; display: flex; justify-content: space-between; align-items: center; }
    button { padding: 8px 16px; border-radius: 8px; border: 1px solid #444; cursor: pointer; font-weight: 600; }
    .wrap { max-width: 1012px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .row { display: flex; justify-content: space-between; gap: 1.5%; }
    .row img { width: 49.2%; }
    .links img { width: 24%; }
    img { display: block; width: 100%; }
  </style>
</head>
<body>
  <div class="bar">
    <strong>GitHub README Width Preview (1012px)</strong>
    <button onclick="toggle()">Switch Light / Dark Mode</button>
  </div>
  <div class="wrap" id="cards"></div>
  <script>
    let mode = 'dark';
    function render() {
      const m = mode;
      document.body.className = m;
      document.getElementById('cards').innerHTML = \`
        <img src="/profile/cards/header-\${m}.svg" />
        <img src="/profile/cards/about-\${m}.svg" />
        <img src="/profile/cards/stack-\${m}.svg" />
        <div class="row">
          <img src="/profile/cards/stats-\${m}.svg" />
          <img src="/profile/cards/languages-\${m}.svg" />
        </div>
        <img src="/profile/cards/streak-\${m}.svg" />
        <div class="row">
          <img src="/profile/cards/project-0-\${m}.svg" />
          <img src="/profile/cards/project-1-\${m}.svg" />
        </div>
        <div class="row">
          <img src="/profile/cards/project-2-\${m}.svg" />
          <img src="/profile/cards/project-3-\${m}.svg" />
        </div>
        <div class="row links">
          <img src="/profile/cards/link-0-\${m}.svg" />
          <img src="/profile/cards/link-1-\${m}.svg" />
          <img src="/profile/cards/link-2-\${m}.svg" />
          <img src="/profile/cards/link-3-\${m}.svg" />
        </div>
        <img src="/profile/cards/footer-\${m}.svg" />
      \`;
    }
    function toggle() { mode = mode === 'dark' ? 'light' : 'dark'; render(); }
    render();
  </script>
</body>
</html>`;

const rootDir = process.cwd();

const server = http.createServer(async (req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  if (cleanUrl === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }
  if (cleanUrl === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }
  const relativePath = cleanUrl.replace(/^\/+/, '');
  const filePath = path.resolve(rootDir, relativePath);
  if (!filePath.startsWith(path.resolve(rootDir))) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  try {
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(4173, () => {
  console.log('Preview running at http://localhost:4173  (Press Ctrl+C to stop)');
});