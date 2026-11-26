import { deleteBlob } from '../_lib/blob.js';
import { ensureSchema, getSql, listRecords } from '../_lib/db.js';
import { createSession, requireAdmin, sessionCookie } from '../_lib/auth.js';
import { HttpError, errorResponse, readJson, requireClientHeader, requireMethod, send } from '../_lib/http.js';

function serializeUser(row) {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    active: row.active,
    salt: row.salt,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export default async function handler(req, res) {
  try {
    requireMethod(req, ['GET', 'POST']);
    const admin = await requireAdmin(req);
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const [users, directions, services, mails, meta, attachments] = await Promise.all([
        sql`SELECT * FROM app_users ORDER BY created_at ASC`,
        listRecords('directions'),
        listRecords('services'),
        listRecords('mails'),
        listRecords('meta'),
        sql`SELECT id, mail_id, name, mime_type, size, added_at, added_by FROM attachments ORDER BY added_at ASC`
      ]);
      return send(res, 200, {
        app: 'MairieCourriers',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          users: users.map(serializeUser),
          directions,
          services,
          mails,
          meta,
          attachments: attachments.map(row => ({ id: row.id, mailId: row.mail_id, name: row.name, type: row.mime_type, size: row.size, addedAt: row.added_at, addedBy: row.added_by }))
        }
      });
    }

    requireClientHeader(req);
    const backup = readJson(req);
    const data = backup?.data;
    if (backup?.app !== 'MairieCourriers' || backup?.version !== 1 || !data) throw new HttpError(400, 'Sauvegarde invalide.');
    for (const key of ['users', 'directions', 'services', 'mails', 'meta']) {
      if (!Array.isArray(data[key])) throw new HttpError(400, `Le contenu « ${key} » est incomplet.`);
    }
    if (data.users.length > 500 || data.mails.length > 100000) throw new HttpError(400, 'La sauvegarde dépasse les limites autorisées.');
    const currentAdmin = data.users.find(user => user.id === admin.id && user.active !== false);
    if (!currentAdmin) throw new HttpError(400, 'La sauvegarde doit contenir le compte administrateur actuellement connecté et actif.');

    for (const user of data.users) {
      if (!/^[a-f0-9]{32}$/.test(user.salt || '') || !/^[a-f0-9]{64}$/.test(user.passwordHash || '')) {
        throw new HttpError(400, 'Un compte de la sauvegarde est invalide.');
      }
    }
    const groups = [
      ['directions', data.directions],
      ['services', data.services],
      ['mails', data.mails],
      ['meta', data.meta]
    ];
    for (const [kind, records] of groups) {
      for (const record of records) {
        const recordId = kind === 'meta' ? (record.id || record.key || 'settings') : record.id;
        if (!recordId) throw new HttpError(400, `Un identifiant est absent dans « ${kind} ».`);
      }
    }

    const oldFiles = await sql`SELECT blob_url FROM attachments`;
    const queries = [
      sql`DELETE FROM app_sessions`,
      sql`DELETE FROM attachments`,
      sql`DELETE FROM app_records`,
      sql`DELETE FROM mail_counters`,
      sql`DELETE FROM app_users`
    ];
    for (const user of data.users) {
      queries.push(sql`
        INSERT INTO app_users (id, username, full_name, role, active, password_hash, salt, created_at, updated_at)
        VALUES (${user.id}, ${user.username}, ${user.fullName}, ${user.role === 'admin' ? 'admin' : 'agent'}, ${user.active !== false}, ${user.passwordHash}, ${user.salt}, ${user.createdAt}, ${user.updatedAt || user.createdAt})
      `);
    }
    for (const [kind, records] of groups) {
      for (const record of records) {
        const recordId = kind === 'meta' ? (record.id || record.key || 'settings') : record.id;
        queries.push(sql`INSERT INTO app_records (kind, id, data) VALUES (${kind}, ${recordId}, ${JSON.stringify(record)}::jsonb)`);
      }
    }
    await sql.transaction(queries);
    for (const file of oldFiles) await deleteBlob(file.blob_url).catch(() => {});
    const token = await createSession(admin.id);
    res.setHeader('Set-Cookie', sessionCookie(token, req));
    return send(res, 200, { ok: true, restored: { mails: data.mails.length, users: data.users.length }, administratorId: admin.id });
  } catch (error) {
    return errorResponse(res, error);
  }
}
