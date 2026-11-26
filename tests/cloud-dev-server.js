import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { setSqlClientForTests } from '../api/_lib/db.js';
import { setBlobAdapterForTests } from '../api/_lib/blob.js';
import configHandler from '../api/config.js';
import setupHandler from '../api/auth/setup.js';
import loginHandler from '../api/auth/login.js';
import logoutHandler from '../api/auth/logout.js';
import meHandler from '../api/auth/me.js';
import recordsHandler from '../api/data/[kind]/index.js';
import recordHandler from '../api/data/[kind]/[id].js';
import attachmentsHandler from '../api/attachments/index.js';
import attachmentHandler from '../api/attachments/[id].js';
import backupHandler from '../api/backup/index.js';
import resetHandler from '../api/backup/reset.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.COURRIERS_TEST_PORT || 8766);
const db = new PGlite();

function sqlAdapter(database) {
  const execute = async (text, values = []) => (await database.query(text, values)).rows;
  const sql = (strings, ...values) => {
    let text = '';
    for (let index = 0; index < strings.length; index += 1) {
      text += strings[index];
      if (index < values.length) text += `$${index + 1}`;
    }
    return {
      text,
      values,
      execute: () => execute(text, values),
      then(resolve, reject) { return execute(text, values).then(resolve, reject); }
    };
  };
  sql.unsafe = text => execute(text);
  sql.query = (text, values = []) => execute(text, values);
  sql.transaction = async queries => {
    if (!Array.isArray(queries)) throw new Error('L’adaptateur de test attend une liste de requêtes.');
    await database.exec('BEGIN');
    try {
      const results = [];
      for (const query of queries) results.push(await query.execute());
      await database.exec('COMMIT');
      return results;
    } catch (error) {
      await database.exec('ROLLBACK');
      throw error;
    }
  };
  return sql;
}

setSqlClientForTests(sqlAdapter(db));
setBlobAdapterForTests({
  put: async (_name, body, options) => ({
    url: `data:${options?.contentType || 'application/octet-stream'};base64,${Buffer.from(body).toString('base64')}`
  }),
  get: async url => {
    const match = /^data:([^;,]+)?;base64,(.*)$/.exec(url);
    const buffer = Buffer.from(match[2], 'base64');
    return { buffer, contentType: match[1] || 'application/octet-stream', size: buffer.length };
  },
  delete: async () => {}
});

const staticTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  if ((req.headers['content-type'] || '').includes('application/json')) {
    return buffer.length ? JSON.parse(buffer.toString('utf8')) : {};
  }
  return buffer;
}

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    setHeader(key, value) { this.headers[key.toLowerCase()] = value; return this; },
    json(value) { this.body = Buffer.from(JSON.stringify(value)); this.headers['content-type'] = 'application/json'; return this; },
    send(value) { this.body = Buffer.isBuffer(value) ? value : Buffer.from(String(value)); return this; }
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname.startsWith('/api/')) {
      req.query = Object.fromEntries(url.searchParams.entries());
      req.body = ['GET', 'HEAD'].includes(req.method) ? undefined : await readBody(req);
      const out = createResponse();
      let handler;
      if (url.pathname === '/api/config') handler = configHandler;
      else if (url.pathname === '/api/auth/setup') handler = setupHandler;
      else if (url.pathname === '/api/auth/login') handler = loginHandler;
      else if (url.pathname === '/api/auth/logout') handler = logoutHandler;
      else if (url.pathname === '/api/auth/me') handler = meHandler;
      else if (url.pathname === '/api/backup') handler = backupHandler;
      else if (url.pathname === '/api/backup/reset') handler = resetHandler;
      else if (url.pathname === '/api/attachments') handler = attachmentsHandler;
      else {
        const attachment = url.pathname.match(/^\/api\/attachments\/([^/]+)$/);
        const record = url.pathname.match(/^\/api\/data\/([^/]+)(?:\/([^/]+))?$/);
        if (attachment) { req.query.id = decodeURIComponent(attachment[1]); handler = attachmentHandler; }
        else if (record) { req.query.kind = decodeURIComponent(record[1]); if (record[2]) req.query.id = decodeURIComponent(record[2]); handler = record[2] ? recordHandler : recordsHandler; }
      }
      if (!handler) { res.writeHead(404); return res.end('Not found'); }
      await handler(req, out);
      res.writeHead(out.statusCode, out.headers);
      return res.end(out.body || '');
    }

    let resource = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (!['index.html', 'styles.css', 'cloud.js', 'app.js', 'manifest.webmanifest', 'sw.js', 'icon.svg'].includes(resource)) {
      res.writeHead(404); return res.end('Not found');
    }
    const content = await fs.readFile(path.join(root, resource));
    res.writeHead(200, { 'Content-Type': staticTypes[path.extname(resource)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(content);
  } catch (error) {
    console.error(error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Erreur du serveur de test.' }));
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Serveur cloud de test: http://127.0.0.1:${port}/?cloud=1`));
