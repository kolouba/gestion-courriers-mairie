import { deleteBlob } from '../_lib/blob.js';
import { ensureSchema, getSql } from '../_lib/db.js';
import { defaultRecords } from '../_lib/schema.js';
import { requireAdmin } from '../_lib/auth.js';
import { errorResponse, requireClientHeader, requireMethod, send } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireMethod(req, ['POST']);
    await requireAdmin(req);
    requireClientHeader(req);
    await ensureSchema();
    const sql = getSql();
    const files = await sql`SELECT blob_url FROM attachments`;
    await sql.transaction(async tx => {
      await tx`DELETE FROM app_sessions`;
      await tx`DELETE FROM attachments`;
      await tx`DELETE FROM app_records`;
      await tx`DELETE FROM mail_counters`;
      await tx`DELETE FROM app_users`;
      for (const record of defaultRecords()) {
        await tx`
          INSERT INTO app_records (kind, id, data)
          VALUES (${record.kind}, ${record.id}, ${JSON.stringify(record.data)}::jsonb)
        `;
      }
    });
    for (const file of files) await deleteBlob(file.blob_url).catch(() => {});
    return send(res, 200, { ok: true });
  } catch (error) {
    return errorResponse(res, error);
  }
}
