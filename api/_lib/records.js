import { getSql } from './db.js';
import { canDeleteMail, canEditMail, canReadMail, publicUser } from './auth.js';
import { HttpError, cleanText, idValue } from './http.js';

export const RECORD_KINDS = ['mails', 'directions', 'services', 'users', 'meta'];
const TYPE_CODES = { incoming: 'A', outgoing: 'D', internal: 'I' };

export function recordKind(value) {
  const kind = String(value || '');
  if (!RECORD_KINDS.includes(kind)) throw new HttpError(404, 'Ressource inconnue.');
  return kind;
}

export async function listUsers() {
  const rows = await getSql()`SELECT * FROM app_users ORDER BY created_at ASC`;
  return rows.map(publicUser);
}

export async function getUserRecord(id) {
  const rows = await getSql()`SELECT * FROM app_users WHERE id = ${id} LIMIT 1`;
  return rows[0] ? publicUser(rows[0]) : null;
}

function validatePasswordFields(data) {
  if (!/^[a-f0-9]{32}$/.test(data.salt || '') || !/^[a-f0-9]{64}$/.test(data.passwordHash || '')) {
    throw new HttpError(400, 'Les informations de sécurité du compte sont invalides.');
  }
}

async function ensureUniqueUsername(sql, username, exceptId) {
  const rows = exceptId
    ? await sql`SELECT id FROM app_users WHERE username = ${username} AND id <> ${exceptId} LIMIT 1`
    : await sql`SELECT id FROM app_users WHERE username = ${username} LIMIT 1`;
  if (rows.length) throw new HttpError(409, 'Ce nom d’utilisateur est déjà utilisé.');
}

async function protectLastAdministrator(sql, user, data) {
  const demoted = user.role === 'admin' && (data.role !== 'admin' || data.active === false);
  if (!demoted) return;
  const rows = await sql`SELECT id FROM app_users WHERE role = 'admin' AND active = true AND id <> ${user.id} LIMIT 1`;
  if (!rows.length) throw new HttpError(409, 'Le dernier administrateur actif ne peut pas être désactivé ou rétrogradé.');
}

export async function createUser(data, adminId) {
  const sql = getSql();
  const id = idValue(data.id);
  const username = cleanText(data.username, 50).toLowerCase();
  const fullName = cleanText(data.fullName, 100);
  const role = data.role === 'admin' ? 'admin' : 'agent';
  const active = data.active !== false;
  if (!/^[a-z0-9_.-]{3,50}$/.test(username)) throw new HttpError(400, 'Nom d’utilisateur invalide.');
  if (!fullName) throw new HttpError(400, 'Le nom complet est requis.');
  validatePasswordFields(data);
  await ensureUniqueUsername(sql, username);
  const now = new Date().toISOString();
  await sql`
    INSERT INTO app_users (id, username, full_name, role, active, password_hash, salt, created_at, updated_at)
    VALUES (${id}, ${username}, ${fullName}, ${role}, ${active}, ${data.passwordHash}, ${data.salt}, ${cleanText(data.createdAt, 40) || now}, ${now})
  `;
  return getUserRecord(id);
}

export async function updateUser(id, data, admin) {
  const sql = getSql();
  const rows = await sql`SELECT * FROM app_users WHERE id = ${id} LIMIT 1`;
  const user = rows[0];
  if (!user) throw new HttpError(404, 'Compte introuvable.');
  const next = {
    username: cleanText(data.username ?? user.username, 50).toLowerCase(),
    fullName: cleanText(data.fullName ?? user.full_name, 100),
    role: data.role === 'admin' ? 'admin' : 'agent',
    active: data.active !== false,
    passwordHash: data.passwordHash || user.password_hash,
    salt: data.salt || user.salt
  };
  if (!/^[a-z0-9_.-]{3,50}$/.test(next.username)) throw new HttpError(400, 'Nom d’utilisateur invalide.');
  if (!next.fullName) throw new HttpError(400, 'Le nom complet est requis.');
  validatePasswordFields(next);
  await ensureUniqueUsername(sql, next.username, id);
  await protectLastAdministrator(sql, user, next);
  if (admin.id === id && (!next.active || next.role !== 'admin')) {
    throw new HttpError(409, 'Vous ne pouvez pas retirer vos propres droits administrateur.');
  }
  const now = new Date().toISOString();
  await sql`
    UPDATE app_users SET username = ${next.username}, full_name = ${next.fullName}, role = ${next.role}, active = ${next.active},
      password_hash = ${next.passwordHash}, salt = ${next.salt}, updated_at = ${now}
    WHERE id = ${id}
  `;
  return getUserRecord(id);
}

export async function allocateReference(sql, type) {
  if (!TYPE_CODES[type]) throw new HttpError(400, 'Type de courrier invalide.');
  const year = new Date().getFullYear();
  const prefix = `${year}/${TYPE_CODES[type]}`;
  const rows = await sql`
    WITH locked AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(20261126)
    ),
    existing_counter AS (
      SELECT counter.value
      FROM mail_counters counter
      CROSS JOIN locked
      WHERE counter.year = ${year} AND counter.type = ${type}
    ),
    existing_mails AS (
      SELECT COALESCE(MAX(
        CASE
          WHEN mail_record.data->>'reference' LIKE ${`${prefix}%`}
            AND substr(mail_record.data->>'reference', ${prefix.length + 1}) ~ '^[0-9]+$'
          THEN substr(mail_record.data->>'reference', ${prefix.length + 1})::integer
          ELSE 0
        END
      ), 0)::integer AS value
      FROM app_records mail_record
      CROSS JOIN locked
      WHERE mail_record.kind = 'mails'
    ),
    next_counter AS (
      SELECT GREATEST(
        COALESCE((SELECT value FROM existing_counter), 0),
        (SELECT value FROM existing_mails)
      ) + 1 AS value
    ),
    updated_counter AS (
      INSERT INTO mail_counters (year, type, value)
      SELECT ${year}, ${type}, value FROM next_counter
      ON CONFLICT (year, type) DO UPDATE SET value = EXCLUDED.value
      RETURNING value
    )
    SELECT value FROM updated_counter
  `;
  const value = rows[0]?.value;
  if (!Number.isInteger(value)) throw new Error('Le compteur de référence n’a pas pu être calculé.');
  return { reference: `${prefix}${String(value).padStart(6, '0')}`, number: value };
}

export function filterReadableRecords(kind, records, user) {
  if (kind !== 'mails' || user.role === 'admin') return records;
  return records.filter(record => canReadMail(user, record));
}

export function assertReadPermission(kind, record, user) {
  if (!record) throw new HttpError(404, 'Élément introuvable.');
  if (kind === 'mails' && !canReadMail(user, record)) throw new HttpError(403, 'Vous n’êtes pas autorisé à consulter ce courrier.');
}

export function assertWritePermission(kind, existing, user) {
  if (kind === 'mails') {
    if (!existing) return;
    if (!canEditMail(user, existing)) throw new HttpError(403, 'Vous n’êtes pas autorisé à modifier ce courrier.');
    return;
  }
  if (user.role !== 'admin') throw new HttpError(403, 'Action réservée à l’administrateur.');
}

export function assertDeletePermission(kind, existing, user) {
  if (!existing) throw new HttpError(404, 'Élément introuvable.');
  if (kind === 'mails') {
    if (!canDeleteMail(user, existing)) throw new HttpError(403, 'Vous n’êtes pas autorisé à supprimer ce courrier.');
    return;
  }
  if (user.role !== 'admin') throw new HttpError(403, 'Action réservée à l’administrateur.');
  if (kind === 'meta') throw new HttpError(403, 'Les paramètres généraux ne peuvent pas être supprimés.');
  if (kind === 'users') throw new HttpError(403, 'Les comptes se désactivent mais ne se suppriment pas.');
}
