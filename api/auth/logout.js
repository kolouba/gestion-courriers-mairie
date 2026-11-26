import { clearSessionCookie, destroySession } from '../_lib/auth.js';
import { errorResponse, requireClientHeader, requireMethod, send } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireMethod(req, ['POST']);
    requireClientHeader(req);
    await destroySession(req);
    res.setHeader('Set-Cookie', clearSessionCookie(req));
    return send(res, 200, { ok: true });
  } catch (error) {
    return errorResponse(res, error);
  }
}
