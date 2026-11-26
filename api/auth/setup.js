import { createSession, publicUser, sessionCookie, setupAdministrator } from '../_lib/auth.js';
import { errorResponse, readJson, requireClientHeader, requireMethod, send } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireMethod(req, ['POST']);
    requireClientHeader(req);
    const user = await setupAdministrator(readJson(req));
    const token = await createSession(user.id);
    res.setHeader('Set-Cookie', sessionCookie(token, req));
    return send(res, 201, { user: publicUser(user) });
  } catch (error) {
    return errorResponse(res, error);
  }
}
