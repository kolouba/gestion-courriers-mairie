import { ensureSchema, getSql } from './_lib/db.js';
import { getSessionUser, publicUser } from './_lib/auth.js';
import { errorResponse, send } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    await ensureSchema();
    const rows = await getSql()`SELECT count(*)::int AS count FROM app_users`;
    const user = await getSessionUser(req);
    return send(res, 200, { cloud: true, version: '2.0.0', hasUsers: rows[0].count > 0, user: publicUser(user) });
  } catch (error) {
    return errorResponse(res, error);
  }
}
