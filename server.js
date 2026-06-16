#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');

const IMAGE_EXTS = new Set([
  '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico',
]);

const MIME = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

// ---- args ----
function parseArgs(argv) {
  const args = argv.slice(2);
  let target = null;
  let port = 5179;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--port' || a === '-p') {
      port = parseInt(args[++i], 10);
    } else if (a.startsWith('--port=')) {
      port = parseInt(a.slice('--port='.length), 10);
    } else if (!a.startsWith('-') && target === null) {
      target = a;
    }
  }
  return { target, port };
}

const { target, port } = parseArgs(process.argv);
const ROOT = path.resolve(target || process.cwd());
if (!fs.existsSync(ROOT) || !fs.statSync(ROOT).isDirectory()) {
  console.error(`路径不存在或不是目录: ${ROOT}`);
  process.exit(1);
}

// ---- list images ----
function gitListFiles(root) {
  return new Promise((resolve) => {
    execFile(
      'git',
      ['ls-files', '--cached', '--others', '--exclude-standard'],
      { cwd: root, maxBuffer: 64 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return resolve(null); // 非 git 仓库或 git 不可用
        const files = stdout.split('\n').map((s) => s.trim()).filter(Boolean);
        resolve(files);
      }
    );
  });
}

async function walkFiles(root) {
  const out = [];
  const SKIP = new Set(['.git', 'node_modules']);
  async function walk(dir) {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith('.git') || SKIP.has(e.name)) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        await walk(full);
      } else if (e.isFile()) {
        out.push(path.relative(root, full));
      }
    }
  }
  await walk(root);
  return out;
}

async function listImages(root) {
  let files = await gitListFiles(root);
  let viaGit = true;
  if (files === null) {
    files = await walkFiles(root);
    viaGit = false;
  }
  const images = [];
  for (const rel of files) {
    const ext = path.extname(rel).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;
    const abs = path.join(root, rel);
    let size = 0;
    try {
      size = (await fsp.stat(abs)).size;
    } catch {
      continue; // git 列出但文件已删
    }
    images.push({ path: rel.split(path.sep).join('/'), ext: ext.slice(1), size });
  }
  images.sort((a, b) => a.path.localeCompare(b.path));
  return { viaGit, images };
}

// ---- safe file resolve ----
function resolveInRoot(relPath) {
  const decoded = decodeURIComponent(relPath);
  const abs = path.resolve(ROOT, '.' + path.sep + decoded);
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (abs !== ROOT && !abs.startsWith(rootWithSep)) return null;
  return abs;
}

// ---- server ----
const PUBLIC = path.join(__dirname, 'public');

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;

  try {
    if (pathname === '/' || pathname === '/index.html') {
      const html = await fsp.readFile(path.join(PUBLIC, 'index.html'));
      return send(res, 200, html, MIME['.html']);
    }

    if (pathname === '/api/images') {
      const data = await listImages(ROOT);
      return send(
        res,
        200,
        JSON.stringify({ root: ROOT, ...data }),
        MIME['.json']
      );
    }

    if (pathname.startsWith('/file/')) {
      const rel = pathname.slice('/file/'.length);
      const abs = resolveInRoot(rel);
      if (!abs) return send(res, 403, 'Forbidden');
      let stat;
      try {
        stat = await fsp.stat(abs);
      } catch {
        return send(res, 404, 'Not found');
      }
      if (!stat.isFile()) return send(res, 404, 'Not found');
      const ext = path.extname(abs).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(abs).pipe(res);
      return;
    }

    return send(res, 404, 'Not found');
  } catch (err) {
    return send(res, 500, 'Server error: ' + err.message);
  }
});

const MAX_PORT_TRIES = 50;

server.on('listening', () => {
  const p = server.address().port;
  console.log(`\n  图片预览服务已启动`);
  console.log(`  目标目录: ${ROOT}`);
  console.log(`  访问:     http://localhost:${p}\n`);
});

function listen(p, triesLeft) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) {
      console.warn(`  端口 ${p} 被占用，尝试 ${p + 1} ...`);
      listen(p + 1, triesLeft - 1);
    } else {
      console.error(`  启动失败: ${err.message}`);
      process.exit(1);
    }
  });
  server.listen(p);
}

listen(port, MAX_PORT_TRIES);
