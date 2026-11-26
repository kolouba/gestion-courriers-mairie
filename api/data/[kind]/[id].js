import { deleteBlob } from '../../_lib/blob.js';
import { deleteRecord, getRecord, getSql, putRecord } from '../../_lib/db.js';
import { requireUser } from '../../_lib/auth.js';
import { HttpError, errorResponse, idValue, readJson, requireClientHeader, requireMethod, send } from '../../_lib/http.js';
import {
  assertDeletePermission,
  assertReadPermission,
  assertWritePermission,
  getUserRecord,
  recordKind,
  updateUser
} from '../../_lib/records.js';

async function ensureNotReferenced(kind, id) {
  if (kind === 'directions') {
    const rows = await getSql()`SELECT id FROM app_records WHERE kind = 'mails' AND (data->>'directionId') = ${id} LIMIT 1`;
    if (rows.length) throw new HttpError(409, 'Cette direction est utilisée par au moins un courrier.');
    const services = await getSql()`SELECT id FROM app_records WHERE kind = 'services' AND (data->>'directionId') = ${id} LIMIT 1`;
    if (services.length) throw new HttpError(409, 'Cette direction contient encore des services.');
  }
  if (kind === 'services') {
    const rows = await getSql()`SELECT id FROM app_records WHERE kind = 'mails' AND (data->>'serviceId') = ${id} LIMIT 1`;
    if (rows.length) throw new HttpError(409, 'Ce service est utilisé par au moins un courrier.');
  }
}

export default async function handler(req, res) {
  try {
    const kind = recordKind(req.query.kind);
    const id = idValue(req.query.id);
    requireMethod(req, ['GET', 'PUT', 'DELETE']);
    const user = await requireUser(req);

    if (req.method === 'GET') {
      if (kind === 'users') {
        const record = await getUserRecord(id);
        assertReadPermission(kind, record, user);
        return send(res, 200, { record });
      }
      const record = await getRecord(kind, id);
      assertReadPermission(kind, record, user);
      return send(res, 200, { record });
    }

    requireClientHeader(req);
    const existing = kind === 'users' ? await getUserRecord(id) : await getRecord(kind, id);
    assertWritePermission(kind, existing, user);

    if (req.method === 'PUT') {
      const data = readJson(req);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Données invalides.');
      if (kind === 'users') return send(res, 200, { record: await updateUser(id, data, user) });
      if (kind === 'meta') {
        if (id !== 'settings' || data.key !== 'settings' || !data.value || typeof data.value !== 'object') throw new HttpError(400, 'Paramètres invalides.');
        return send(res, 200, { record: await putRecord(kind, id, { key: 'settings', value: { ...data.value, updatedAt: new Date().toISOString() } }) });
      }
      if (kind === 'mails') {
        const immutable = ['id', 'type', 'reference', 'number', 'createdAt', 'createdBy', 'createdByName'];
        for (const key of immutable) delete data[key];
        if (data.status && !['new', 'processing', 'assigned', 'draft', 'archived'].includes(data.status)) throw new HttpError(400, 'Statut invalide.');
        const record = { ...existing, ...data, id, updatedAt: new Date().toISOString() };
        return send(res, 200, { record: await putRecord(kind, id, record) });
      }
      if (!String(data.name ?? existing.name ?? '').trim()) throw new HttpError(400, 'Le libellé est requis.');
      return send(res, 200, { record: await putRecord(kind, id, { ...existing, ...data, id, updatedAt: new Date().toISOString() }) });
    }

    assertDeletePermission(kind, existing, user);
    if (kind === 'directions' || kind === 'services') await ensureNotReferenced(kind, id);
    if (kind === 'mails') {
      const sql = getSql();
      const files = await sql`SELECT id, blob_url FROM attachments WHERE mail_id = ${id}`;
      await sql.transaction(async tx => {
        await tx`DELETE FROM attachments WHERE mail_id = ${id}`;
        await tx`DELETE FROM app_records WHERE kind = 'mails' AND id = ${id}`;
      });
      for (const file of files) await deleteBlob(file.blob_url).catch(() => {});
      return send(res, 200, { ok: true });
    }
    await deleteRecord(kind, id);
    return send(res, 200, { ok: true });
  } catch (error) {
    return errorResponse(res, error);
  }
}
