import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { PGlite } from '@electric-sql/pglite';
import { setSqlClientForTests } from '../api/_lib/db.js';
import { setBlobAdapterForTests } from '../api/_lib/blob.js';
import { hashPassword, publicUser, randomSalt } from '../api/_lib/auth.js';
import configHandler from '../api/config.js';
import setupHandler from '../api/auth/setup.js';
import loginHandler from '../api/auth/login.js';
import logoutHandler from '../api/auth/logout.js';
import recordsHandler from '../api/data/[kind]/index.js';
import recordHandler from '../api/data/[kind]/[id].js';
import backupHandler from '../api/backup/index.js';
import resetHandler from '../api/backup/reset.js';
import attachmentsHandler from '../api/attachments/index.js';
import attachmentHandler from '../api/attachments/[id].js';

function sqlAdapter(db) {
  const execute = async (text, values = []) => (await db.query(text, values)).rows;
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
    await db.exec('BEGIN');
    try {
      const results = [];
      for (const query of queries) results.push(await query.execute());
      await db.exec('COMMIT');
      return results;
    } catch (error) {
      await db.exec('ROLLBACK');
      throw error;
    }
  };
  return sql;
}

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    setHeader(key, value) { this.headers[key.toLowerCase()] = value; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.body = value; return this; }
  };
}

function request(method, query = {}, body, cookie = '', extraHeaders = {}) {
  return {
    method,
    query,
    body,
    headers: { cookie, 'x-courriers-client': '1', ...extraHeaders }
  };
}

function cookieFrom(res) {
  return String(res.headers['set-cookie'] || '').split(';')[0];
}

test('API cloud : authentification, rôles, archives, sauvegarde et réinitialisation', async () => {
  const db = new PGlite();
  setSqlClientForTests(sqlAdapter(db));
  setBlobAdapterForTests({
    put: async (_name, body, options) => {
      assert.equal(options.access, 'private');
      return { url: `data:text/plain;base64,${Buffer.from(body).toString('base64')}` };
    },
    get: async url => {
      const match = /^data:([^;,]+)?;base64,(.*)$/.exec(url);
      const buffer = Buffer.from(match[2], 'base64');
      return { buffer, contentType: match[1] || 'application/octet-stream', size: buffer.length };
    },
    delete: async () => {}
  });
  try {
    let res = response();
    await configHandler(request('GET'), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.hasUsers, false);

    const setup = {
      fullName: 'Administrateur Test',
      username: 'admin.test',
      password: 'MotDePasse123!',
      confirmPassword: 'MotDePasse123!',
      organization: 'MAIRIE TEST',
      city: 'Abidjan'
    };
    res = response();
    await setupHandler(request('POST', {}, setup), res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    const adminCookie = cookieFrom(res);
    assert.match(adminCookie, /^courriers_session=/);
    assert.equal(res.body.user.role, 'admin');
    assert.equal(res.body.user.passwordHash, undefined);

    res = response();
    await loginHandler(request('POST', {}, { username: 'admin.test', password: 'incorrect' }), res);
    assert.equal(res.statusCode, 401);

    res = response();
    await loginHandler(request('POST', {}, { username: 'admin.test', password: setup.password }), res);
    assert.equal(res.statusCode, 200);

    res = response();
    await recordsHandler(request('POST', { kind: 'mails' }, {
      id: 'mail-test-1', type: 'incoming', object: 'Demande administrative', sender: 'Citoyen', arrivalDate: '2026-11-26', status: 'new'
    }, adminCookie), res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    assert.match(res.body.record.reference, /^2026\/A000001$/);
    const mailId = res.body.record.id;

    const salt = randomSalt();
    const passwordHash = hashPassword('AgentPassword123!', salt);
    const clientKey = await webcrypto.subtle.importKey('raw', new TextEncoder().encode('AgentPassword123!'), 'PBKDF2', false, ['deriveBits']);
    const clientBits = await webcrypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt: Uint8Array.from(salt.match(/.{2}/g).map(byte => parseInt(byte, 16))),
      iterations: 120000,
      hash: 'SHA-256'
    }, clientKey, 256);
    assert.equal(Buffer.from(clientBits).toString('hex'), passwordHash, 'Le hachage navigateur doit correspondre au hachage serveur.');
    res = response();
    await recordsHandler(request('POST', { kind: 'users' }, {
      id: 'user-agent-1', fullName: 'Agent Test', username: 'agent.test', password: 'AgentPassword123!', role: 'agent', salt, passwordHash
    }, adminCookie), res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    assert.equal(res.body.record.passwordHash, undefined);

    res = response();
    await loginHandler(request('POST', {}, { username: 'agent.test', password: 'AgentPassword123!' }), res);
    assert.equal(res.statusCode, 200);
    const agentCookie = cookieFrom(res);

    res = response();
    await recordsHandler(request('GET', { kind: 'mails' }, undefined, agentCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.records.length, 0);

    res = response();
    await recordHandler(request('PUT', { kind: 'mails', id: mailId }, { assignedTo: 'user-agent-1', status: 'assigned' }, adminCookie), res);
    assert.equal(res.statusCode, 200, JSON.stringify(res.body));

    res = response();
    await recordsHandler(request('GET', { kind: 'mails' }, undefined, agentCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.records.length, 1);

    res = response();
    await recordHandler(request('PUT', { kind: 'mails', id: mailId }, { status: 'processing' }, agentCookie), res);
    assert.equal(res.statusCode, 200, JSON.stringify(res.body));

    res = response();
    await attachmentsHandler(request('POST', {}, Buffer.from('pièce jointe de test'), adminCookie, {
      'content-type': 'application/octet-stream',
      'x-mail-id': mailId,
      'x-file-name': encodeURIComponent('document test.txt'),
      'x-file-type': 'text/plain'
    }), res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    assert.equal(res.body.attachment.name, 'document test.txt');
    const attachmentId = res.body.attachment.id;

    res = response();
    await attachmentsHandler(request('GET', { mailId }, undefined, agentCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.attachments.length, 1);

    res = response();
    await attachmentHandler(request('GET', { id: attachmentId }, undefined, agentCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(Buffer.from(res.body).toString('utf8'), 'pièce jointe de test');

    res = response();
    await attachmentHandler(request('DELETE', { id: attachmentId }, undefined, adminCookie), res);
    assert.equal(res.statusCode, 200);

    res = response();
    await recordsHandler(request('POST', { kind: 'users' }, {
      id: 'user-forbidden', fullName: 'Interdit', username: 'interdit.test', role: 'agent', salt, passwordHash
    }, agentCookie), res);
    assert.equal(res.statusCode, 403);

    res = response();
    await backupHandler(request('GET', {}, undefined, adminCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.users.length, 2);
    assert.match(res.body.data.users[0].passwordHash, /^[a-f0-9]{64}$/);
    const backup = res.body;

    res = response();
    await backupHandler(request('POST', {}, backup, adminCookie), res);
    assert.equal(res.statusCode, 200, JSON.stringify(res.body));
    assert.equal(res.body.restored.mails, 1);
    const restoredCookie = cookieFrom(res);

    res = response();
    await recordsHandler(request('GET', { kind: 'mails' }, undefined, restoredCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.records.length, 1);

    res = response();
    await resetHandler(request('POST', {}, undefined, restoredCookie), res);
    assert.equal(res.statusCode, 200);

    res = response();
    await configHandler(request('GET', {}, undefined, restoredCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.hasUsers, false);
    assert.equal(res.body.user, null);

    res = response();
    await setupHandler(request('POST', {}, { ...setup, username: 'admin.reset', password: 'NewPassword123!', confirmPassword: 'NewPassword123!' }), res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    const resetCookie = cookieFrom(res);
    res = response();
    await recordsHandler(request('GET', { kind: 'directions' }, undefined, resetCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.records.length, 12, 'Les directions par défaut doivent être restaurées après une réinitialisation.');

    res = response();
    await logoutHandler(request('POST', {}, undefined, resetCookie), res);
    assert.equal(res.statusCode, 200);
    assert.equal(publicUser({ id: 'x' }).passwordHash, undefined);
  } finally {
    await db.close();
  }
});

test('Client cloud : restauration des pièces jointes sans fetch des URL data:', async () => {
  const source = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
  const calls = [];
  const uploads = [];
  class TestFile {
    constructor(parts, name, options = {}) {
      this.parts = parts;
      this.name = name;
      this.type = options.type || '';
      this.size = parts.reduce((total, part) => total + part.size, 0);
    }
  }
  const jsonResponse = payload => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload });
  const context = {
    window: {},
    Headers,
    Blob,
    File: TestFile,
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    fetch: async (path, options = {}) => {
      calls.push({ path, method: options.method || 'GET' });
      if (path === '/api/backup') return jsonResponse({ ok: true });
      if (path === '/api/attachments') {
        uploads.push(options.body);
        return jsonResponse({ attachment: { id: 'file-test' } });
      }
      if (path === '/api/auth/logout') return jsonResponse({ ok: true });
      throw new Error(`Appel inattendu: ${path}`);
    }
  };
  vm.runInNewContext(source, context);
  await context.window.CourriersCloud.importBackup({
    app: 'MairieCourriers',
    version: 1,
    data: {
      users: [], directions: [], services: [], mails: [], meta: [],
      attachments: [
        { mailId: 'mail-1', name: 'base64.txt', type: 'text/plain;charset=utf-8', dataUrl: `data:text/plain;charset=utf-8;base64,${Buffer.from('contenu base64').toString('base64')}` },
        { mailId: 'mail-2', name: 'texte.txt', type: 'text/plain', dataUrl: `data:text/plain,${encodeURIComponent('contenu texte')}` }
      ]
    }
  });
  assert.deepEqual(calls, [
    { path: '/api/backup', method: 'POST' },
    { path: '/api/attachments', method: 'POST' },
    { path: '/api/attachments', method: 'POST' },
    { path: '/api/auth/logout', method: 'POST' }
  ]);
  assert.equal(uploads[0].name, 'base64.txt');
  assert.equal(await uploads[0].parts[0].text(), 'contenu base64');
  assert.equal(uploads[1].name, 'texte.txt');
  assert.equal(await uploads[1].parts[0].text(), 'contenu texte');
});
