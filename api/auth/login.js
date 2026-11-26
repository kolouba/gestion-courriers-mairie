import { authenticate, createSession, publicUser, sessionCookie } from '../_lib/auth.js';
import { HttpError, errorResponse, readJson, requireClientHeader, requireMethod, send } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireMethod(req, ['POST']);
    requireClientHeader(req);
    const data = readJson(req);
    const user = await authenticate(String(data.username || ''), String(data.password || ''));
    if (!user) throw new HttpError(401, 'Nom d’utilisateur ou mot de passe incorrect, ou compte désactivé.');
    const token = await createSession(user.id);
    res.setHeader('Set-Cookie', sessionCookie(token, req));
    return send(res, 200, { user: publicUser(user) });
  } catch (error) {
    return errorResponse(res, error);
  }
}
