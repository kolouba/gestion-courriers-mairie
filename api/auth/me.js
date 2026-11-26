import { getSessionUser, publicUser } from '../_lib/auth.js';
import { errorResponse, send } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    const user = await getSessionUser(req);
    return send(res, 200, { user: publicUser(user) });
  } catch (error) {
    return errorResponse(res, error);
  }
}
