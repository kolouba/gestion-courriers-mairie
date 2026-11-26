import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import { ensureSchema, getSql } from './db.js';
import { HttpError, cleanText, parseCookies } from './http.js';

export const SESSION_COOKIE = 'courriers_session';
export const SESSION_DAYS = 7;
const ITERATIONS = 120000;
const DUMMY_SALT = '00000000000000000000000000000000';
const DUMMY_HASH = pbkdf2Sync('not-a-real-password', DUMMY_SALT, ITERATIONS, 32, 'sha256').toString('hex');

export function hashPassword(password, saltHex) {
  return pbkdf2Sync(String(password), Buffer.from(String(saltHex), 'hex'), ITERATIONS, 32, 'sha256').toString('hex');
}

export function randomSalt() {
  return randomBytes(16).toString('hex');
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role,
    active: user.active,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };
}

function mapUser(row) {
  return row ? {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    active: row.active,
    password_hash: row.password_hash,
    salt: row.salt,
    created_at: row.created_at,
    updated_at: row.updated_at
  } : null;
}

export function validateUsername(username) {
  const value = cleanText(username, 50).toLowerCase();
  if (!/^[a-z0-9_.-]{3,50}$/.test(value)) throw new HttpError(400, 'Le nom d’utilisateur doit contenir 3 à 50 caractères autorisés.');
  return value;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8 || value.length > 200) throw new HttpError(400, 'Le mot de passe doit contenir entre 8 et 200 caractères.');
  return value;
}

export async function findUserByUsername(username) {
  await ensureSchema();
  const rows = await getSql()`SELECT * FROM app_users WHERE username = ${username.toLowerCase()} LIMIT 1`;
  return mapUser(rows[0]);
}

export async function findUserById(id) {
  await ensureSchema();
  const rows = await getSql()`SELECT * FROM app_users WHERE id = ${id} LIMIT 1`;
  return mapUser(rows[0]);
}

export async function createSession(userId) {
  await ensureSchema();
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await getSql()`INSERT INTO app_sessions (token_hash, user_id, expires_at) VALUES (${tokenHash}, ${userId}, ${expiresAt})`;
  return token;
}

export function sessionCookie(token, req) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookie(req) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}

export async function destroySession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  await getSql()`DELETE FROM app_sessions WHERE token_hash = ${tokenHash}`;
}

export async function getSessionUser(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  await ensureSchema();
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const rows = await getSql()`
    SELECT u.* FROM app_sessions s
    JOIN app_users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > now() AND u.active = true
    LIMIT 1
  `;
  return mapUser(rows[0]);
}

export async function requireUser(req) {
  const user = await getSessionUser(req);
  if (!user) throw new HttpError(401, 'Votre session a expiré. Reconnectez-vous.');
  return user;
}

export async function requireAdmin(req) {
  const user = await requireUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'Action réservée à l’administrateur.');
  return user;
}

export async function authenticate(username, password) {
  const user = await findUserByUsername(username);
  const salt = user?.salt || DUMMY_SALT;
  const expected = user?.password_hash || DUMMY_HASH;
  const actual = hashPassword(String(password || ''), salt);
  const valid = timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
  return valid && user?.active ? user : null;
}

export async function setupAdministrator(data) {
  await ensureSchema();
  const fullName = cleanText(data.fullName, 100);
  const username = validateUsername(data.username);
  const password = validatePassword(data.password);
  if (!fullName) throw new HttpError(400, 'Le nom de l’administrateur est requis.');
  if (password !== String(data.confirmPassword || '')) throw new HttpError(400, 'Les deux mots de passe ne correspondent pas.');
  const salt = randomSalt();
  const passwordHash = hashPassword(password, salt);
  const now = new Date().toISOString();
  const userId = `user-${randomBytes(12).toString('hex')}`;
  const settings = {
    key: 'settings',
    value: {
      organization: cleanText(data.organization, 120).toUpperCase() || 'MAIRIE',
      city: cleanText(data.city, 100),
      country: 'Côte d’Ivoire',
      updatedAt: now
    }
  };
  const sql = getSql();
  const results = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(4815162342)`,
    sql`
      INSERT INTO app_users (id, username, full_name, role, active, password_hash, salt, created_at, updated_at)
      SELECT ${userId}, ${username}, ${fullName}, 'admin', true, ${passwordHash}, ${salt}, ${now}, ${now}
      WHERE NOT EXISTS (SELECT 1 FROM app_users)
      RETURNING *
    `,
    sql`
      INSERT INTO app_records (kind, id, data, updated_at)
      SELECT 'meta', 'settings', ${JSON.stringify(settings)}::jsonb, ${now}
      WHERE EXISTS (SELECT 1 FROM app_users WHERE id = ${userId})
      ON CONFLICT (kind, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
    `
  ]);
  const rows = results[1];
  if (!rows.length) throw new HttpError(409, 'Un compte administrateur existe déjà.');
  return mapUser(rows[0]);
}

export function canEditMail(user, mail) {
  return user.role === 'admin' || mail.createdBy === user.id || mail.assignedTo === user.id;
}

export function canDeleteMail(user, mail) {
  return user.role === 'admin' || (mail.createdBy === user.id && mail.status !== 'archived');
}

export function canReadMail(user, mail) {
  return user.role === 'admin' || mail.createdBy === user.id || mail.assignedTo === user.id;
}
