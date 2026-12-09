#!/usr/bin/env node
/**
 * Serveur local d'administration du portfolio (aucune dépendance).
 *
 *   npm run admin            → http://localhost:4000/admin/local.html
 *   PORT=5000 npm run admin  → change le port
 *   npm run admin -- --no-open → ne pas ouvrir le navigateur
 *
 * - Sert le site statique (pour prévisualiser les modifications).
 * - GET  /api/content : renvoie data/content.json
 * - PUT  /api/content : valide puis réécrit data/content.json
 *   (l'ancienne version est copiée dans data/content.backup.json).
 *
 * Le serveur n'écoute que sur 127.0.0.1 : il n'est pas accessible depuis le réseau.
 */
import http from 'node:http';
import { readFile, writeFile, copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_FILE = path.join(ROOT, 'data', 'content.json');
const BACKUP_FILE = path.join(ROOT, 'data', 'content.backup.json');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 4000;
const MAX_BODY = 2 * 1024 * 1024;
const ADMIN_PATH = '/admin/local.html';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

/**
 * Sérialise en JSON lisible, dans le même style que le fichier écrit à la main :
 * les petits objets « plats » restent sur une ligne, le reste est indenté.
 * Cela garde des diffs Git courts quand on modifie un seul champ.
 */
function formatJson(value, indent = '') {
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return `[\n${value.map((v) => inner + formatJson(v, inner)).join(',\n')}\n${indent}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '{}';
    const isFlat = entries.every(([, v]) => v === null || typeof v !== 'object');
    if (isFlat && entries.length <= 3) {
      const line = `{ ${entries.map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')} }`;
      if (inner.length + line.length <= 110) return line;
    }
    return `{\n${entries
      .map(([k, v]) => `${inner}${JSON.stringify(k)}: ${formatJson(v, inner)}`)
      .join(',\n')}\n${indent}}`;
  }
  return JSON.stringify(value);
}

function validateContent(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'Le contenu doit être un objet JSON.';
  if (!data.meta || typeof data.meta !== 'object') return 'La section « meta » est manquante.';
  if (!data.scenes || typeof data.scenes !== 'object') return 'La section « scenes » est manquante.';
  for (const scene of ['hero', 'about', 'skills', 'missions', 'parcours', 'contact']) {
    if (!data.scenes[scene]) return `La scène « ${scene} » est manquante.`;
  }
  if (!Array.isArray(data.scenes.missions.items)) return 'La liste des projets est invalide.';
  if (!Array.isArray(data.scenes.skills.categories)) return 'La liste des compétences est invalide.';
  return null;
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Contenu trop volumineux.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/** Refuse les requêtes d'écriture venant d'un autre site (protection CSRF). */
function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return origin === `http://localhost:${PORT}` || origin === `http://${HOST}:${PORT}`;
}

async function handleApi(req, res) {
  if (req.method === 'GET') {
    const raw = await readFile(CONTENT_FILE, 'utf8');
    return send(res, 200, raw);
  }

  if (req.method === 'PUT') {
    if (!isSameOrigin(req)) return send(res, 403, { error: 'Origine non autorisée.' });
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      return send(res, 415, { error: 'Le contenu doit être envoyé en JSON.' });
    }
    let data;
    try {
      data = JSON.parse(await readBody(req));
    } catch (err) {
      return send(res, 400, { error: `JSON invalide : ${err.message}` });
    }
    const problem = validateContent(data);
    if (problem) return send(res, 422, { error: problem });

    await copyFile(CONTENT_FILE, BACKUP_FILE).catch(() => {});
    await writeFile(CONTENT_FILE, `${formatJson(data)}\n`, 'utf8');
    const savedAt = new Date().toISOString();
    console.log(`✔ content.json enregistré (${new Date().toLocaleTimeString('fr-FR')})`);
    return send(res, 200, { ok: true, savedAt });
  }

  res.setHeader('Allow', 'GET, PUT');
  return send(res, 405, { error: 'Méthode non autorisée.' });
}

async function handleStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, 'Requête invalide', 'text/plain; charset=utf-8');
  }

  // Pas de fichiers cachés (.git, .env…) ni de sortie du dossier du projet.
  if (pathname.split('/').some((seg) => seg.startsWith('.'))) {
    return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
  }
  let filePath = path.join(ROOT, pathname);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, 'Interdit', 'text/plain; charset=utf-8');
  }

  try {
    let info = await stat(filePath);
    if (info.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${pathname}/` });
        return res.end();
      }
      filePath = path.join(filePath, 'index.html');
      info = await stat(filePath);
    }
    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    return res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/content') return await handleApi(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Méthode non autorisée.' });
    return await handleStatic(req, res);
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'Erreur interne du serveur.' });
  }
});

function openBrowser(url) {
  const cmd =
    process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✖ Le port ${PORT} est déjà utilisé. Essayez : PORT=4001 npm run admin`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const base = `http://localhost:${PORT}`;
  console.log('');
  console.log('  Back-office du portfolio');
  console.log(`  ➜ Administration : ${base}${ADMIN_PATH}`);
  console.log(`  ➜ Site           : ${base}/`);
  console.log('  (Ctrl+C pour arrêter)');
  console.log('');
  if (!process.argv.includes('--no-open')) openBrowser(`${base}${ADMIN_PATH}`);
});
