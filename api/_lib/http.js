export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function send(res, status, data, headers = {}) {
  res.status(status);
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.json(data);
}

export function readJson(req) {
  if (req.body == null) return {};
  if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body !== 'string') throw new HttpError(400, 'Corps de requête invalide.');
  try {
    return JSON.parse(req.body);
  } catch {
    throw new HttpError(400, 'JSON invalide.');
  }
}

export function requireMethod(req, methods) {
  if (!methods.includes(req.method)) throw new HttpError(405, 'Méthode non autorisée.');
}

export function requireClientHeader(req) {
  if (req.headers['x-courriers-client'] !== '1') {
    throw new HttpError(403, 'Requête refusée. Rechargez la page puis réessayez.');
  }
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  return Object.fromEntries(header.split(';').map(part => {
    const index = part.indexOf('=');
    if (index < 0) return ['', ''];
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }).filter(([key]) => key));
}

export function cleanText(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

export function idValue(value) {
  const id = cleanText(value, 100);
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new HttpError(400, 'Identifiant invalide.');
  return id;
}

export function errorResponse(res, error) {
  const status = error instanceof HttpError ? error.status : 500;
  if (status >= 500) console.error(error);
  return send(res, status, { error: status >= 500 ? 'Une erreur interne est survenue.' : error.message });
}
