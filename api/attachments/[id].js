import { deleteBlob, getBlob } from '../_lib/blob.js';
import { ensureSchema, getRecord, getSql } from '../_lib/db.js';
import { canEditMail, requireUser } from '../_lib/auth.js';
import { HttpError, errorResponse, idValue, requireClientHeader, requireMethod } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireMethod(req, ['GET', 'DELETE']);
    const user = await requireUser(req);
    await ensureSchema();
    const id = idValue(req.query.id);
    const sql = getSql();
    const rows = await sql`SELECT * FROM attachments WHERE id = ${id} LIMIT 1`;
    const file = rows[0];
    if (!file) throw new HttpError(404, 'Pièce jointe introuvable.');
    const mail = await getRecord('mails', file.mail_id);
    const readable = mail && (user.role === 'admin' || mail.createdBy === user.id || mail.assignedTo === user.id);
    if (!readable) throw new HttpError(403, 'Vous n’êtes pas autorisé à consulter cette pièce jointe.');

    if (req.method === 'DELETE') {
      requireClientHeader(req);
      if (!canEditMail(user, mail)) throw new HttpError(403, 'Vous n’êtes pas autorisé à supprimer cette pièce jointe.');
      await sql`DELETE FROM attachments WHERE id = ${id}`;
      await deleteBlob(file.blob_url).catch(() => {});
      res.status(200);
      return res.json({ ok: true });
    }

    const stored = await getBlob(file.blob_url);
    if (!stored) throw new HttpError(404, 'Le fichier cloud est introuvable.');
    const buffer = stored.buffer;
    const safeName = file.name.replace(/[\r\n"]/g, '_');
    const inline = /^(image\/(png|jpeg|gif|webp)|application\/pdf|text\/plain)/i.test(file.mime_type);
    res.status(200);
    res.setHeader('Content-Type', file.mime_type);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(safeName)}`);
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', 'sandbox; default-src \'none\'');
    return res.send(buffer);
  } catch (error) {
    return errorResponse(res, error);
  }
}
