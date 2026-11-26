import { randomBytes } from 'node:crypto';
import { putBlob } from '../_lib/blob.js';
import { ensureSchema, getRecord, getSql } from '../_lib/db.js';
import { canEditMail, requireUser } from '../_lib/auth.js';
import { HttpError, errorResponse, idValue, requireClientHeader, requireMethod, send } from '../_lib/http.js';

export const MAX_CLOUD_FILE_SIZE = 4 * 1024 * 1024;

export default async function handler(req, res) {
  try {
    requireMethod(req, ['GET', 'POST']);
    const user = await requireUser(req);
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const mailId = req.query.mailId ? idValue(req.query.mailId) : null;
      if (mailId) {
        const mail = await getRecord('mails', mailId);
        if (!mail || (user.role !== 'admin' && mail.createdBy !== user.id && mail.assignedTo !== user.id)) throw new HttpError(403, 'Vous n’êtes pas autorisé à consulter ces pièces jointes.');
      }
      let rows = mailId
        ? await sql`SELECT id, mail_id, name, mime_type, size, added_at, added_by FROM attachments WHERE mail_id = ${mailId} ORDER BY added_at ASC`
        : await sql`SELECT id, mail_id, name, mime_type, size, added_at, added_by FROM attachments ORDER BY added_at ASC`;
      if (!mailId && user.role !== 'admin') {
        const mailRows = await sql`SELECT data FROM app_records WHERE kind = 'mails'`;
        const allowed = new Set(mailRows.map(row => row.data).filter(mail => mail.createdBy === user.id || mail.assignedTo === user.id).map(mail => mail.id));
        rows = rows.filter(row => allowed.has(row.mail_id));
      }
      return send(res, 200, { attachments: rows.map(row => ({ id: row.id, mailId: row.mail_id, name: row.name, type: row.mime_type, size: row.size, addedAt: row.added_at, addedBy: row.added_by })) });
    }

    requireClientHeader(req);
    const mailId = idValue(req.headers['x-mail-id']);
    const mail = await getRecord('mails', mailId);
    if (!mail || !canEditMail(user, mail)) throw new HttpError(403, 'Vous n’êtes pas autorisé à ajouter une pièce jointe à ce courrier.');
    let name = String(req.headers['x-file-name'] || '');
    try { name = decodeURIComponent(name); } catch { /* keep the raw value */ }
    name = name.replace(/[\r\n]/g, '').slice(0, 255);
    const type = String(req.headers['x-file-type'] || 'application/octet-stream').slice(0, 150);
    if (!name) throw new HttpError(400, 'Nom de fichier invalide.');
    if (!Buffer.isBuffer(req.body) && typeof req.body !== 'string') throw new HttpError(400, 'Contenu du fichier invalide.');
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body, 'base64');
    if (!buffer.length) throw new HttpError(400, 'Le fichier est vide.');
    if (buffer.length > MAX_CLOUD_FILE_SIZE) throw new HttpError(413, 'Chaque fichier doit faire 4 Mo au maximum sur la version cloud.');
    const totals = await sql`SELECT coalesce(sum(size), 0)::int AS total FROM attachments WHERE mail_id = ${mailId}`;
    if (Number(totals[0].total) + buffer.length > 40 * 1024 * 1024) throw new HttpError(413, 'Le total des pièces jointes ne doit pas dépasser 40 Mo sur la version cloud.');
    const id = `file-${randomBytes(12).toString('hex')}`;
    const safeName = name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120) || 'piece-jointe';
    const blob = await putBlob(`courriers/${mailId}/${id}-${safeName}`, buffer, { access: 'private', addRandomSuffix: true, contentType: type });
    const addedAt = new Date().toISOString();
    await sql`
      INSERT INTO attachments (id, mail_id, name, mime_type, size, blob_url, added_at, added_by)
      VALUES (${id}, ${mailId}, ${name}, ${type}, ${buffer.length}, ${blob.url}, ${addedAt}, ${user.id})
    `;
    return send(res, 201, { attachment: { id, mailId, name, type, size: buffer.length, addedAt, addedBy: user.id } });
  } catch (error) {
    return errorResponse(res, error);
  }
}
