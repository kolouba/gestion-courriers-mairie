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
    const queries = [
      sql`DELETE FROM app_sessions`,
      sql`DELETE FROM attachments`,
      sql`DELETE FROM app_records`,
      sql`DELETE FROM mail_counters`,
      sql`DELETE FROM app_users`
    ];
    for (const record of defaultRecords()) {
      queries.push(sql`
        INSERT INTO app_records (kind, id, data)
        VALUES (${record.kind}, ${record.id}, ${JSON.stringify(record.data)}::jsonb)
      `);
    }
    await sql.transaction(queries);
    for (const file of files) await deleteBlob(file.blob_url).catch(() => {});
    return send(res, 200, { ok: true });
  } catch (error) {
    return errorResponse(res, error);
  }
}
