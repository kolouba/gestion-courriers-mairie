import { randomBytes } from 'node:crypto';
import { deleteRecord, getRecord, getSql, listRecords, putRecord } from '../../_lib/db.js';
import { requireAdmin, requireUser } from '../../_lib/auth.js';
import { HttpError, errorResponse, idValue, readJson, requireClientHeader, requireMethod, send } from '../../_lib/http.js';
import {
  allocateReference,
  assertWritePermission,
  createUser,
  filterReadableRecords,
  getUserRecord,
  listUsers,
  recordKind
} from '../../_lib/records.js';

export default async function handler(req, res) {
  try {
    const kind = recordKind(req.query.kind);
    requireMethod(req, ['GET', 'POST']);
    const user = await requireUser(req);
    if (req.method === 'GET') {
      const records = kind === 'users' ? await listUsers() : filterReadableRecords(kind, await listRecords(kind), user);
      return send(res, 200, { records });
    }

    requireClientHeader(req);
    const data = readJson(req);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Données invalides.');
    const id = data.id ? idValue(data.id) : `${kind.slice(0, -1)}-${randomBytes(12).toString('hex')}`;
    assertWritePermission(kind, null, user);

    if (kind === 'users') return send(res, 201, { record: await createUser({ ...data, id }, user) });
    if (kind === 'meta') {
      if (id !== 'settings' || data.key !== 'settings' || !data.value || typeof data.value !== 'object') throw new HttpError(400, 'Paramètres invalides.');
      return send(res, 201, { record: await putRecord(kind, id, { key: 'settings', value: { ...data.value, updatedAt: new Date().toISOString() } }) });
    }

    if (kind === 'mails') {
      const type = String(data.type || '');
      if (!['incoming', 'outgoing', 'internal'].includes(type)) throw new HttpError(400, 'Type de courrier invalide.');
      if (!String(data.object || '').trim()) throw new HttpError(400, 'L’objet du courrier est requis.');
      const reference = await allocateReference(getSql(), type);
      const now = new Date().toISOString();
      const record = {
        ...data,
        id,
        type,
        reference: reference.reference,
        number: reference.number,
        createdAt: now,
        updatedAt: now,
        createdBy: user.id,
        createdByName: user.full_name
      };
      return send(res, 201, { record: await putRecord(kind, id, record) });
    }

    if (kind === 'directions' && !String(data.name || '').trim()) throw new HttpError(400, 'Le libellé est requis.');
    if (kind === 'services' && !String(data.name || '').trim()) throw new HttpError(400, 'Le libellé est requis.');
    return send(res, 201, { record: await putRecord(kind, id, { ...data, id }) });
  } catch (error) {
    return errorResponse(res, error);
  }
}
