import { neon } from '@neondatabase/serverless';
import { SCHEMA_STATEMENTS, defaultRecords } from './schema.js';

let sqlClient;
let schemaPromise;

export function setSqlClientForTests(client) {
  sqlClient = client;
  schemaPromise = null;
}

export function getSql() {
  if (sqlClient) return sqlClient;
  const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('POSTGRES_URL n’est pas configurée.');
  sqlClient = neon(url);
  return sqlClient;
}

export async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = getSql();
      for (const statement of SCHEMA_STATEMENTS) await sql.unsafe(statement);
      for (const record of defaultRecords()) {
        await sql`
          INSERT INTO app_records (kind, id, data)
          VALUES (${record.kind}, ${record.id}, ${JSON.stringify(record.data)}::jsonb)
          ON CONFLICT (kind, id) DO NOTHING
        `;
      }
    })().catch(error => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

export async function listRecords(kind) {
  await ensureSchema();
  const rows = await getSql()`SELECT data FROM app_records WHERE kind = ${kind} ORDER BY created_at ASC`;
  return rows.map(row => row.data);
}

export async function getRecord(kind, id) {
  await ensureSchema();
  const rows = await getSql()`SELECT data FROM app_records WHERE kind = ${kind} AND id = ${id} LIMIT 1`;
  return rows[0]?.data || null;
}

export async function putRecord(kind, id, data) {
  await ensureSchema();
  const now = new Date().toISOString();
  const rows = await getSql()`
    INSERT INTO app_records (kind, id, data, updated_at)
    VALUES (${kind}, ${id}, ${JSON.stringify(data)}::jsonb, ${now})
    ON CONFLICT (kind, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
    RETURNING data
  `;
  return rows[0].data;
}

export async function deleteRecord(kind, id) {
  await ensureSchema();
  const rows = await getSql()`DELETE FROM app_records WHERE kind = ${kind} AND id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function replaceRecords(records) {
  await ensureSchema();
  const sql = getSql();
  await sql.transaction(async tx => {
    await tx`DELETE FROM attachments`;
    await tx`DELETE FROM app_records`;
    await tx`DELETE FROM mail_counters`;
    for (const record of records) {
      await tx`
        INSERT INTO app_records (kind, id, data)
        VALUES (${record.kind}, ${record.id}, ${JSON.stringify(record.data)}::jsonb)
      `;
    }
  });
}
