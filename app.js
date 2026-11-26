'use strict';

const APP_NAME = 'Gestion des courriers';
const APP_VERSION = '2.0.1';
const DB_NAME = 'MairieCourriersDB';
const DB_VERSION = 1;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_ATTACHMENTS = 50 * 1024 * 1024;
const MAX_CLOUD_FILE_SIZE = 4 * 1024 * 1024;
const MAX_CLOUD_TOTAL_ATTACHMENTS = 40 * 1024 * 1024;
const cloudClient = () => window.CourriersCloud;
const isCloud = () => Boolean(window.CourriersCloud?.enabled);
const attachmentLimitHint = () => isCloud() ? 'PDF, images ou documents · 4 Mo par fichier, 40 Mo au total.' : 'PDF, images ou documents · 10 Mo par fichier, 50 Mo au total.';

const ICONS = {
  mail: '<path d="M3 5.5h18v13H3z"/><path d="m3 6 9 7 9-7"/>',
  inbox: '<path d="M4 4h16v16H4z"/><path d="M4 13h4l2 3h4l2-3h4"/>',
  send: '<path d="m21 3-7 18-4-7-7-4z"/><path d="m10 14 11-11"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19 13 2 1-2 3-2-1a7 7 0 0 1-2 1l-.3 2h-4L10.4 17a7 7 0 0 1-2-1l-2 1-2-3 2-1a7 7 0 0 1 0-2l-2-1 2-3 2 1a7 7 0 0 1 2-1l.3-2h4l.3 2a7 7 0 0 1 2 1l2-1 2 3-2 1a7 7 0 0 1 0 2Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  folder: '<path d="M3 6h7l2 2h9v11H3z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="m16 3 5 5L8 21H3v-5z"/><path d="m14 5 5 5"/>',
  trash: '<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  archive: '<path d="M4 7h16v14H4z"/><path d="M3 3h18v4H3zM9 11h6"/>',
  restore: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 20h16"/>',
  paperclip: '<path d="m21 11-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.3-8.3"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6zM18 12h.01"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  logout: '<path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8a7 7 0 0 1 11.6-2L20 8M4 16l2.3 2A7 7 0 0 0 18 16"/>',
  save: '<path d="M4 3h13l3 3v15H4z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  file: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 12h6M9 16h6"/>',
  building: '<path d="M4 21V6l8-3 8 3v15M2 21h20M8 8h1M15 8h1M8 12h1M15 12h1M8 16h1M15 16h1M10 21v-5h4v5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
  alert: '<path d="m12 3 10 18H2z"/><path d="M12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  filter: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
  wifiOff: '<path d="m3 3 18 18M8.5 8.5A12 12 0 0 1 21 9M3 9a12 12 0 0 1 3.2-2.1M6 13a9 9 0 0 1 6-2c1 0 2 .2 2.9.5M9 17a4 4 0 0 1 6 0M12 21h.01"/>'
};

const DEFAULT_DIRECTIONS = [
  'DIRECTION DES AFFAIRES ADMINISTRATIVES ET DES RESSOURCES',
  "DIRECTION DES AFFAIRES JURIDIQUES ET DU CONTENTIEUX",
  "DIRECTION DES AFFAIRES SOCIALES, CULTURELLES, SPORTIVES",
  'DIRECTION DES RESSOURCES HUMAINES',
  'DIRECTION DES FINANCIERES ET COMPTABLES',
  'DIRECTION DES SERVICES SOCIO-CULTURELS ET DE LA PROMOTION',
  'POLICE MUNICIPALE',
  'REGIE MUNICIPALE',
  'SECRETARIAT GENERAL',
  'SERVICES ADMINISTRATIFS',
  'SERVICES SOCIOCULTURELS ET DE LA PROMOTION HUMAINE',
  'SERVICES TECHNIQUES ET MOYENS GENERAUX'
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const uid = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
const nowISO = () => new Date().toISOString();
const todayISO = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};
const currentTime = () => new Date().toTimeString().slice(0, 5);
const parseDate = (value) => value ? new Date(`${value}T12:00:00`) : null;
const formatDate = (value) => {
  if (!value) return '—';
  const date = parseDate(String(value).slice(0, 10));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const formatBytes = (bytes) => {
  if (!bytes) return '0 Ko';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
};
const initials = (name) => String(name || 'U').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.file}</svg>`;
const optionTags = (items, selected = '', idKey = 'id', labelKey = 'name', placeholder = '') => `${placeholder ? `<option value="">${esc(placeholder)}</option>` : ''}${items.map(item => `<option value="${esc(item[idKey])}" ${String(item[idKey]) === String(selected) ? 'selected' : ''}>${esc(item[labelKey])}</option>`).join('')}`;
const statusLabel = (status) => ({ new: 'À traiter', processing: 'En traitement', assigned: 'En cours', draft: 'Brouillon', archived: 'Archivé' }[status] || status);
const statusClass = (status) => ({ new: 'new', processing: 'processing', assigned: 'assigned', draft: 'draft', archived: 'archived' }[status] || 'draft');
const typeLabel = (type) => ({ incoming: 'Courrier arrivé', outgoing: 'Courrier départ', internal: 'Courrier interne' }[type] || 'Courrier');
const typeCode = (type) => ({ incoming: 'A', outgoing: 'D', internal: 'I' }[type] || 'C');

let dbPromise;
let settingsRenderSequence = 0;
let viewRenderQueue = Promise.resolve();
let state = {
  user: null,
  view: 'dashboard',
  settings: null,
  settingsTab: 'directions',
  selectedDirection: null,
  incoming: { search: '', status: 'all', sort: 'newest', page: 1, pageSize: 8, selected: new Set() },
  outgoing: { search: '', tab: 'progress', sort: 'newest', page: 1, pageSize: 8, selected: new Set() },
  internal: { search: '', status: 'all', sort: 'newest', page: 1, pageSize: 8, selected: new Set() },
  objectUrls: []
};

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erreur de base de données'));
  });
}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB n’est pas disponible dans ce navigateur.'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('users')) {
        const store = db.createObjectStore('users', { keyPath: 'id' });
        store.createIndex('username', 'username', { unique: true });
      }
      if (!db.objectStoreNames.contains('directions')) db.createObjectStore('directions', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('services')) db.createObjectStore('services', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('mails')) {
        const store = db.createObjectStore('mails', { keyPath: 'id' });
        store.createIndex('type', 'type');
        store.createIndex('status', 'status');
        store.createIndex('reference', 'reference', { unique: true });
        store.createIndex('createdAt', 'createdAt');
        store.createIndex('assignedTo', 'assignedTo');
      }
      if (!db.objectStoreNames.contains('attachments')) {
        const store = db.createObjectStore('attachments', { keyPath: 'id' });
        store.createIndex('mailId', 'mailId');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Impossible d’ouvrir la base locale.'));
    request.onblocked = () => reject(new Error('La base locale est ouverte dans un autre onglet. Fermez les autres onglets puis réessayez.'));
  });
  return dbPromise;
}

async function localGetAll(storeName) {
  const db = await openDB();
  return requestResult(db.transaction(storeName, 'readonly').objectStore(storeName).getAll());
}
async function localGetOne(storeName, id) {
  const db = await openDB();
  return requestResult(db.transaction(storeName, 'readonly').objectStore(storeName).get(id));
}
async function localPutOne(storeName, value) {
  const db = await openDB();
  return requestResult(db.transaction(storeName, 'readwrite').objectStore(storeName).put(value));
}
async function localDeleteOne(storeName, id) {
  const db = await openDB();
  return requestResult(db.transaction(storeName, 'readwrite').objectStore(storeName).delete(id));
}
async function replaceLocalRecords(storeName, records) {
  if (storeName === 'attachments') return;
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  store.clear();
  records.forEach(record => store.put(record));
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}
function cloudUnavailable(error) {
  if (error?.status === 0 || !navigator.onLine) {
    throw new Error('Connexion au cloud indisponible. Les données locales restent consultables ; reconnectez-vous pour enregistrer une modification.');
  }
  throw error;
}
async function getAll(storeName) {
  if (!isCloud()) return localGetAll(storeName);
  try {
    const records = storeName === 'attachments' ? await cloudClient().listAttachments() : await cloudClient().list(storeName);
    await replaceLocalRecords(storeName, records);
    return records;
  } catch (error) {
    if (error?.status === 0 || !navigator.onLine) return localGetAll(storeName);
    throw error;
  }
}
async function getOne(storeName, id) {
  if (!isCloud()) return localGetOne(storeName, id);
  try {
    const record = await cloudClient().get(storeName, id);
    if (record) await localPutOne(storeName, record);
    return record;
  } catch (error) {
    if (error?.status === 0 || !navigator.onLine) return localGetOne(storeName, id);
    throw error;
  }
}
async function putOne(storeName, value) {
  if (!isCloud()) return localPutOne(storeName, value);
  try {
    const record = await cloudClient().save(storeName, value);
    await localPutOne(storeName, record);
    return record;
  } catch (error) { cloudUnavailable(error); }
}
async function deleteOne(storeName, id) {
  if (!isCloud()) return localDeleteOne(storeName, id);
  try {
    await cloudClient().remove(storeName, id);
    await localDeleteOne(storeName, id);
  } catch (error) { cloudUnavailable(error); }
}
async function getSettings() {
  return (await getOne('meta', 'settings'))?.value || { organization: 'MAIRIE', city: '', country: 'Côte d’Ivoire', updatedAt: nowISO() };
}
async function saveSettings(settings) {
  await putOne('meta', { key: 'settings', value: { ...settings, updatedAt: nowISO() } });
}
async function seedDefaults() {
  if (isCloud()) {
    const directions = await localGetAll('directions');
    if (!directions.length) {
      const db = await openDB();
      const tx = db.transaction('directions', 'readwrite');
      const store = tx.objectStore('directions');
      DEFAULT_DIRECTIONS.forEach((name, index) => store.put({ id: `dir-default-${index + 1}`, name, createdAt: nowISO() }));
      await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    }
    if (!await localGetOne('meta', 'settings')) await localPutOne('meta', { key: 'settings', value: { organization: 'MAIRIE', city: '', country: 'Côte d’Ivoire', updatedAt: nowISO() } });
    return;
  }
  const directions = await getAll('directions');
  if (!directions.length) {
    const db = await openDB();
    const tx = db.transaction('directions', 'readwrite');
    const store = tx.objectStore('directions');
    DEFAULT_DIRECTIONS.forEach((name, index) => store.put({ id: `dir-default-${index + 1}`, name, createdAt: nowISO() }));
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  }
  const settings = await getOne('meta', 'settings');
  if (!settings) await saveSettings({ organization: 'MAIRIE', city: '', country: 'Côte d’Ivoire' });
}

async function hashPassword(password, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g).map(byte => parseInt(byte, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}
function randomSalt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(byte => byte.toString(16).padStart(2, '0')).join('');
}
async function makeUser({ fullName, username, password, role = 'agent', active = true }) {
  const salt = randomSalt();
  return {
    id: uid('user'), fullName: fullName.trim(), username: username.trim().toLowerCase(), role,
    active, salt, passwordHash: await hashPassword(password, salt), createdAt: nowISO(), updatedAt: nowISO()
  };
}
async function authenticate(username, password) {
  if (isCloud()) return cloudClient().login(username, password);
  const db = await openDB();
  const user = await requestResult(db.transaction('users', 'readonly').objectStore('users').index('username').get(username.trim().toLowerCase()));
  if (!user || !user.active) return null;
  const hash = await hashPassword(password, user.salt);
  return hash === user.passwordHash ? user : null;
}
const sessionPayload = user => ({ id: user.id, username: user.username, fullName: user.fullName, role: user.role, active: user.active, createdAt: user.createdAt });
async function userExists(username) {
  const users = await getAll('users');
  return users.some(user => user.username === username.trim().toLowerCase());
}
async function setupAdministrator(data) {
  if (isCloud()) {
    if (data.password.length < 8) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
    if (data.password !== data.confirmPassword) throw new Error('Les deux mots de passe ne correspondent pas.');
    return cloudClient().setupAdministrator(data);
  }
  const users = await getAll('users');
  if (users.length) throw new Error('Un compte administrateur existe déjà.');
  if (data.password.length < 8) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  if (data.password !== data.confirmPassword) throw new Error('Les deux mots de passe ne correspondent pas.');
  const user = await makeUser({ fullName: data.fullName, username: data.username, password: data.password, role: 'admin' });
  await putOne('users', user);
  await saveSettings({ organization: data.organization.trim().toUpperCase() || 'MAIRIE', city: data.city.trim(), country: 'Côte d’Ivoire' });
  return user;
}

function showFatalError(error) {
  $('#boot-screen').innerHTML = `<div class="boot-mark">GC</div><div class="boot-title">Ouverture impossible</div><div class="boot-subtitle" style="max-width:560px;text-align:center;padding:0 20px">${esc(error.message || error)}</div><button class="btn btn-orange" onclick="location.reload()">Réessayer</button>`;
}

function renderAuth(hasUsers) {
  const setup = !hasUsers;
  const cloudMode = isCloud();
  $('#auth-screen').innerHTML = `
    <section class="auth-visual">
      <div class="auth-brand"><div class="brand-icon">${icon('mail', 25)}</div><span>Gestion des courriers</span></div>
      <div class="auth-pitch">
        <h1>La mairie,<br>mieux organisée.</h1>
        <p>Enregistrez, imputez, suivez et archivez tous les courriers depuis un espace unique, partagé et sécurisé.</p>
        <div class="auth-feature-row">
          <span class="auth-feature">${icon(cloudMode ? 'database' : 'wifiOff', 15)} ${cloudMode ? 'Archives cloud' : '100 % hors ligne'}</span>
          <span class="auth-feature">${icon('shield', 15)} ${cloudMode ? 'Accès sécurisé' : 'Données locales'}</span>
          <span class="auth-feature">${icon('users', 15)} Admin et agents</span>
        </div>
      </div>
      <div class="auth-footer">${cloudMode ? 'Version cloud · PostgreSQL et stockage sécurisé des pièces jointes' : 'Application locale · Aucun compte en ligne · Aucune donnée envoyée'}</div>
    </section>
    <section class="auth-panel">
      <div class="auth-card">
        <div class="auth-kicker">${setup ? 'Première ouverture' : 'Espace sécurisé'}</div>
        <h2>${setup ? 'Créer l’administrateur' : 'Heureux de vous revoir'}</h2>
        <p>${setup ? 'Configurez votre mairie et le compte qui gérera l’application.' : 'Connectez-vous à votre espace de gestion des courriers.'}</p>
        ${setup ? `<div class="auth-note"><strong>Important :</strong> ${cloudMode ? 'conservez soigneusement les identifiants créés. Ils donnent accès à toutes les archives de la mairie.' : 'conservez soigneusement les identifiants créés. Ils ne sont pas récupérables en ligne puisque toutes les données restent sur cet ordinateur.'}</div>` : ''}
        <form id="auth-form" autocomplete="${setup ? 'off' : 'current-password'}">
          ${setup ? `
            <div class="form-grid">
              <div class="field full"><label for="auth-organization">Nom de la mairie<span class="required">*</span></label><input id="auth-organization" name="organization" type="text" required maxlength="120" placeholder="Ex. MAIRIE DE…" value="MAIRIE"></div>
              <div class="field full"><label for="auth-city">Ville / commune</label><input id="auth-city" name="city" type="text" maxlength="100" placeholder="Ex. Abidjan"></div>
              <div class="field full"><label for="auth-fullName">Nom et prénom de l’administrateur<span class="required">*</span></label><input id="auth-fullName" name="fullName" type="text" required maxlength="100" autocomplete="name"></div>
            </div>` : ''}
          <div class="field"><label for="auth-username">Nom d’utilisateur<span class="required">*</span></label><input id="auth-username" name="username" type="text" required maxlength="50" autocomplete="username" ${setup ? '' : 'autofocus'}></div>
          <div class="field"><label for="auth-password">Mot de passe<span class="required">*</span></label><div class="password-wrap"><input id="auth-password" name="password" type="password" required minlength="${setup ? 8 : 1}" autocomplete="${setup ? 'new-password' : 'current-password'}"><button class="password-toggle" type="button" data-action="toggle-password" aria-label="Afficher le mot de passe">${icon('eye', 17)}</button></div>${setup ? '<div class="field-hint">8 caractères minimum.</div>' : ''}</div>
          ${setup ? `<div class="field"><label for="auth-confirm">Confirmer le mot de passe<span class="required">*</span></label><input id="auth-confirm" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password"></div>` : ''}
          <div id="auth-error" class="form-error hidden" role="alert"></div>
          <button class="btn btn-orange" type="submit" id="auth-submit">${icon(setup ? 'shield' : 'lock', 17)} ${setup ? 'Créer mon espace' : 'Se connecter'}</button>
        </form>
        <div class="auth-security">${icon('shield', 18)}<span>${cloudMode ? 'Session HTTP-only et mots de passe hachés sur le serveur. Effectuez régulièrement une sauvegarde depuis les paramètres.' : 'Les mots de passe sont hachés localement. Effectuez régulièrement une sauvegarde depuis les paramètres.'}</span></div>
      </div>
    </section>`;
  $('#auth-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('#auth-submit', form);
    const errorBox = $('#auth-error', form);
    errorBox.classList.add('hidden');
    button.disabled = true;
    button.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Vérification…';
    try {
      const data = Object.fromEntries(new FormData(form));
      let user;
      if (setup) user = await setupAdministrator(data);
      else user = await authenticate(data.username, data.password);
      if (!user) throw new Error('Nom d’utilisateur ou mot de passe incorrect, ou compte désactivé.');
      sessionStorage.setItem('courriers_session', JSON.stringify(sessionPayload(user)));
      await enterApplication(user);
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.classList.remove('hidden');
      button.disabled = false;
      button.innerHTML = `${icon(setup ? 'shield' : 'lock', 17)} ${setup ? 'Créer mon espace' : 'Se connecter'}`;
    }
  });
}

async function enterApplication(user) {
  state.user = user;
  state.settings = await getSettings();
  $('#auth-screen').classList.add('hidden');
  $('#app-shell').classList.remove('hidden');
  renderShell();
  const hashView = location.hash.replace('#/', '').split('?')[0];
  const allowed = ['dashboard', 'incoming', 'outgoing', 'internal', 'settings', 'stats'];
  state.view = allowed.includes(hashView) ? hashView : 'dashboard';
  await renderCurrentView();
}

function renderShell() {
  $('#brand-icon').innerHTML = icon('mail', 22);
  $('#brand-caption').textContent = state.settings.organization || 'MAIRIE';
  $('#today-line').innerHTML = `${icon('clock', 14)} Aujourd’hui · ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
  $('#dashboard-button').innerHTML = `${icon('dashboard', 16)} TABLEAU DE BORD`;
  $('#nav-outgoing').innerHTML = `${icon('send', 17)} Courriers départ <span class="nav-chevron">+</span>`;
  $('#nav-incoming').innerHTML = `${icon('inbox', 17)} Courriers arrivés <span class="nav-chevron">+</span>`;
  $('#nav-internal').innerHTML = `${icon('mail', 17)} Courriers internes <span class="nav-chevron">+</span>`;
  $('#nav-settings').innerHTML = `${icon('settings', 17)} Paramètres`;
  $('#user-avatar').textContent = initials(state.user.fullName);
  $('#user-name').textContent = state.user.fullName;
  $('#user-role').textContent = state.user.role === 'admin' ? 'Administrateur' : 'Agent';
  $('#logout-button').innerHTML = icon('logout', 17);
  $('#mobile-menu').innerHTML = icon('menu', 20);
  updateConnectionBadge();
  updateSidebarCounts();
}

function updateConnectionBadge() {
  const online = navigator.onLine;
  const label = isCloud() ? (online ? 'Cloud connecté · archives en ligne' : 'Mode cache · écriture hors ligne indisponible') : 'Mode hors ligne · données locales';
  const badge = $('.offline-badge');
  const mini = $('.offline-mini');
  if (badge) badge.innerHTML = `<span class="status-dot" style="${online ? '' : 'background:#f4b45f;box-shadow:0 0 0 3px rgba(244,180,95,.12)'}"></span> ${esc(label)}`;
  if (mini) mini.innerHTML = `<span class="status-dot" style="${online ? '' : 'background:#f4b45f'}"></span> ${isCloud() ? (online ? 'En ligne' : 'Hors ligne') : 'Hors ligne'}`;
}

async function updateSidebarCounts() {
  if (!state.user) return;
  const mails = await getAll('mails');
  $('#count-incoming').textContent = mails.filter(mail => mail.type === 'incoming' && mail.status !== 'archived').length;
  $('#count-outgoing').textContent = mails.filter(mail => mail.type === 'outgoing' && mail.status !== 'archived').length;
}

function navigate(view) {
  if (!state.user) return;
  state.view = view;
  if (location.hash !== `#/${view}`) history.replaceState(null, '', `#/${view}`);
  closeSidebar();
  renderCurrentView();
}
function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebar-backdrop').classList.add('hidden');
}
function openSidebar() {
  $('#sidebar').classList.add('open');
  $('#sidebar-backdrop').classList.remove('hidden');
}

function renderCurrentView() {
  const render = async () => {
    const container = $('#view-container');
    const renderers = { dashboard: renderDashboard, incoming: renderIncoming, outgoing: renderOutgoing, internal: renderInternal, settings: renderSettings, stats: renderStats };
    $$('[data-nav]', $('#sidebar')).forEach(button => button.classList.toggle('active', button.dataset.nav === state.view));
    document.title = `${state.view === 'dashboard' ? 'Tableau de bord' : state.view === 'stats' ? 'États et statistiques' : state.view === 'settings' ? 'Paramètres' : typeLabel(state.view)} · ${APP_NAME}`;
    try {
      await (renderers[state.view] || renderDashboard)(container);
      await updateSidebarCounts();
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (error) {
      console.error(error);
      container.innerHTML = `<div class="no-permission">${icon('alert', 38)}<h2>Une erreur est survenue</h2><p>${esc(error.message)}</p><button class="btn btn-teal" data-nav="dashboard">Retour au tableau de bord</button></div>`;
    }
  };
  const result = viewRenderQueue.then(render, render);
  viewRenderQueue = result.catch(() => {});
  return result;
}

async function nextReference(type) {
  const year = new Date().getFullYear();
  const key = `reference_${type}_${year}`;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['meta', 'mails'], 'readwrite');
    const meta = tx.objectStore('meta');
    const mails = tx.objectStore('mails');
    const getRequest = meta.get(key);
    getRequest.onsuccess = async () => {
      let counter = getRequest.result?.value || 0;
      if (!counter) {
        const all = await requestResult(mails.getAll());
        const regex = new RegExp(`^${year}/${typeCode(type)}(\\d+)$`);
        counter = all.reduce((max, mail) => {
          const match = String(mail.reference || '').match(regex);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);
      }
      counter += 1;
      meta.put({ key, value: counter });
      resolve({ reference: `${year}/${typeCode(type)}${String(counter).padStart(6, '0')}`, number: counter });
    };
    getRequest.onerror = () => reject(getRequest.error);
    tx.oncomplete = () => {};
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function createMail(data) {
  if (isCloud()) {
    try {
      const mail = await cloudClient().createMail({ ...data, id: data.id || uid(data.type) });
      await localPutOne('mails', mail);
      return mail;
    } catch (error) { cloudUnavailable(error); }
  }
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['mails', 'meta'], 'readwrite');
    const mailStore = tx.objectStore('mails');
    const metaStore = tx.objectStore('meta');
    const year = new Date().getFullYear();
    const key = `reference_${data.type}_${year}`;
    const getRequest = metaStore.get(key);
    getRequest.onsuccess = async () => {
      try {
        let counter = getRequest.result?.value || 0;
        if (!counter) {
          const all = await requestResult(mailStore.getAll());
          const regex = new RegExp(`^${year}/${typeCode(data.type)}(\\d+)$`);
          counter = all.reduce((max, mail) => {
            const match = String(mail.reference || '').match(regex);
            return match ? Math.max(max, Number(match[1])) : max;
          }, 0);
        }
        counter += 1;
        const mail = {
          ...data,
          id: data.id || uid(data.type),
          reference: `${year}/${typeCode(data.type)}${String(counter).padStart(6, '0')}`,
          number: counter,
          createdAt: nowISO(),
          updatedAt: nowISO(),
          createdBy: state.user.id,
          createdByName: state.user.fullName
        };
        metaStore.put({ key, value: counter });
        mailStore.put(mail);
        tx.oncomplete = () => resolve(mail);
      } catch (error) { tx.abort(); reject(error); }
    };
    getRequest.onerror = () => reject(getRequest.error);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Enregistrement annulé.'));
  });
}

async function updateMail(mail) {
  const previous = await getOne('mails', mail.id);
  if (!previous) throw new Error('Courrier introuvable.');
  const updated = { ...previous, ...mail, updatedAt: nowISO() };
  await putOne('mails', updated);
  return updated;
}
async function addAttachments(mailId, files) {
  const rawFiles = files instanceof File ? [files] : Array.from(files || []);
  const list = rawFiles.filter(file => file && file.name);
  if (!list.length) return;
  const total = list.reduce((sum, file) => sum + file.size, 0);
  if (isCloud()) {
    if (list.some(file => file.size > MAX_CLOUD_FILE_SIZE)) throw new Error('Chaque fichier doit faire 4 Mo au maximum sur la version cloud.');
    const existing = await cloudClient().listAttachments(mailId);
    if (existing.reduce((sum, file) => sum + Number(file.size || 0), 0) + total > MAX_CLOUD_TOTAL_ATTACHMENTS) throw new Error('Le total des pièces jointes ne doit pas dépasser 40 Mo sur la version cloud.');
    for (const file of list) {
      const attachment = await cloudClient().uploadAttachment(mailId, file);
      if (attachment) await localPutOne('attachments', attachment);
    }
    return;
  }
  if (list.some(file => file.size > MAX_FILE_SIZE)) throw new Error('Chaque fichier doit faire 10 Mo au maximum.');
  if (total > MAX_TOTAL_ATTACHMENTS) throw new Error('Le total des pièces jointes ne doit pas dépasser 50 Mo.');
  const db = await openDB();
  const tx = db.transaction('attachments', 'readwrite');
  const store = tx.objectStore('attachments');
  list.forEach(file => store.put({ id: uid('file'), mailId, name: file.name, type: file.type || 'application/octet-stream', size: file.size, blob: file, addedAt: nowISO(), addedBy: state.user.id }));
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}
async function getAttachments(mailId) {
  if (isCloud()) {
    try {
      const attachments = await cloudClient().listAttachments(mailId);
      attachments.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      return attachments;
    } catch (error) {
      if (error?.status === 0 || !navigator.onLine) return (await localGetAll('attachments')).filter(file => file.mailId === mailId);
      throw error;
    }
  }
  const db = await openDB();
  const attachments = await requestResult(db.transaction('attachments', 'readonly').objectStore('attachments').index('mailId').getAll(mailId));
  return attachments.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
async function setMailArchived(id, archived) {
  const mail = await getOne('mails', id);
  if (!mail) return;
  if (archived) await updateMail({ ...mail, previousStatus: mail.status, status: 'archived' });
  else await updateMail({ ...mail, status: mail.previousStatus || (mail.type === 'outgoing' ? 'draft' : 'new') });
}
async function archiveMails(ids, archived) {
  if (isCloud()) {
    for (const id of ids) {
      const mail = await getOne('mails', id);
      if (!mail) continue;
      await updateMail({ ...mail, previousStatus: archived ? mail.status : mail.previousStatus, status: archived ? 'archived' : (mail.previousStatus || (mail.type === 'outgoing' ? 'draft' : 'new')) });
    }
    return;
  }
  const db = await openDB();
  const tx = db.transaction('mails', 'readwrite');
  const store = tx.objectStore('mails');
  ids.forEach(id => {
    const request = store.get(id);
    request.onsuccess = () => {
      if (!request.result) return;
      const mail = request.result;
      store.put({ ...mail, previousStatus: archived ? mail.status : mail.previousStatus, status: archived ? 'archived' : (mail.previousStatus || (mail.type === 'outgoing' ? 'draft' : 'new')), updatedAt: nowISO() });
    };
  });
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}
async function deleteMails(ids) {
  if (isCloud()) {
    for (const id of ids) {
      await deleteOne('mails', id);
      const attachments = (await localGetAll('attachments')).filter(file => file.mailId === id);
      for (const file of attachments) await localDeleteOne('attachments', file.id);
    }
    return;
  }
  const db = await openDB();
  const tx = db.transaction(['mails', 'attachments'], 'readwrite');
  const mailStore = tx.objectStore('mails');
  const attachmentStore = tx.objectStore('attachments');
  const attachmentIndex = attachmentStore.index('mailId');
  ids.forEach(id => {
    mailStore.delete(id);
    const cursorRequest = attachmentIndex.openCursor(id);
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (cursor) { cursor.delete(); cursor.continue(); }
    };
  });
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}

function canEditMail(mail) {
  return state.user.role === 'admin' || mail.createdBy === state.user.id || mail.assignedTo === state.user.id;
}
function canDeleteMail(mail) {
  return state.user.role === 'admin' || (mail.createdBy === state.user.id && mail.status !== 'archived');
}
function canManageSettings() { return state.user.role === 'admin'; }

function toast(message, type = 'success', title = '') {
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'info' ? 'info' : 'checkCircle', 20)}<div><strong>${esc(title || (type === 'error' ? 'Action impossible' : type === 'info' ? 'Information' : 'Opération réussie'))}</strong><span>${esc(message)}</span></div><button class="icon-button" aria-label="Fermer">${icon('close', 14)}</button>`;
  $('#toast-container').appendChild(node);
  $('button', node).addEventListener('click', () => node.remove());
  setTimeout(() => node.remove(), 5200);
}

function openModal({ title, subtitle = '', body, footer = '', size = '' }) {
  const root = $('#modal-root');
  root.innerHTML = `<section class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div><button type="button" class="icon-button" data-action="close-modal" aria-label="Fermer">${icon('close', 18)}</button></header><div class="modal-body">${body}</div>${footer ? `<footer class="modal-footer">${footer}</footer>` : ''}</section>`;
  root.classList.remove('hidden');
  root.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('.modal-header .icon-button', root)?.focus(), 20);
}
function closeModal() {
  const root = $('#modal-root');
  state.objectUrls.forEach(url => URL.revokeObjectURL(url));
  state.objectUrls = [];
  root.classList.add('hidden');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '';
  document.body.style.overflow = '';
}
function askConfirm({ title, message, confirmLabel = 'Confirmer', danger = false, callout = '' }) {
  return new Promise(resolve => {
    openModal({
      title, size: 'modal-sm', body: `<p class="confirm-message">${esc(message)}</p>${callout ? `<div class="confirm-callout">${esc(callout)}</div>` : ''}`,
      footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn ${danger ? 'btn-red' : 'btn-teal'}" id="confirm-action">${esc(confirmLabel)}</button>`
    });
    $('#confirm-action').addEventListener('click', () => { closeModal(); resolve(true); });
  });
}
function openNameModal({ title, label, value = '', onSave }) {
  openModal({
    title, size: 'modal-sm', body: `<form id="name-modal-form"><div class="field"><label for="name-modal-value">${esc(label)}<span class="required">*</span></label><input id="name-modal-value" type="text" required maxlength="180" value="${esc(value)}"></div></form>`,
    footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn btn-teal" type="submit" form="name-modal-form">Enregistrer</button>`
  });
  $('#name-modal-form').addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('#name-modal-value').value.trim();
    if (!name) return;
    try { await onSave(name); closeModal(); } catch (error) { toast(error.message, 'error'); }
  });
  setTimeout(() => $('#name-modal-value')?.focus(), 30);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function pageHeader(title, soft = '', searchPlaceholder = 'Rechercher ici', searchTarget = '') {
  return `<header class="page-header"><h1>${esc(title)}${soft ? ` <span class="soft">— ${esc(soft)}</span>` : ''}</h1>${searchTarget ? `<div class="header-search"><label for="header-search">Rechercher :</label><div class="search-box"><input id="header-search" type="search" placeholder="${esc(searchPlaceholder)}" data-search-target="${esc(searchTarget)}"><button type="button" data-action="header-search">OK</button></div></div>` : ''}</header>`;
}

function badge(status) {
  return `<span class="badge badge-${statusClass(status)}">${esc(statusLabel(status))}</span>`;
}
function emptyState(title = 'Aucun courrier', message = 'Les courriers enregistrés apparaîtront ici.', iconName = 'mail') {
  return `<div class="empty-state"><div class="empty-icon">${icon(iconName, 27)}</div><h3>${esc(title)}</h3><p>${esc(message)}</p></div>`;
}
function mailActions(mail) {
  const buttons = [`<button class="icon-button" data-action="open-mail" data-id="${mail.id}" title="Consulter" aria-label="Consulter">${icon('eye', 15)}</button>`];
  if (canEditMail(mail)) {
    buttons.push(`<button class="icon-button" data-action="edit-mail" data-id="${mail.id}" title="Modifier" aria-label="Modifier">${icon('edit', 15)}</button>`);
    buttons.push(`<button class="icon-button" data-action="${mail.status === 'archived' ? 'restore-mail' : 'archive-mail'}" data-id="${mail.id}" title="${mail.status === 'archived' ? 'Restaurer' : 'Archiver'}" aria-label="${mail.status === 'archived' ? 'Restaurer' : 'Archiver'}">${icon(mail.status === 'archived' ? 'restore' : 'archive', 15)}</button>`);
  }
  if (canDeleteMail(mail)) buttons.push(`<button class="icon-button danger-icon" data-action="delete-mail" data-id="${mail.id}" title="Supprimer" aria-label="Supprimer">${icon('trash', 15)}</button>`);
  return `<div class="row-actions">${buttons.join('')}</div>`;
}
function pagination(total, page, pageSize) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return '';
  let start = Math.max(1, page - 2);
  let end = Math.min(pages, start + 4);
  start = Math.max(1, end - 4);
  let html = `<button data-action="page" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>${icon('arrowLeft', 12)}</button>`;
  for (let index = start; index <= end; index++) html += `<button data-action="page" data-page="${index}" class="${index === page ? 'active' : ''}">${index}</button>`;
  html += `<button data-action="page" data-page="${page + 1}" ${page === pages ? 'disabled' : ''}>${icon('arrowRight', 12)}</button>`;
  return html;
}
function filteredMails(mails, filter) {
  const query = filter.search.trim().toLocaleLowerCase('fr');
  let result = mails.filter(mail => {
    if (query) {
      const haystack = [mail.reference, mail.object, mail.sender, mail.senderService, mail.recipientService, mail.initiator, mail.nature, mail.creationNumber, mail.createdByName].join(' ').toLocaleLowerCase('fr');
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
  result.sort((a, b) => filter.sort === 'oldest' ? String(a.createdAt).localeCompare(String(b.createdAt)) : String(b.createdAt).localeCompare(String(a.createdAt)));
  return result;
}

async function renderDashboard(container) {
  const [mails, users] = await Promise.all([getAll('mails'), getAll('users')]);
  const active = mails.filter(mail => mail.status !== 'archived');
  const incoming = mails.filter(mail => mail.type === 'incoming');
  const outgoing = mails.filter(mail => mail.type === 'outgoing');
  const internal = mails.filter(mail => mail.type === 'internal');
  const toTreat = active.filter(mail => ['new', 'draft', 'processing'].includes(mail.status)).length;
  const archived = mails.filter(mail => mail.status === 'archived').length;
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: date.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''), in: 0, out: 0 };
  });
  mails.forEach(mail => {
    const key = String(mail.createdAt || '').slice(0, 7);
    const month = months.find(item => item.key === key);
    if (month) { if (mail.type === 'incoming') month.in++; else if (mail.type === 'outgoing') month.out++; }
  });
  const max = Math.max(1, ...months.flatMap(month => [month.in, month.out]));
  const recent = [...mails].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
  container.innerHTML = `
    <div class="view">
      ${pageHeader('Tableau de bord', state.settings.organization)}
      <div class="dashboard-body">
        <div class="welcome-row"><div><h2>Bonjour ${esc(state.user.fullName.split(' ')[0])}</h2><p>Voici l’activité de votre espace de courrier aujourd’hui.</p></div><div class="dashboard-actions"><button class="btn btn-orange" data-nav="incoming">${icon('plus', 16)} Courrier arrivé</button><button class="btn btn-teal" data-nav="outgoing">${icon('plus', 16)} Courrier départ</button></div></div>
        <div class="stat-grid">
          <article class="stat-card"><div class="stat-icon">${icon('inbox', 21)}</div><div class="stat-value">${incoming.length}</div><div class="stat-label">Courriers arrivés</div></article>
          <article class="stat-card" style="--stat-soft:#fff0e3;--stat-color:#d56d1e"><div class="stat-icon">${icon('send', 21)}</div><div class="stat-value">${outgoing.length}</div><div class="stat-label">Courriers départ</div></article>
          <article class="stat-card" style="--stat-soft:#fff6df;--stat-color:#b98218"><div class="stat-icon">${icon('clock', 21)}</div><div class="stat-value">${toTreat}</div><div class="stat-label">À traiter / en cours</div></article>
          <article class="stat-card" style="--stat-soft:#e7f6f0;--stat-color:#27866c"><div class="stat-icon">${icon('archive', 21)}</div><div class="stat-value">${archived}</div><div class="stat-label">Courriers archivés</div></article>
        </div>
        <div class="dashboard-grid">
          <section class="panel chart-card"><div class="panel-heading"><div><h2>Activité des six derniers mois</h2><p>Courriers enregistrés par mois</p></div></div><div class="panel-body"><div class="bar-chart">${months.map(month => `<div class="bar-group"><div class="bar bar-in" style="height:${Math.max(2, month.in / max * 100)}%" title="${month.in} arrivé(s)"><span class="bar-value">${month.in || ''}</span></div><div class="bar bar-out" style="height:${Math.max(2, month.out / max * 100)}%" title="${month.out} départ(s)"><span class="bar-value">${month.out || ''}</span></div><span class="bar-label">${esc(month.label)}</span></div>`).join('')}</div><div class="chart-legend"><span><i class="legend-dot" style="background:#2589aa"></i>Arrivés</span><span><i class="legend-dot" style="background:#ed7b22"></i>Départs</span></div></div></section>
          <section class="panel"><div class="panel-heading"><h2>Derniers courriers</h2><button class="btn btn-outline btn-sm" data-nav="stats" style="margin-left:auto">Tout voir</button></div><div class="panel-body"><div class="recent-list">${recent.length ? recent.map(mail => `<button class="recent-item" style="border:0;background:transparent;text-align:left;width:100%" data-action="open-mail" data-id="${mail.id}"><span class="recent-icon ${mail.type === 'outgoing' ? 'out' : ''}">${icon(mail.type === 'incoming' ? 'inbox' : mail.type === 'outgoing' ? 'send' : 'mail', 17)}</span><span class="recent-text"><strong>${esc(mail.object)}</strong><span>${esc(mail.reference)} · ${esc(formatDate(mail.createdAt))}</span></span>${badge(mail.status)}</button>`).join('') : emptyState('Aucun courrier enregistré', 'Commencez par enregistrer un courrier arrivé ou départ.')}</div></div></section>
        </div>
        <div class="panel" style="margin-top:16px"><div class="panel-heading"><h2>Accès rapide</h2></div><div class="panel-body"><div class="quick-links">
          <button class="quick-link" data-nav="incoming">${icon('inbox', 25)}<strong>Courriers arrivés</strong><span>Enregistrer et suivre le courrier entrant</span></button>
          <button class="quick-link" data-nav="outgoing">${icon('send', 25)}<strong>Courriers départ</strong><span>Préparer, imputer et archiver les départs</span></button>
          <button class="quick-link" data-nav="stats">${icon('chart', 25)}<strong>États et statistiques</strong><span>Consulter l’activité et les répartitions</span></button>
          ${canManageSettings() ? `<button class="quick-link" data-nav="settings">${icon('settings', 25)}<strong>Paramètres</strong><span>Comptes, directions et sauvegardes</span></button>` : `<button class="quick-link" data-action="open-profile">${icon('user', 25)}<strong>Mon profil</strong><span>Consulter et modifier mes informations</span></button>`}
        </div></div></div>
      </div>
    </div>`;
}

async function renderStats(container) {
  const [mails, directions] = await Promise.all([getAll('mails'), getAll('directions')]);
  const total = mails.length;
  const byType = ['incoming', 'outgoing', 'internal'].map(type => ({ type, count: mails.filter(mail => mail.type === type).length }));
  const byStatus = ['new', 'processing', 'draft', 'assigned', 'archived'].map(status => ({ status, count: mails.filter(mail => mail.status === status).length }));
  const byDirection = directions.map(direction => ({ name: direction.name, count: mails.filter(mail => mail.directionId === direction.id).length })).sort((a, b) => b.count - a.count).slice(0, 10);
  const maxDirection = Math.max(1, ...byDirection.map(item => item.count));
  container.innerHTML = `<div class="view">${pageHeader('États et statistiques', state.settings.organization)}<div class="dashboard-body">
    <div class="welcome-row"><div><h2>Vue d’ensemble</h2><p>${total} courrier(s) enregistré(s) au total. Les données sont calculées à partir des archives accessibles.</p></div><button class="btn btn-outline" data-action="export-all-csv">${icon('download', 16)} Exporter le registre CSV</button></div>
    <div class="stat-grid">${byType.map(item => `<article class="stat-card"><div class="stat-icon">${icon(item.type === 'incoming' ? 'inbox' : item.type === 'outgoing' ? 'send' : 'mail', 21)}</div><div class="stat-value">${item.count}</div><div class="stat-label">${typeLabel(item.type)}${item.count ? `s` : ''}</div></article>`).join('')}<article class="stat-card" style="--stat-soft:#e7f6f0;--stat-color:#27866c"><div class="stat-icon">${icon('archive', 21)}</div><div class="stat-value">${mails.filter(mail => mail.status === 'archived').length}</div><div class="stat-label">Archivés</div></article></div>
    <div class="dashboard-grid"><section class="panel"><div class="panel-heading"><h2>Répartition par direction</h2></div><div class="panel-body">${byDirection.length ? byDirection.map(item => `<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;font-size:11px;margin-bottom:5px"><span>${esc(item.name)}</span><strong>${item.count}</strong></div><div style="height:7px;border-radius:999px;background:#edf2f5;overflow:hidden"><div style="height:100%;width:${item.count / maxDirection * 100}%;background:linear-gradient(90deg,#1685a7,#42aac7);border-radius:999px"></div></div></div>`).join('') : emptyState('Aucune direction utilisée', 'Les courriers imputés apparaîtront dans cette répartition.')}</div></section>
    <section class="panel"><div class="panel-heading"><h2>Répartition par statut</h2></div><div class="panel-body">${byStatus.map(item => `<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid #edf1f4"><span>${badge(item.status)}</span><strong style="font-size:18px">${item.count}</strong></div>`).join('')}</div></section></div>
  </div></div>`;
}

async function getFormOptions() {
  const [directions, services, users] = await Promise.all([getAll('directions'), getAll('services'), getAll('users')]);
  directions.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  services.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const agents = users.filter(user => user.active).sort((a, b) => a.fullName.localeCompare(b.fullName, 'fr'));
  return { directions, services, agents, users };
}

async function renderIncoming(container) {
  const options = await getFormOptions();
  container.innerHTML = `<div class="view">${pageHeader('Courriers arrivés', 'Enregistrement — Courrier externe', 'Rechercher ici', 'incoming')}<div class="page-body"><div class="split-layout">
    <section class="panel form-panel"><div class="panel-heading"><div><h2>Enregistrement de courrier arrivé</h2><p>Les champs marqués d’un astérisque sont obligatoires.</p></div></div><div class="panel-body">
      <form id="incoming-form">
        <div class="form-grid">
          <div class="field full"><span class="field-label">Type de courrier<span class="required">*</span></span><div class="radio-row"><label><input type="radio" name="mailType" value="numeric" checked> Courrier numérique</label><label><input type="radio" name="mailType" value="physical"> Courrier physique</label></div></div>
          <div class="field full"><label for="in-arrivalChannel">Le courrier arrivé<span class="required">*</span></label><select id="in-arrivalChannel" name="arrivalChannel" required><option value="Courrier externe">Courrier externe</option><option value="Courrier interne">Courrier interne</option><option value="Recommandé">Recommandé</option><option value="Dépôt physique">Dépôt physique</option></select></div>
          <div class="field full"><label for="in-sender">Expéditeur (nom ou désignation)<span class="required">*</span></label><textarea id="in-sender" name="sender" required maxlength="500" placeholder="Nom de l’expéditeur ou de l’organisme"></textarea></div>
          <div class="field"><label for="in-creationNumber">N° création</label><input id="in-creationNumber" name="creationNumber" type="text" maxlength="80"></div>
          <div class="field"><label for="in-creationDate">Date création</label><input id="in-creationDate" name="creationDate" type="date"></div>
          <div class="field full"><label for="in-object">Objet du courrier<span class="required">*</span></label><input id="in-object" name="object" type="text" required maxlength="500"></div>
          <div class="field"><label for="in-direction">Direction / service d’imputation</label><select id="in-direction" name="directionId"><option value="">Non imputé</option>${optionTags(options.directions)}</select></div>
          <div class="field"><label for="in-service">Service</label><select id="in-service" name="serviceId" data-dependent="in-direction"><option value="">Non précisé</option>${optionTags(options.services)}</select></div>
          <div class="field full"><label for="in-registeredBy">Enregistré (à l’arrivée) par</label><input id="in-registeredBy" type="text" readonly value="${esc(state.user.fullName)}"></div>
          <div class="field"><label for="in-orderNumber">N° d’ordre</label><input id="in-orderNumber" type="text" readonly value="Attribué automatiquement"><div class="field-hint">Ex. 2026/A000001</div></div>
          <div class="field"><label for="in-assignedTo">Agent chargé du suivi</label><select id="in-assignedTo" name="assignedTo"><option value="">Non assigné</option>${optionTags(options.agents, '', 'id', 'fullName')}</select></div>
          <div class="field"><label for="in-arrivalDate">Date d’arrivée<span class="required">*</span></label><input id="in-arrivalDate" name="arrivalDate" type="date" required value="${todayISO()}"></div>
          <div class="field"><label for="in-arrivalTime">Heure<span class="required">*</span></label><input id="in-arrivalTime" name="arrivalTime" type="time" required value="${currentTime()}"></div>
          <div class="field full"><label for="in-notes">Notes internes</label><textarea id="in-notes" name="notes" maxlength="3000" placeholder="Informations complémentaires, remarques de traitement…"></textarea></div>
          <div class="field full"><label for="in-files">Pièces jointes</label><div class="file-drop"><input id="in-files" name="files" type="file" multiple><small>${attachmentLimitHint()}</small></div></div>
        </div>
        <div class="form-actions"><button class="btn btn-orange" type="submit">${icon('check', 16)} Enregistrer</button><button class="btn btn-outline" type="button" data-action="choose-file" data-target="in-files">${icon('paperclip', 16)} Fichier joint</button><button class="btn btn-outline" type="reset">${icon('plus', 16)} Nouveau</button></div>
      </form>
    </div></section>
    <section class="panel registry-panel"><div class="registry-toolbar"><label><input type="checkbox" id="in-select-all" aria-label="Tout sélectionner"></label><select id="in-status" class="toolbar-select" aria-label="Filtrer par statut"><option value="all">Tous les statuts</option><option value="active">Non archivés</option><option value="new">À traiter</option><option value="processing">En traitement</option><option value="archived">Archivés</option></select><select id="in-sort" class="toolbar-select" aria-label="Trier"><option value="newest">Plus récents</option><option value="oldest">Plus anciens</option></select><span class="toolbar-spacer"></span><button class="btn btn-outline btn-sm" data-action="archive-selected" title="Archiver la sélection">${icon('archive', 14)} Archiver</button><button class="btn btn-outline btn-sm" data-action="delete-selected" title="Supprimer la sélection">${icon('trash', 14)}</button><button class="btn btn-outline btn-sm" data-action="export-incoming-csv" title="Exporter">${icon('download', 14)}</button></div><div class="table-wrap"><table><thead><tr><th><input type="checkbox" class="row-select" aria-label="Sélectionner"></th><th>Arrivée</th><th>Expéditeur</th><th class="ellipsis">Objet</th><th>Statut</th><th>Option</th></tr></thead><tbody id="incoming-list"><tr><td colspan="6"><div class="loading-block"><span class="spinner"></span>Chargement du registre…</div></td></tr></tbody></table></div><div id="incoming-footer" class="table-footer"><span>Chargement…</span></div></section>
  </div></div></div>`;
  bindIncoming();
  await loadIncomingList();
}

function bindIncoming() {
  $('#incoming-form').addEventListener('submit', event => saveIncoming(event));
  $('#incoming-form').addEventListener('reset', () => {
    setTimeout(() => {
      $('#in-arrivalDate').value = todayISO();
      $('#in-arrivalTime').value = currentTime();
      state.incoming.selected.clear();
    }, 0);
  });
  $('#incoming-list').addEventListener('change', event => {
    if (!event.target.matches('.row-select')) return;
    if (event.target.checked) state.incoming.selected.add(event.target.dataset.id);
    else state.incoming.selected.delete(event.target.dataset.id);
    event.target.closest('tr').classList.toggle('selected', event.target.checked);
    updateSelectionUI('incoming');
  });
  $('#in-select-all').addEventListener('change', event => {
    $$('.row-select', $('#incoming-list')).forEach(checkbox => {
      checkbox.checked = event.target.checked;
      if (checkbox.checked) state.incoming.selected.add(checkbox.dataset.id);
      else state.incoming.selected.delete(checkbox.dataset.id);
      checkbox.closest('tr').classList.toggle('selected', checkbox.checked);
    });
    updateSelectionUI('incoming');
  });
  $('#in-status').addEventListener('change', event => { state.incoming.status = event.target.value; state.incoming.page = 1; loadIncomingList(); });
  $('#in-sort').addEventListener('change', event => { state.incoming.sort = event.target.value; loadIncomingList(); });
}

async function saveIncoming(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  const button = $('button[type="submit"]', form);
  button.disabled = true;
  try {
    const mail = await createMail({
      type: 'incoming', mailType: data.mailType, arrivalChannel: data.arrivalChannel,
      sender: data.sender.trim(), creationNumber: data.creationNumber.trim(), creationDate: data.creationDate,
      object: data.object.trim(), directionId: data.directionId, serviceId: data.serviceId,
      assignedTo: data.assignedTo, arrivalDate: data.arrivalDate, arrivalTime: data.arrivalTime,
      arrivalDateTime: `${data.arrivalDate}T${data.arrivalTime}:00`, notes: data.notes.trim(), status: 'new'
    });
    await addAttachments(mail.id, data.files);
    form.reset();
    $('#in-arrivalDate').value = todayISO();
    $('#in-arrivalTime').value = currentTime();
    state.incoming.page = 1;
    await loadIncomingList();
    toast(`Le courrier ${mail.reference} a été enregistré.`);
  } catch (error) { toast(error.message, 'error'); }
  finally { button.disabled = false; }
}

async function loadIncomingList() {
  const [mails, attachments] = await Promise.all([getAll('mails'), getAll('attachments')]);
  let list = mails.filter(mail => mail.type === 'incoming');
  const status = state.incoming.status;
  if (status === 'active') list = list.filter(mail => mail.status !== 'archived');
  else if (status !== 'all') list = list.filter(mail => mail.status === status);
  list = filteredMails(list, state.incoming);
  const total = list.length;
  const pageSize = state.incoming.pageSize;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  state.incoming.page = Math.min(state.incoming.page, pages);
  const pageItems = list.slice((state.incoming.page - 1) * pageSize, state.incoming.page * pageSize);
  const attachmentCounts = attachments.reduce((map, file) => { map[file.mailId] = (map[file.mailId] || 0) + 1; return map; }, {});
  $('#incoming-list').innerHTML = pageItems.length ? pageItems.map(mail => `<tr class="${state.incoming.selected.has(mail.id) ? 'selected' : ''}"><td><input type="checkbox" class="row-select" data-id="${mail.id}" ${state.incoming.selected.has(mail.id) ? 'checked' : ''} aria-label="Sélectionner ${esc(mail.reference)}"></td><td><span class="cell-title">${esc(formatDate(mail.arrivalDate || mail.createdAt))}</span><div class="cell-sub">${esc(mail.arrivalTime || '')} · ${esc(mail.reference)}</div></td><td class="ellipsis"><span class="cell-title">${esc(mail.sender)}</span><div class="cell-sub">${attachmentCounts[mail.id] ? `${icon('paperclip', 10)} ${attachmentCounts[mail.id]} fichier(s)` : esc(mail.mailType === 'physical' ? 'Courrier physique' : 'Courrier numérique')}</div></td><td class="ellipsis"><span class="cell-title">${esc(mail.object)}</span></td><td>${badge(mail.status)}</td><td>${mailActions(mail)}</td></tr>`).join('') : `<tr><td colspan="6">${emptyState('Aucun courrier trouvé', 'Modifiez les filtres ou enregistrez un nouveau courrier.')}</td></tr>`;
  $('#incoming-footer').innerHTML = `<span>${total} courrier(s) · Page ${state.incoming.page} / ${pages}</span><div class="pagination">${pagination(total, state.incoming.page, pageSize)}</div>`;
  updateSelectionUI('incoming');
}
function updateSelectionUI(type) {
  const filter = state[type];
  const all = $(`#${type}-select-all`);
  const rows = $$(`.row-select`, $(`#${type}-list`));
  if (all) {
    all.checked = rows.length > 0 && rows.every(row => row.checked);
    all.indeterminate = rows.some(row => row.checked) && !all.checked;
  }
  const bulkButtons = type === 'outgoing' ? [] : $$(`[data-action="archive-selected"], [data-action="delete-selected"]`, $(`#${type}-list`).closest('.registry-panel'));
  bulkButtons.forEach(button => button.disabled = filter.selected.size === 0);
}

async function openMailDetails(id) {
  const mail = await getOne('mails', id);
  if (!mail) return toast('Courrier introuvable.', 'error');
  const attachments = await getAttachments(id);
  const [directions, services, users] = await Promise.all([getAll('directions'), getAll('services'), getAll('users')]);
  const direction = directions.find(item => item.id === mail.directionId);
  const service = services.find(item => item.id === mail.serviceId);
  const assigned = users.find(item => item.id === mail.assignedTo);
  let fields = [];
  if (mail.type === 'incoming') fields = [
    ['Expéditeur', mail.sender, true], ['Type de courrier', mail.mailType === 'physical' ? 'Courrier physique' : 'Courrier numérique'],
    ['Canal d’arrivée', mail.arrivalChannel], ['N° création', mail.creationNumber], ['Date création', formatDate(mail.creationDate)],
    ['Date d’arrivée', formatDate(mail.arrivalDate)], ['Heure d’arrivée', mail.arrivalTime], ['Enregistré par', mail.createdByName]
  ];
  else if (mail.type === 'outgoing') fields = [
    ['Initiateur', mail.initiator], ['Sélection de l’initiateur', mail.initiatorSelection], ['Nature du courrier', mail.nature],
    ['Date d’initiation', formatDate(mail.initiationDate)], ['Date d’imputation', formatDate(mail.dueDate)], ['N° création', mail.creationNumber]
  ];
  else fields = [['Service expéditeur', mail.senderService], ['Service destinataire', mail.recipientService], ['Date du courrier', formatDate(mail.mailDate)]];
  const priority = mail.type === 'outgoing' ? `<div class="detail-item full"><label>Qualification</label><div class="detail-value">${[mail.important && '<span class="badge badge-important">Important</span>', mail.urgent && '<span class="badge badge-urgent">Urgent</span>', mail.confidential && '<span class="badge badge-confidential">Confidentiel</span>'].filter(Boolean).join(' ') || 'Standard'}</div></div>` : '';
  const body = `<div class="detail-reference">${icon(mail.type === 'incoming' ? 'inbox' : mail.type === 'outgoing' ? 'send' : 'mail', 24)}<div><div class="cell-sub">${esc(typeLabel(mail.type))}</div><strong>${esc(mail.reference)}</strong></div>${badge(mail.status)}</div>
    <div class="detail-grid"><div class="detail-item full"><label>Objet</label><div class="detail-value">${esc(mail.object)}</div></div>${fields.map(([label, value, full]) => `<div class="detail-item ${full ? 'full' : ''}"><label>${esc(label)}</label><div class="detail-value">${esc(value || '—')}</div></div>`).join('')}<div class="detail-item"><label>Direction / service</label><div class="detail-value">${esc(direction?.name || 'Non imputé')}${service ? `<br>${esc(service.name)}` : ''}</div></div><div class="detail-item"><label>Agent chargé du suivi</label><div class="detail-value">${esc(assigned?.fullName || 'Non assigné')}</div></div>${priority}<div class="detail-item full"><label>Notes internes</label><div class="detail-value">${esc(mail.notes || '—')}</div></div><div class="detail-item"><label>Créé le</label><div class="detail-value">${esc(formatDateTime(mail.createdAt))}</div></div><div class="detail-item"><label>Dernière modification</label><div class="detail-value">${esc(formatDateTime(mail.updatedAt))}</div></div></div>
    <div style="margin-top:19px"><div class="field-label">Pièces jointes (${attachments.length})</div>${attachments.length ? `<div class="attachments-list">${attachments.map(file => `<div class="attachment-item">${icon('file', 20)}<div class="attachment-main"><strong>${esc(file.name)}</strong><span>${formatBytes(file.size)} · Ajouté le ${esc(formatDate(file.addedAt))}</span></div><button class="icon-button" data-action="preview-attachment" data-id="${file.id}" title="Aperçu" aria-label="Aperçu">${icon('eye', 15)}</button><button class="icon-button" data-action="download-attachment" data-id="${file.id}" title="Télécharger" aria-label="Télécharger">${icon('download', 15)}</button></div>`).join('')}</div>` : '<div class="setting-note">Aucune pièce jointe.</div>'}</div>`;
  openModal({ title: mail.object, subtitle: mail.reference, body, size: 'modal-lg', footer: `${canEditMail(mail) ? `<button class="btn btn-outline" data-action="edit-mail" data-id="${mail.id}">${icon('edit', 15)} Modifier</button>` : ''}<button class="btn btn-outline" data-action="print-mail" data-id="${mail.id}">${icon('print', 15)} Imprimer</button>${canEditMail(mail) ? `<button class="btn ${mail.status === 'archived' ? 'btn-green' : 'btn-teal'}" data-action="${mail.status === 'archived' ? 'restore-mail' : 'archive-mail'}" data-id="${mail.id}">${icon(mail.status === 'archived' ? 'restore' : 'archive', 15)} ${mail.status === 'archived' ? 'Restaurer' : 'Archiver'}</button>` : ''}` });
}

async function renderOutgoing(container) {
  const options = await getFormOptions();
  const all = (await getAll('mails')).filter(mail => mail.type === 'outgoing');
  const counts = {
    progress: all.filter(mail => ['draft', 'assigned', 'processing'].includes(mail.status)).length,
    assigned: all.filter(mail => mail.status === 'assigned').length,
    archived: all.filter(mail => mail.status === 'archived').length
  };
  container.innerHTML = `<div class="view">${pageHeader('Courriers départ', 'Initiative d’une correspondance', 'Rechercher ici', 'outgoing')}<div class="page-body"><div class="split-layout">
    <section class="panel form-panel"><div class="panel-heading"><div><h2>Initiative d’une correspondance</h2><p>Préparez le courrier puis imputez-le pour rédaction.</p></div></div><div class="panel-body"><form id="outgoing-form">
      <div class="form-grid">
        <div class="field"><label for="out-initiator">Initiateur<span class="required">*</span></label><select id="out-initiator" name="initiator" required><option value="">Sélectionner…</option>${optionTags(options.users.filter(user => user.active).sort((a, b) => a.fullName.localeCompare(b.fullName, 'fr')), state.user.fullName, 'id', 'fullName')}</select></div>
        <div class="field"><label for="out-initiatorSelection">Sélectionner l’initiateur<span class="required">*</span></label><input id="out-initiatorSelection" name="initiatorSelection" type="text" required maxlength="180" placeholder="Fonction ou service de l’initiateur"></div>
        <div class="field"><label for="out-imputation">Imputation<span class="required">*</span></label><select id="out-imputation" name="directionId" required><option value="">Sélectionner une direction…</option>${optionTags(options.directions)}</select></div>
        <div class="field"><label for="out-assignedTo">Imputer à<span class="required">*</span></label><select id="out-assignedTo" name="assignedTo" required><option value="">Sélectionner un agent…</option>${optionTags(options.agents, state.user.role === 'agent' ? state.user.id : '', 'id', 'fullName')}</select></div>
        <div class="field"><label for="out-initiationDate">Date initiation<span class="required">*</span></label><input id="out-initiationDate" name="initiationDate" type="date" required value="${todayISO()}"></div>
        <div class="field"><label for="out-dueDate">Date d’imputation</label><input id="out-dueDate" name="dueDate" type="date"></div>
        <div class="field"><label for="out-creationNumber">N° création</label><input id="out-creationNumber" type="text" readonly value="Attribué automatiquement"><div class="field-hint">Ex. 2026/D000001</div></div>
        <div class="field"><label for="out-nature">Nature du courrier<span class="required">*</span></label><select id="out-nature" name="nature" required><option value="">Sélectionner…</option><option>Note de service</option><option>Lettre administrative</option><option>Convocation</option><option>Réponse</option><option>Invitation</option><option>Autre</option></select></div>
        <div class="field full"><label for="out-object">Objet du courrier<span class="required">*</span></label><input id="out-object" name="object" type="text" required maxlength="500"></div>
        <div class="field full"><span class="field-label">Qualification</span><div class="check-row"><label><input type="checkbox" name="important" checked> Important</label><label><input type="checkbox" name="urgent"> Urgent</label><label><input type="checkbox" name="confidential"> Confidentiel</label></div></div>
        <div class="field full"><label for="out-notes">Instructions / notes de rédaction</label><textarea id="out-notes" name="notes" maxlength="3000" placeholder="Consignes, éléments à joindre, contexte…"></textarea></div>
        <div class="field full"><label for="out-files">Pièces jointes</label><div class="file-drop"><input id="out-files" name="files" type="file" multiple><small>${attachmentLimitHint()}</small></div></div>
      </div>
      <div class="form-actions"><button class="btn btn-orange" type="submit" name="action" value="draft">${icon('check', 16)} Enregistrer</button><button class="btn btn-green" type="submit" name="action" value="assigned">${icon('send', 16)} Imputer pour rédaction</button><button class="btn btn-outline" type="reset">${icon('plus', 16)} Nouveau</button></div>
    </form></div></section>
    <section class="panel registry-panel"><div class="registry-toolbar"><div class="tabs" id="outgoing-tabs"><button class="tab ${state.outgoing.tab === 'progress' ? 'active' : ''}" data-action="outgoing-tab" data-tab="progress">En cours <span class="tab-count">${counts.progress}</span></button><button class="tab ${state.outgoing.tab === 'assigned' ? 'active' : ''}" data-action="outgoing-tab" data-tab="assigned">Imputés <span class="tab-count">${counts.assigned}</span></button><button class="tab ${state.outgoing.tab === 'archived' ? 'active' : ''}" data-action="outgoing-tab" data-tab="archived">Archivés <span class="tab-count">${counts.archived}</span></button></div><span class="toolbar-spacer"></span><select id="out-sort" class="toolbar-select" aria-label="Trier"><option value="newest">Plus récents</option><option value="oldest">Plus anciens</option></select><button class="btn btn-outline btn-sm" data-action="export-outgoing-csv">${icon('download', 14)} Exporter</button></div><div class="table-wrap"><table><thead><tr><th>N° création</th><th>Initiateur</th><th class="ellipsis">Objet</th><th>Échéance</th><th>Statut</th><th>Option</th></tr></thead><tbody id="outgoing-list"><tr><td colspan="6"><div class="loading-block"><span class="spinner"></span>Chargement du registre…</div></td></tr></tbody></table></div><div id="outgoing-footer" class="table-footer"><span>Chargement…</span></div></section>
  </div></div></div>`;
  bindOutgoing();
  await loadOutgoingList();
}

function bindOutgoing() {
  $('#outgoing-form').addEventListener('submit', event => saveOutgoing(event));
  $('#outgoing-form').addEventListener('reset', () => setTimeout(() => {
    $('#out-initiationDate').value = todayISO();
    $('#out-initiator').value = state.user.id;
    if (state.user.role === 'agent') $('#out-assignedTo').value = state.user.id;
  }, 0));
  $('#out-sort').addEventListener('change', event => { state.outgoing.sort = event.target.value; loadOutgoingList(); });
}
async function saveOutgoing(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  const status = event.submitter?.value === 'assigned' ? 'assigned' : 'draft';
  const buttons = $$('button[type="submit"]', form);
  buttons.forEach(button => button.disabled = true);
  try {
    const initiator = (await getAll('users')).find(user => user.id === data.initiator);
    const mail = await createMail({
      type: 'outgoing', initiator: initiator?.fullName || data.initiator, initiatorSelection: data.initiatorSelection.trim(),
      directionId: data.directionId, assignedTo: data.assignedTo, initiationDate: data.initiationDate,
      dueDate: data.dueDate, creationNumber: '', nature: data.nature, object: data.object.trim(),
      important: data.important === 'on', urgent: data.urgent === 'on', confidential: data.confidential === 'on',
      notes: data.notes.trim(), status
    });
    await addAttachments(mail.id, data.files);
    form.reset();
    $('#out-initiationDate').value = todayISO();
    $('#out-initiator').value = state.user.id;
    if (state.user.role === 'agent') $('#out-assignedTo').value = state.user.id;
    if (status === 'assigned') state.outgoing.tab = 'assigned';
    await renderCurrentView();
    toast(status === 'assigned' ? `Le courrier ${mail.reference} a été imputé pour rédaction.` : `Le brouillon ${mail.reference} a été enregistré.`);
  } catch (error) { toast(error.message, 'error'); }
  finally { buttons.forEach(button => button.disabled = false); }
}
async function loadOutgoingList() {
  const [mails, users] = await Promise.all([getAll('mails'), getAll('users')]);
  let list = mails.filter(mail => mail.type === 'outgoing');
  if (state.outgoing.tab === 'progress') list = list.filter(mail => ['draft', 'assigned', 'processing'].includes(mail.status));
  else list = list.filter(mail => mail.status === state.outgoing.tab);
  list = filteredMails(list, state.outgoing);
  const total = list.length;
  const pageSize = state.outgoing.pageSize;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  state.outgoing.page = Math.min(state.outgoing.page, pages);
  const pageItems = list.slice((state.outgoing.page - 1) * pageSize, state.outgoing.page * pageSize);
  $('#outgoing-list').innerHTML = pageItems.length ? pageItems.map(mail => {
    const agent = users.find(user => user.id === mail.assignedTo);
    const overdue = mail.dueDate && mail.dueDate < todayISO() && mail.status !== 'archived';
    return `<tr><td><span class="cell-title">${esc(mail.reference)}</span><div class="cell-sub">${esc(mail.nature || '')}</div></td><td class="ellipsis"><span class="cell-title">${esc(mail.initiator)}</span><div class="cell-sub">${esc(agent?.fullName || 'Non imputé')}</div></td><td class="ellipsis"><span class="cell-title">${esc(mail.object)}</span><div class="cell-sub">${[mail.important && 'Important', mail.urgent && 'Urgent', mail.confidential && 'Confidentiel'].filter(Boolean).join(' · ') || 'Standard'}</div></td><td><span class="cell-title" style="${overdue ? 'color:#c34d47' : ''}">${esc(formatDate(mail.dueDate))}</span>${overdue ? '<div class="cell-sub" style="color:#c34d47">Échéance dépassée</div>' : ''}</td><td>${mail.status === 'draft' && canEditMail(mail) ? `<button class="btn btn-ghost btn-sm" data-action="assign-mail" data-id="${mail.id}">${icon('send', 12)} Imputer</button>` : badge(mail.status)}</td><td>${mailActions(mail)}</td></tr>`;
  }).join('') : `<tr><td colspan="6">${emptyState('Aucun courrier départ', 'Les brouillons et courriers imputés apparaîtront ici.', 'send')}</td></tr>`;
  $('#outgoing-footer').innerHTML = `<span>${total} courrier(s) · Page ${state.outgoing.page} / ${pages}</span><div class="pagination">${pagination(total, state.outgoing.page, pageSize)}</div>`;
  $$('#outgoing-tabs .tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === state.outgoing.tab));
}

async function renderInternal(container) {
  const options = await getFormOptions();
  container.innerHTML = `<div class="view">${pageHeader('Courriers internes', 'Communication entre services', 'Rechercher ici', 'internal')}<div class="page-body"><div class="split-layout">
    <section class="panel form-panel"><div class="panel-heading"><div><h2>Enregistrer un courrier interne</h2><p>Suivez les communications entre les services de la mairie.</p></div></div><div class="panel-body"><form id="internal-form"><div class="form-grid">
      <div class="field full"><label for="int-senderService">Service expéditeur<span class="required">*</span></label><input id="int-senderService" name="senderService" type="text" required maxlength="180"></div>
      <div class="field full"><label for="int-recipientService">Service destinataire<span class="required">*</span></label><input id="int-recipientService" name="recipientService" type="text" required maxlength="180"></div>
      <div class="field"><label for="int-mailDate">Date du courrier<span class="required">*</span></label><input id="int-mailDate" name="mailDate" type="date" required value="${todayISO()}"></div>
      <div class="field"><label for="int-assignedTo">Agent chargé du suivi</label><select id="int-assignedTo" name="assignedTo"><option value="">Non assigné</option>${optionTags(options.agents, state.user.role === 'agent' ? state.user.id : '', 'id', 'fullName')}</select></div>
      <div class="field"><label for="int-direction">Direction</label><select id="int-direction" name="directionId"><option value="">Non précisée</option>${optionTags(options.directions)}</select></div>
      <div class="field"><label for="int-service">Service</label><select id="int-service" name="serviceId" data-dependent="int-direction"><option value="">Non précisé</option>${optionTags(options.services)}</select></div>
      <div class="field full"><label for="int-object">Objet du courrier<span class="required">*</span></label><input id="int-object" name="object" type="text" required maxlength="500"></div>
      <div class="field full"><label for="int-notes">Notes internes</label><textarea id="int-notes" name="notes" maxlength="3000"></textarea></div>
      <div class="field full"><label for="int-files">Pièces jointes</label><div class="file-drop"><input id="int-files" name="files" type="file" multiple><small>${attachmentLimitHint()}</small></div></div>
    </div><div class="form-actions"><button class="btn btn-orange" type="submit">${icon('check', 16)} Enregistrer</button><button class="btn btn-outline" type="reset">${icon('plus', 16)} Nouveau</button></div></form></div></section>
    <section class="panel registry-panel"><div class="registry-toolbar"><select id="int-status" class="toolbar-select"><option value="all">Tous les statuts</option><option value="active">Non archivés</option><option value="new">À traiter</option><option value="processing">En traitement</option><option value="archived">Archivés</option></select><select id="int-sort" class="toolbar-select"><option value="newest">Plus récents</option><option value="oldest">Plus anciens</option></select><span class="toolbar-spacer"></span><button class="btn btn-outline btn-sm" data-action="archive-selected">${icon('archive', 14)} Archiver</button><button class="btn btn-outline btn-sm" data-action="delete-selected">${icon('trash', 14)}</button><button class="btn btn-outline btn-sm" data-action="export-internal-csv">${icon('download', 14)}</button></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Expéditeur</th><th>Destinataire</th><th class="ellipsis">Objet</th><th>Statut</th><th>Option</th></tr></thead><tbody id="internal-list"><tr><td colspan="6"><div class="loading-block"><span class="spinner"></span>Chargement du registre…</div></td></tr></tbody></table></div><div id="internal-footer" class="table-footer"><span>Chargement…</span></div></section>
  </div></div></div>`;
  bindInternal();
  await loadInternalList();
}
function bindInternal() {
  $('#internal-form').addEventListener('submit', event => saveInternal(event));
  $('#internal-form').addEventListener('reset', () => setTimeout(() => { $('#int-mailDate').value = todayISO(); if (state.user.role === 'agent') $('#int-assignedTo').value = state.user.id; }, 0));
  $('#internal-list').addEventListener('change', event => {
    if (!event.target.matches('.row-select')) return;
    if (event.target.checked) state.internal.selected.add(event.target.dataset.id); else state.internal.selected.delete(event.target.dataset.id);
    event.target.closest('tr').classList.toggle('selected', event.target.checked);
  });
  $('#int-status').addEventListener('change', event => { state.internal.status = event.target.value; state.internal.page = 1; loadInternalList(); });
  $('#int-sort').addEventListener('change', event => { state.internal.sort = event.target.value; loadInternalList(); });
}
async function saveInternal(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  try {
    const mail = await createMail({ type: 'internal', senderService: data.senderService.trim(), recipientService: data.recipientService.trim(), mailDate: data.mailDate, assignedTo: data.assignedTo, directionId: data.directionId, serviceId: data.serviceId, object: data.object.trim(), notes: data.notes.trim(), status: 'new' });
    await addAttachments(mail.id, data.files);
    form.reset();
    $('#int-mailDate').value = todayISO();
    if (state.user.role === 'agent') $('#int-assignedTo').value = state.user.id;
    await loadInternalList();
    toast(`Le courrier interne ${mail.reference} a été enregistré.`);
  } catch (error) { toast(error.message, 'error'); }
}
async function loadInternalList() {
  const mails = (await getAll('mails')).filter(mail => mail.type === 'internal');
  let list = mails;
  if (state.internal.status === 'active') list = list.filter(mail => mail.status !== 'archived');
  else if (state.internal.status !== 'all') list = list.filter(mail => mail.status === state.internal.status);
  list = filteredMails(list, state.internal);
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / state.internal.pageSize));
  state.internal.page = Math.min(state.internal.page, pages);
  const items = list.slice((state.internal.page - 1) * state.internal.pageSize, state.internal.page * state.internal.pageSize);
  $('#internal-list').innerHTML = items.length ? items.map(mail => `<tr><td><span class="cell-title">${esc(formatDate(mail.mailDate))}</span><div class="cell-sub">${esc(mail.reference)}</div></td><td class="ellipsis">${esc(mail.senderService)}</td><td class="ellipsis">${esc(mail.recipientService)}</td><td class="ellipsis">${esc(mail.object)}</td><td>${badge(mail.status)}</td><td>${mailActions(mail)}</td></tr>`).join('') : `<tr><td colspan="6">${emptyState('Aucun courrier interne', 'Enregistrez une communication entre services.')}</td></tr>`;
  $('#internal-footer').innerHTML = `<span>${total} courrier(s) · Page ${state.internal.page} / ${pages}</span><div class="pagination">${pagination(total, state.internal.page, state.internal.pageSize)}</div>`;
}

async function openEditMail(id) {
  const mail = await getOne('mails', id);
  if (!mail) return toast('Courrier introuvable.', 'error');
  if (!canEditMail(mail)) return toast('Vous n’êtes pas autorisé à modifier ce courrier.', 'error');
  const options = await getFormOptions();
  let fields = '';
  if (mail.type === 'incoming') fields = `
    <div class="field full"><label for="ed-sender">Expéditeur<span class="required">*</span></label><textarea id="ed-sender" name="sender" required maxlength="500">${esc(mail.sender)}</textarea></div>
    <div class="field"><label for="ed-object">Objet<span class="required">*</span></label><input id="ed-object" name="object" required maxlength="500" value="${esc(mail.object)}"></div>
    <div class="field"><label for="ed-creationNumber">N° création</label><input id="ed-creationNumber" name="creationNumber" maxlength="80" value="${esc(mail.creationNumber || '')}"></div>
    <div class="field"><label for="ed-creationDate">Date création</label><input id="ed-creationDate" name="creationDate" type="date" value="${esc(mail.creationDate || '')}"></div>
    <div class="field"><label for="ed-arrivalDate">Date d’arrivée<span class="required">*</span></label><input id="ed-arrivalDate" name="arrivalDate" type="date" required value="${esc(mail.arrivalDate)}"></div>
    <div class="field"><label for="ed-arrivalTime">Heure d’arrivée</label><input id="ed-arrivalTime" name="arrivalTime" type="time" value="${esc(mail.arrivalTime || '')}"></div>
    <div class="field"><label for="ed-direction">Direction</label><select id="ed-direction" name="directionId"><option value="">Non imputé</option>${optionTags(options.directions, mail.directionId)}</select></div>
    <div class="field"><label for="ed-service">Service</label><select id="ed-service" name="serviceId" data-dependent="ed-direction"><option value="">Non précisé</option>${optionTags(options.services, mail.serviceId)}</select></div>
    <div class="field"><label for="ed-assignedTo">Agent chargé du suivi</label><select id="ed-assignedTo" name="assignedTo"><option value="">Non assigné</option>${optionTags(options.agents, mail.assignedTo, 'id', 'fullName')}</select></div>
    <div class="field"><label for="ed-status">Statut</label><select id="ed-status" name="status">${mail.status === 'archived' ? '<option value="archived" selected>Archivé</option>' : ''}<option value="new" ${mail.status === 'new' ? 'selected' : ''}>À traiter</option><option value="processing" ${mail.status === 'processing' ? 'selected' : ''}>En traitement</option></select></div>`;
  else if (mail.type === 'outgoing') fields = `
    <div class="field full"><label for="ed-object">Objet<span class="required">*</span></label><input id="ed-object" name="object" required maxlength="500" value="${esc(mail.object)}"></div>
    <div class="field"><label for="ed-initiatorSelection">Sélection de l’initiateur</label><input id="ed-initiatorSelection" name="initiatorSelection" maxlength="180" value="${esc(mail.initiatorSelection || '')}"></div>
    <div class="field"><label for="ed-nature">Nature</label><select id="ed-nature" name="nature">${['Note de service', 'Lettre administrative', 'Convocation', 'Réponse', 'Invitation', 'Autre'].map(value => `<option ${value === mail.nature ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
    <div class="field"><label for="ed-direction">Imputation</label><select id="ed-direction" name="directionId" required><option value="">Sélectionner…</option>${optionTags(options.directions, mail.directionId)}</select></div>
    <div class="field"><label for="ed-assignedTo">Imputer à</label><select id="ed-assignedTo" name="assignedTo"><option value="">Non assigné</option>${optionTags(options.agents, mail.assignedTo, 'id', 'fullName')}</select></div>
    <div class="field"><label for="ed-initiationDate">Date d’initiation</label><input id="ed-initiationDate" name="initiationDate" type="date" value="${esc(mail.initiationDate || '')}"></div>
    <div class="field"><label for="ed-dueDate">Date d’imputation</label><input id="ed-dueDate" name="dueDate" type="date" value="${esc(mail.dueDate || '')}"></div>
    <div class="field"><label for="ed-status">Statut</label><select id="ed-status" name="status">${mail.status === 'archived' ? '<option value="archived" selected>Archivé</option>' : ''}<option value="draft" ${mail.status === 'draft' ? 'selected' : ''}>Brouillon</option><option value="assigned" ${mail.status === 'assigned' ? 'selected' : ''}>En cours</option><option value="processing" ${mail.status === 'processing' ? 'selected' : ''}>En traitement</option></select></div>
    <div class="field full"><span class="field-label">Qualification</span><div class="check-row"><label><input type="checkbox" name="important" ${mail.important ? 'checked' : ''}> Important</label><label><input type="checkbox" name="urgent" ${mail.urgent ? 'checked' : ''}> Urgent</label><label><input type="checkbox" name="confidential" ${mail.confidential ? 'checked' : ''}> Confidentiel</label></div></div>`;
  else fields = `
    <div class="field full"><label for="ed-object">Objet<span class="required">*</span></label><input id="ed-object" name="object" required maxlength="500" value="${esc(mail.object)}"></div>
    <div class="field"><label for="ed-senderService">Service expéditeur<span class="required">*</span></label><input id="ed-senderService" name="senderService" required maxlength="180" value="${esc(mail.senderService)}"></div>
    <div class="field"><label for="ed-recipientService">Service destinataire<span class="required">*</span></label><input id="ed-recipientService" name="recipientService" required maxlength="180" value="${esc(mail.recipientService)}"></div>
    <div class="field"><label for="ed-mailDate">Date</label><input id="ed-mailDate" name="mailDate" type="date" value="${esc(mail.mailDate || '')}"></div>
    <div class="field"><label for="ed-assignedTo">Agent chargé du suivi</label><select id="ed-assignedTo" name="assignedTo"><option value="">Non assigné</option>${optionTags(options.agents, mail.assignedTo, 'id', 'fullName')}</select></div>
    <div class="field"><label for="ed-direction">Direction</label><select id="ed-direction" name="directionId"><option value="">Non précisée</option>${optionTags(options.directions, mail.directionId)}</select></div>
    <div class="field"><label for="ed-service">Service</label><select id="ed-service" name="serviceId" data-dependent="ed-direction"><option value="">Non précisé</option>${optionTags(options.services, mail.serviceId)}</select></div>
    <div class="field"><label for="ed-status">Statut</label><select id="ed-status" name="status">${mail.status === 'archived' ? '<option value="archived" selected>Archivé</option>' : ''}<option value="new" ${mail.status === 'new' ? 'selected' : ''}>À traiter</option><option value="processing" ${mail.status === 'processing' ? 'selected' : ''}>En traitement</option></select></div>`;
  openModal({
    title: `Modifier ${mail.reference}`, subtitle: typeLabel(mail.type), size: 'modal-lg',
    body: `<form id="edit-mail-form"><input type="hidden" name="id" value="${mail.id}"><div class="form-grid">${fields}<div class="field full"><label for="ed-notes">Notes internes</label><textarea id="ed-notes" name="notes" maxlength="3000">${esc(mail.notes || '')}</textarea></div><div class="field full"><label for="ed-files">Ajouter des pièces jointes</label><div class="file-drop"><input id="ed-files" name="files" type="file" multiple><small>Les fichiers déjà joints sont conservés.</small></div></div></div></form>`,
    footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn btn-teal" type="submit" form="edit-mail-form">${icon('save', 15)} Enregistrer les modifications</button>`
  });
  $('#edit-mail-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const update = { object: data.object.trim(), notes: data.notes.trim(), status: data.status, directionId: data.directionId || '', serviceId: data.serviceId || '', assignedTo: data.assignedTo || '' };
      if (mail.type === 'incoming') Object.assign(update, { sender: data.sender.trim(), creationNumber: data.creationNumber, creationDate: data.creationDate, arrivalDate: data.arrivalDate, arrivalTime: data.arrivalTime, arrivalDateTime: `${data.arrivalDate}T${data.arrivalTime || '00:00'}:00` });
      if (mail.type === 'outgoing') Object.assign(update, { initiatorSelection: data.initiatorSelection, nature: data.nature, initiationDate: data.initiationDate, dueDate: data.dueDate, important: data.important === 'on', urgent: data.urgent === 'on', confidential: data.confidential === 'on' });
      if (mail.type === 'internal') Object.assign(update, { senderService: data.senderService.trim(), recipientService: data.recipientService.trim(), mailDate: data.mailDate });
      await updateMail({ ...mail, ...update });
      await addAttachments(mail.id, data.files);
      closeModal();
      await renderCurrentView();
      toast('Le courrier a été mis à jour.');
    } catch (error) { toast(error.message, 'error'); }
  });
}

async function handleAttachmentAction(action, id) {
  const all = await getAll('attachments');
  let file = all.find(item => item.id === id);
  if (!file) return toast('Pièce jointe introuvable.', 'error');
  if (isCloud() && !file.blob) {
    try {
      const blob = await cloudClient().getAttachmentBlob(file.id);
      file = { ...file, blob };
      await localPutOne('attachments', file);
    } catch (error) {
      if (error?.status === 0 || !navigator.onLine) {
        const cached = await localGetOne('attachments', file.id);
        if (cached?.blob) file = cached;
        else throw new Error('Ce fichier n’est pas disponible dans la copie locale. Reconnectez-vous pour le consulter.');
      } else throw error;
    }
  }
  if (!file.blob) return toast('Ce fichier n’est pas disponible dans la copie locale. Reconnectez-vous pour le consulter.', 'error');
  const url = URL.createObjectURL(file.blob);
  if (action === 'download-attachment') {
    downloadBlob(file.blob, file.name);
    URL.revokeObjectURL(url);
    return;
  }
  state.objectUrls.push(url);
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isText = file.type.startsWith('text/');
  const body = isImage ? `<img src="${url}" alt="${esc(file.name)}" style="max-width:100%;max-height:65vh;object-fit:contain;margin:auto;display:block">` : isPdf ? `<iframe src="${url}" title="${esc(file.name)}" style="width:100%;height:65vh;border:0"></iframe>` : isText ? `<iframe src="${url}" title="${esc(file.name)}" style="width:100%;height:65vh;border:1px solid var(--line);border-radius:6px"></iframe>` : `<div class="empty-state"><div class="empty-icon">${icon('file', 28)}</div><h3>Aperçu indisponible</h3><p>Ce type de fichier doit être téléchargé pour être consulté.</p><button class="btn btn-teal" data-action="download-attachment" data-id="${id}">${icon('download', 16)} Télécharger</button></div>`;
  openModal({ title: file.name, subtitle: `${formatBytes(file.size)} · Aperçu local`, body, size: 'modal-lg', footer: `<button class="btn btn-outline" data-action="close-modal">Fermer</button><button class="btn btn-teal" data-action="download-attachment" data-id="${id}">${icon('download', 15)} Télécharger</button>` });
}

async function printMail(id) {
  const mail = await getOne('mails', id);
  if (!mail) return;
  const [directions, services, users] = await Promise.all([getAll('directions'), getAll('services'), getAll('users')]);
  const direction = directions.find(item => item.id === mail.directionId);
  const service = services.find(item => item.id === mail.serviceId);
  const agent = users.find(item => item.id === mail.assignedTo);
  const rows = [
    ['Référence', mail.reference], ['Type', typeLabel(mail.type)], ['Objet', mail.object],
    ['Expéditeur / Initiateur', mail.sender || mail.initiator || mail.senderService],
    ['Destinataire interne', mail.recipientService], ['Date', mail.arrivalDate || mail.initiationDate || mail.mailDate],
    ['Direction', direction?.name], ['Service', service?.name], ['Agent chargé du suivi', agent?.fullName],
    ['Statut', statusLabel(mail.status)], ['Notes', mail.notes]
  ].filter(([, value]) => value);
  openModal({ title: 'Fiche du courrier', subtitle: 'Document prêt à imprimer', size: 'modal-lg', body: `<div class="print-area"><div style="text-align:center;border-bottom:2px solid #222;padding-bottom:15px;margin-bottom:18px"><strong style="font-size:18px">${esc(state.settings.organization)}</strong><div>${esc(state.settings.city || '')}</div><h3 style="margin:12px 0 0">FICHE DE COURRIER</h3></div><div class="detail-grid">${rows.map(([label, value]) => `<div class="detail-item ${['Objet', 'Notes', 'Direction'].includes(label) ? 'full' : ''}"><label>${esc(label)}</label><div class="detail-value">${esc(value)}</div></div>`).join('')}</div><p style="margin-top:28px;font-size:11px;color:#666">Édité le ${esc(new Date().toLocaleString('fr-FR'))} · ${esc(state.user.fullName)}</p></div>`, footer: `<button class="btn btn-outline" data-action="close-modal">Fermer</button><button class="btn btn-teal" data-action="window-print">${icon('print', 15)} Imprimer</button>` });
}

async function exportMailsCSV(type = 'all') {
  let mails = await getAll('mails');
  if (type !== 'all') mails = mails.filter(mail => mail.type === type);
  mails.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const headers = ['Référence', 'Type', 'Date', 'Objet', 'Expéditeur / Initiateur', 'Nature / Canal', 'Direction', 'Agent', 'Statut', 'Notes'];
  const users = await getAll('users');
  const directions = await getAll('directions');
  const quote = value => {
    let text = String(value ?? '');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = mails.map(mail => [
    mail.reference, typeLabel(mail.type), mail.arrivalDate || mail.initiationDate || mail.mailDate || String(mail.createdAt).slice(0, 10),
    mail.object, mail.sender || mail.initiator || mail.senderService, mail.nature || mail.arrivalChannel || mail.recipientService,
    directions.find(item => item.id === mail.directionId)?.name || '', users.find(item => item.id === mail.assignedTo)?.fullName || '',
    statusLabel(mail.status), mail.notes || ''
  ]);
  const csv = '\uFEFF' + [headers, ...rows].map(row => row.map(quote).join(';')).join('\r\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `registre-courriers-${type === 'all' ? 'complet' : type}-${todayISO()}.csv`);
  toast(`${mails.length} courrier(s) exporté(s) au format CSV.`);
}

async function renderSettings(container) {
  const renderSequence = ++settingsRenderSequence;
  const admin = canManageSettings();
  const tabs = [
    ['directions', 'building', 'Directions'],
    ['services', 'folder', 'Services'],
    ...(admin ? [['users', 'users', 'Comptes']] : []),
    ['organization', 'database', 'Organisation et sauvegardes']
  ];
  if (!tabs.some(tab => tab[0] === state.settingsTab)) state.settingsTab = 'directions';
  container.innerHTML = `<div class="view">${pageHeader('Paramètres', 'Gestion des paramètres')}<div class="settings-body"><div class="settings-header"><div><h2>Gestion des paramètres</h2><p class="setting-note">${admin ? 'Configurez votre structure, vos comptes et vos sauvegardes.' : 'Consultation des directions et services de la mairie.'}</p></div><button class="btn btn-outline" data-action="reload-page">${icon('refresh', 15)} Actualiser</button></div><div class="settings-tabs">${tabs.map(([id, iconName, label]) => `<button class="settings-tab ${state.settingsTab === id ? 'active' : ''}" data-action="settings-tab" data-tab="${id}">${icon(iconName, 16)} ${label}</button>`).join('')}</div><div id="settings-content"><div class="loading-block"><span class="spinner"></span>Chargement des paramètres…</div></div></div></div>`;
  const renderers = { directions: renderDirectionsSettings, services: renderServicesSettings, users: renderUsersSettings, organization: renderOrganizationSettings };
  await renderers[state.settingsTab]($('#settings-content'), renderSequence);
}

async function renderDirectionsSettings(container, renderSequence = settingsRenderSequence) {
  const [directions, services, mails] = await Promise.all([getAll('directions'), getAll('services'), getAll('mails')]);
  if (renderSequence !== settingsRenderSequence) return;
  directions.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (!state.selectedDirection || !directions.some(item => item.id === state.selectedDirection)) state.selectedDirection = directions[0]?.id || null;
  const selected = directions.find(item => item.id === state.selectedDirection);
  const subDirections = services.filter(service => service.directionId === state.selectedDirection).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const admin = canManageSettings();
  container.innerHTML = `<div class="settings-layout">
    <section class="panel"><div class="panel-heading"><div><h2>Les directions centrales et administratives</h2><p>${directions.length} direction(s) enregistrée(s)</p></div></div><div class="panel-body"><div class="list-box">${directions.map(direction => `<div class="list-box-item ${direction.id === state.selectedDirection ? 'selected' : ''}"><button class="btn btn-ghost btn-sm" data-action="select-direction" data-id="${direction.id}" style="flex:1;justify-content:flex-start;text-align:left;white-space:normal">${esc(direction.name)}</button>${admin ? `<div class="item-actions"><button class="icon-button" data-action="edit-direction" data-id="${direction.id}" title="Modifier">${icon('edit', 14)}</button><button class="icon-button" data-action="delete-direction" data-id="${direction.id}" title="Supprimer">${icon('trash', 14)}</button></div>` : ''}</div>`).join('') || emptyState('Aucune direction', 'Ajoutez une direction pour commencer.', 'building')}</div>${admin ? `<form id="direction-form" class="settings-form" style="margin-top:14px"><div class="field"><label for="direction-name">Nouvelle direction<span class="required">*</span></label><input id="direction-name" name="name" type="text" required maxlength="180" placeholder="Libellé de la direction"></div><div class="form-actions"><button class="btn btn-green" type="submit">${icon('plus', 15)} Enregistrer la direction</button></div></form>` : ''}</div></section>
    <section class="panel"><div class="panel-heading"><div><h2>Les sous-directions</h2><p>${selected ? esc(selected.name) : 'Sélectionnez une direction'}</p></div></div><div class="panel-body">${selected ? `<div class="list-box" style="max-height:310px">${subDirections.map(service => `<div class="list-box-item"><div class="item-main"><strong>${esc(service.name)}</strong><span>Sous-direction</span></div>${admin ? `<div class="item-actions"><button class="icon-button" data-action="edit-service" data-id="${service.id}" title="Modifier">${icon('edit', 14)}</button><button class="icon-button" data-action="delete-service" data-id="${service.id}" title="Supprimer">${icon('trash', 14)}</button></div>` : ''}</div>`).join('') || emptyState('Aucune sous-direction', 'Ajoutez une sous-direction à cette direction.')}</div>${admin ? `<form id="subdirection-form" class="settings-form" style="margin-top:14px"><input type="hidden" name="directionId" value="${selected.id}"><div class="field"><label for="subdirection-name">Libellé de la sous-direction<span class="required">*</span></label><input id="subdirection-name" name="name" type="text" required maxlength="180"></div><div class="form-actions"><button class="btn btn-green" type="submit">${icon('plus', 15)} Enregistrer</button></div></form>` : ''}` : `<p class="setting-note">Créez d’abord une direction.</p>`}</div></section>
  </div>`;
  if (admin) {
    container.querySelector('#direction-form').addEventListener('submit', async event => {
      event.preventDefault();
      const name = new FormData(event.currentTarget).get('name').trim();
      if (!name) return;
      try {
        const direction = { id: uid('dir'), name: name.toUpperCase(), createdAt: nowISO() };
        await putOne('directions', direction);
        state.selectedDirection = direction.id;
        event.currentTarget.reset();
        await renderDirectionsSettings(container);
        toast('Direction enregistrée.');
      } catch (error) { toast(error.message, 'error'); }
    });
    container.querySelector('#subdirection-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      if (!data.name.trim()) return;
      try {
        await putOne('services', { id: uid('srv'), name: data.name.trim(), directionId: data.directionId, kind: 'subdirection', createdAt: nowISO() });
        event.currentTarget.reset();
        await renderDirectionsSettings(container);
        toast('Sous-direction enregistrée.');
      } catch (error) { toast(error.message, 'error'); }
    });
  }
}

async function renderServicesSettings(container, renderSequence = settingsRenderSequence) {
  const [services, directions, mails] = await Promise.all([getAll('services'), getAll('directions'), getAll('mails')]);
  if (renderSequence !== settingsRenderSequence) return;
  services.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  directions.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const admin = canManageSettings();
  container.innerHTML = `<div class="settings-layout"><section class="panel"><div class="panel-heading"><div><h2>Services de la mairie</h2><p>${services.length} service(s) / sous-direction(s)</p></div></div><div class="panel-body"><div class="list-box">${services.map(service => `<div class="list-box-item"><div class="item-main"><strong>${esc(service.name)}</strong><span>${esc(directions.find(direction => direction.id === service.directionId)?.name || 'Sans direction')}</span></div>${admin ? `<div class="item-actions"><button class="icon-button" data-action="edit-service" data-id="${service.id}" title="Modifier">${icon('edit', 14)}</button><button class="icon-button" data-action="delete-service" data-id="${service.id}" title="Supprimer">${icon('trash', 14)}</button></div>` : ''}</div>`).join('') || emptyState('Aucun service', 'Ajoutez un service ou une sous-direction.', 'folder')}</div></div></section>
  ${admin ? `<section class="panel"><div class="panel-heading"><h2>Ajouter un service</h2></div><div class="panel-body"><form id="service-form" class="settings-form"><div class="field"><label for="service-direction">Direction<span class="required">*</span></label><select id="service-direction" name="directionId" required><option value="">Sélectionner…</option>${optionTags(directions)}</select></div><div class="field"><label for="service-name">Libellé du service<span class="required">*</span></label><input id="service-name" name="name" type="text" required maxlength="180"></div><div class="field"><label for="service-kind">Type</label><select id="service-kind" name="kind"><option value="service">Service</option><option value="subdirection">Sous-direction</option></select></div><button class="btn btn-green" type="submit">${icon('plus', 15)} Enregistrer le service</button></form><p class="setting-note" style="margin-top:15px">Les services sont proposés dans les formulaires d’imputation des courriers.</p></div></section>` : ''}</div>`;
  if (admin) container.querySelector('#service-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!data.name.trim()) return;
    try {
      await putOne('services', { id: uid('srv'), name: data.name.trim(), directionId: data.directionId, kind: data.kind, createdAt: nowISO() });
      event.currentTarget.reset();
      await renderServicesSettings(container);
      toast('Service enregistré.');
    } catch (error) { toast(error.message, 'error'); }
  });
}

async function renderUsersSettings(container, renderSequence = settingsRenderSequence) {
  if (!canManageSettings()) return container.innerHTML = `<div class="no-permission">${icon('lock', 36)}<h2>Accès réservé</h2><p>Seul un administrateur peut gérer les comptes.</p></div>`;
  const users = (await getAll('users')).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  if (renderSequence !== settingsRenderSequence) return;
  container.innerHTML = `<div class="settings-layout"><section class="panel"><div class="panel-heading"><div><h2>Comptes administrateurs et agents</h2><p>${users.length} compte(s) · ${users.filter(user => user.active).length} actif(s)</p></div></div><div class="panel-body"><div class="list-box">${users.map(user => `<div class="list-box-item"><div class="avatar" style="background:#e6f3f8">${initials(user.fullName)}</div><div class="item-main"><strong>${esc(user.fullName)}</strong><span>@${esc(user.username)} · Créé le ${esc(formatDate(user.createdAt))}</span></div><span class="badge ${user.role === 'admin' ? 'badge-admin' : 'badge-agent'}">${user.role === 'admin' ? 'Administrateur' : 'Agent'}</span>${!user.active ? '<span class="badge badge-inactive">Désactivé</span>' : ''}<div class="item-actions"><button class="icon-button" data-action="edit-user" data-id="${user.id}" title="Modifier">${icon('edit', 14)}</button><button class="icon-button" data-action="reset-password" data-id="${user.id}" title="Réinitialiser le mot de passe">${icon('key', 14)}</button><button class="icon-button" data-action="toggle-user" data-id="${user.id}" title="${user.active ? 'Désactiver' : 'Activer'}">${icon(user.active ? 'lock' : 'checkCircle', 14)}</button></div></div>`).join('')}</div></div></section>
  <section class="panel"><div class="panel-heading"><h2>Créer un compte</h2></div><div class="panel-body"><form id="user-form" class="settings-form"><div class="field"><label for="new-fullName">Nom et prénom<span class="required">*</span></label><input id="new-fullName" name="fullName" type="text" required maxlength="100" autocomplete="off"></div><div class="field"><label for="new-username">Nom d’utilisateur<span class="required">*</span></label><input id="new-username" name="username" type="text" required maxlength="50" autocomplete="off"></div><div class="field"><label for="new-password">Mot de passe<span class="required">*</span></label><input id="new-password" name="password" type="password" required minlength="8" autocomplete="new-password"><div class="field-hint">8 caractères minimum.</div></div><div class="field"><label for="new-role">Rôle<span class="required">*</span></label><select id="new-role" name="role"><option value="agent">Agent</option><option value="admin">Administrateur</option></select></div><button class="btn btn-green" type="submit">${icon('plus', 15)} Créer le compte</button></form><div class="auth-note" style="margin:15px 0 0">Communiquez les identifiants directement à l’agent. Ils ne sont stockés que sous forme hachée dans cette application.</div></div></section></div>`;
  container.querySelector('#user-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      if (await userExists(data.username)) throw new Error('Ce nom d’utilisateur est déjà utilisé.');
      const user = await makeUser({ fullName: data.fullName, username: data.username, password: data.password, role: data.role });
      await putOne('users', user);
      form.reset();
      await renderUsersSettings(container);
      toast(`Le compte ${user.role === 'admin' ? 'administrateur' : 'agent'} a été créé.`);
    } catch (error) { toast(error.message, 'error'); }
  });
}

async function renderOrganizationSettings(container) {
  const admin = canManageSettings();
  const cloudMode = isCloud();
  const storageTitle = cloudMode ? 'Stockage cloud PostgreSQL :' : 'Stockage local :';
  const storageText = cloudMode ? 'les courriers sont enregistrés dans PostgreSQL et les pièces jointes dans Vercel Blob. Une copie locale permet de consulter les dernières données sans connexion ; les modifications nécessitent le cloud.' : 'les courriers et les pièces jointes sont conservés dans ce navigateur, sur cet ordinateur. Pensez à exporter une sauvegarde avant de changer de poste ou de supprimer l’application.';
  container.innerHTML = `<div class="settings-layout"><section class="panel"><div class="panel-heading"><div><h2>Identité de la mairie</h2><p>Ces informations apparaissent dans l’application et les fiches imprimées.</p></div></div><div class="panel-body"><form id="organization-form" class="settings-form"><div class="field"><label for="org-name">Nom de la mairie<span class="required">*</span></label><input id="org-name" name="organization" type="text" required maxlength="120" value="${esc(state.settings.organization)}" ${admin ? '' : 'readonly'}></div><div class="field"><label for="org-city">Ville / commune</label><input id="org-city" name="city" type="text" maxlength="100" value="${esc(state.settings.city)}" ${admin ? '' : 'readonly'}></div>${admin ? `<button class="btn btn-teal" type="submit">${icon('save', 15)} Enregistrer les informations</button>` : ''}</form><div class="auth-note" style="margin:18px 0 0"><strong>${storageTitle}</strong> ${storageText}</div></div></section>
  <section class="panel"><div class="panel-heading"><div><h2>À propos du stockage</h2><p>Application ${APP_VERSION}</p></div></div><div class="panel-body"><div style="display:grid;gap:14px"><div style="display:flex;gap:11px;align-items:center">${icon('database', 22)}<div><strong style="font-size:12px">${cloudMode ? 'PostgreSQL · Vercel Blob' : 'IndexedDB'}</strong><div class="setting-note">${cloudMode ? 'Base cloud et fichiers hébergés' : 'Base locale du navigateur'}</div></div></div><div style="display:flex;gap:11px;align-items:center">${icon(cloudMode ? 'refresh' : 'wifiOff', 22)}<div><strong style="font-size:12px">${cloudMode ? 'Copie locale de secours' : 'Aucune connexion requise'}</strong><div class="setting-note">${cloudMode ? 'Consultation du cache hors ligne, écriture en ligne' : 'Aucune donnée envoyée à un serveur externe'}</div></div></div><div style="display:flex;gap:11px;align-items:center">${icon('shield', 22)}<div><strong style="font-size:12px">Mots de passe hachés</strong><div class="setting-note">PBKDF2 · SHA-256 · 120 000 itérations</div></div></div></div></div></section></div>
  ${admin ? `<div class="backup-grid" style="margin-top:17px"><section class="panel backup-card"><div class="backup-icon">${icon('download', 24)}</div><h3>Exporter une sauvegarde</h3><p>Téléchargez un fichier JSON contenant les comptes, paramètres, courriers et pièces jointes.</p><button class="btn btn-teal" data-action="export-backup">${icon('download', 16)} Exporter maintenant</button></section><section class="panel backup-card"><div class="backup-icon">${icon('upload', 24)}</div><h3>Restaurer une sauvegarde</h3><p>Remplacez les données actuelles par le contenu d’un fichier de sauvegarde JSON.</p><label class="btn btn-green" for="import-backup">${icon('upload', 16)} Choisir un fichier</label><input id="import-backup" type="file" accept="application/json,.json" class="hidden"></section><section class="panel backup-card danger-zone" style="grid-column:1/-1"><div class="backup-icon">${icon('alert', 24)}</div><h3>Réinitialiser l’application</h3><p>${cloudMode ? 'Efface définitivement toutes les archives cloud, les comptes, les pièces jointes et les paramètres.' : 'Efface définitivement tous les comptes, courriers, pièces jointes et paramètres de cet ordinateur.'}</p><button class="btn btn-red" data-action="reset-application">${icon('trash', 16)} Effacer toutes les données</button></section></div>` : ''}`;
  container.querySelector('#organization-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await saveSettings({ ...state.settings, organization: data.organization.trim().toUpperCase(), city: data.city.trim() });
      state.settings = await getSettings();
      renderShell();
      await renderCurrentView();
      toast('Les informations de la mairie ont été mises à jour.');
    } catch (error) { toast(error.message, 'error'); }
  });
  $('#import-backup')?.addEventListener('change', event => importBackup(event.target.files[0]));
}

async function editDirection(id) {
  const direction = await getOne('directions', id);
  if (!direction) return;
  openNameModal({ title: 'Modifier la direction', label: 'Libellé de la direction', value: direction.name, onSave: async name => { await putOne('directions', { ...direction, name: name.toUpperCase(), updatedAt: nowISO() }); await renderCurrentView(); toast('Direction mise à jour.'); } });
}
async function deleteDirection(id) {
  const direction = await getOne('directions', id);
  if (!direction) return;
  const [services, mails] = await Promise.all([getAll('services'), getAll('mails')]);
  if (services.some(service => service.directionId === id) || mails.some(mail => mail.directionId === id)) return toast('Cette direction est utilisée. Retirez ses services et réaffectez les courriers avant de la supprimer.', 'error');
  if (!await askConfirm({ title: 'Supprimer la direction', message: `Supprimer définitivement « ${direction.name} » ?`, confirmLabel: 'Supprimer la direction', danger: true })) return;
  await deleteOne('directions', id);
  state.selectedDirection = null;
  await renderCurrentView();
  toast('Direction supprimée.');
}
async function editService(id) {
  const service = await getOne('services', id);
  if (!service) return;
  const directions = await getAll('directions');
  openModal({ title: 'Modifier le service', size: 'modal-sm', body: `<form id="service-edit-form"><input type="hidden" name="id" value="${service.id}"><div class="settings-form"><div class="field"><label for="se-name">Libellé<span class="required">*</span></label><input id="se-name" name="name" required maxlength="180" value="${esc(service.name)}"></div><div class="field"><label for="se-direction">Direction<span class="required">*</span></label><select id="se-direction" name="directionId" required>${optionTags(directions, service.directionId)}</select></div><div class="field"><label for="se-kind">Type</label><select id="se-kind" name="kind"><option value="service" ${service.kind === 'service' ? 'selected' : ''}>Service</option><option value="subdirection" ${service.kind === 'subdirection' ? 'selected' : ''}>Sous-direction</option></select></div></div></form>`, footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn btn-teal" type="submit" form="service-edit-form">Enregistrer</button>` });
  $('#service-edit-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    await putOne('services', { ...service, name: data.name.trim(), directionId: data.directionId, kind: data.kind, updatedAt: nowISO() });
    closeModal(); await renderCurrentView(); toast('Service mis à jour.');
  });
}
async function deleteService(id) {
  const service = await getOne('services', id);
  if (!service) return;
  const mails = await getAll('mails');
  if (mails.some(mail => mail.serviceId === id)) return toast('Ce service est utilisé par au moins un courrier. Réaffectez le courrier avant de le supprimer.', 'error');
  if (!await askConfirm({ title: 'Supprimer le service', message: `Supprimer définitivement « ${service.name} » ?`, confirmLabel: 'Supprimer', danger: true })) return;
  await deleteOne('services', id); await renderCurrentView(); toast('Service supprimé.');
}

async function editUser(id) {
  const user = await getOne('users', id);
  if (!user) return;
  openModal({ title: 'Modifier le compte', subtitle: `@${user.username}`, size: 'modal-sm', body: `<form id="user-edit-form"><input type="hidden" name="id" value="${user.id}"><div class="settings-form"><div class="field"><label for="ue-fullName">Nom et prénom<span class="required">*</span></label><input id="ue-fullName" name="fullName" required maxlength="100" value="${esc(user.fullName)}"></div><div class="field"><label for="ue-role">Rôle</label><select id="ue-role" name="role"><option value="agent" ${user.role === 'agent' ? 'selected' : ''}>Agent</option><option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrateur</option></select></div><label class="check-row"><input type="checkbox" name="active" ${user.active ? 'checked' : ''}> Compte actif</label></div></form>`, footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn btn-teal" type="submit" form="user-edit-form">Enregistrer</button>` });
  $('#user-edit-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (user.id === state.user.id && (data.role !== 'admin' || !data.active)) throw new Error('Vous ne pouvez pas retirer vos propres droits administrateur ni désactiver votre compte.');
      if (user.role === 'admin' && data.role !== 'admin') {
        const admins = (await getAll('users')).filter(item => item.role === 'admin' && item.active);
        if (admins.length <= 1) throw new Error('Au moins un administrateur actif doit être conservé.');
      }
      await putOne('users', { ...user, fullName: data.fullName.trim(), role: data.role, active: data.active === 'on', updatedAt: nowISO() });
      if (user.id === state.user.id) { state.user = await getOne('users', user.id); sessionStorage.setItem('courriers_session', JSON.stringify(sessionPayload(state.user))); renderShell(); }
      closeModal(); await renderCurrentView(); toast('Compte mis à jour.');
    } catch (error) { toast(error.message, 'error'); }
  });
}
async function toggleUser(id) {
  const user = await getOne('users', id);
  if (!user) return;
  if (user.id === state.user.id) return toast('Vous ne pouvez pas désactiver votre propre compte.', 'error');
  if (user.active && user.role === 'admin') {
    const admins = (await getAll('users')).filter(item => item.role === 'admin' && item.active);
    if (admins.length <= 1) return toast('Au moins un administrateur actif doit être conservé.', 'error');
  }
  if (!await askConfirm({ title: user.active ? 'Désactiver le compte' : 'Activer le compte', message: `${user.active ? 'Désactiver' : 'Activer'} le compte de ${user.fullName} (@${user.username}) ?`, confirmLabel: user.active ? 'Désactiver' : 'Activer', danger: user.active })) return;
  await putOne('users', { ...user, active: !user.active, updatedAt: nowISO() });
  await renderCurrentView(); toast(user.active ? 'Compte désactivé.' : 'Compte activé.');
}
async function resetUserPassword(id) {
  const user = await getOne('users', id);
  if (!user) return;
  openModal({ title: 'Réinitialiser le mot de passe', subtitle: `${user.fullName} · @${user.username}`, size: 'modal-sm', body: `<form id="password-reset-form"><input type="hidden" name="id" value="${user.id}"><div class="settings-form"><div class="field"><label for="rp-password">Nouveau mot de passe<span class="required">*</span></label><input id="rp-password" name="password" type="password" required minlength="8" autocomplete="new-password"></div><div class="field"><label for="rp-confirm">Confirmer le mot de passe<span class="required">*</span></label><input id="rp-confirm" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password"></div></div></form>`, footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn btn-teal" type="submit" form="password-reset-form">Réinitialiser</button>` });
  $('#password-reset-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (data.password !== data.confirmPassword) return toast('Les deux mots de passe ne correspondent pas.', 'error');
    try {
      const salt = randomSalt();
      await putOne('users', { ...user, salt, passwordHash: await hashPassword(data.password, salt), updatedAt: nowISO() });
      closeModal(); toast('Mot de passe réinitialisé. Communiquez-le directement à l’agent.');
    } catch (error) { toast(error.message, 'error'); }
  });
}
async function openProfile() {
  openModal({ title: 'Mon profil', subtitle: state.user.role === 'admin' ? 'Administrateur' : 'Agent', size: 'modal-sm', body: `<div class="detail-grid"><div class="detail-item full"><label>Nom et prénom</label><div class="detail-value">${esc(state.user.fullName)}</div></div><div class="detail-item full"><label>Nom d’utilisateur</label><div class="detail-value">@${esc(state.user.username)}</div></div><div class="detail-item full"><label>Compte créé le</label><div class="detail-value">${esc(formatDate(state.user.createdAt))}</div></div></div><p class="setting-note" style="margin-top:18px">Pour modifier votre nom ou réinitialiser votre mot de passe, contactez l’administrateur de l’application.</p>`, footer: `<button class="btn btn-teal" data-action="close-modal">Fermer</button>` });
}

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
function dataUrlToBlob(dataUrl) {
  const value = String(dataUrl || '');
  const comma = value.indexOf(',');
  if (!value.startsWith('data:') || comma < 0) throw new Error('Le contenu d’une pièce jointe est invalide.');
  const header = value.slice(5, comma).split(';');
  const type = header.shift() || 'application/octet-stream';
  const base64 = header.includes('base64');
  const payload = value.slice(comma + 1);
  try {
    if (!base64) return new Blob([decodeURIComponent(payload)], { type });
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type });
  } catch {
    throw new Error('Le contenu d’une pièce jointe est invalide.');
  }
}
async function exportBackup() {
  if (!canManageSettings()) return toast('Seul un administrateur peut exporter une sauvegarde.', 'error');
  try {
    if (isCloud()) {
      const backup = await cloudClient().exportBackup();
      backup.data.attachments = await Promise.all(backup.data.attachments.map(async file => ({ ...file, dataUrl: await blobToDataURL(await cloudClient().getAttachmentBlob(file.id)) })));
      downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), `sauvegarde-cloud-courriers-${todayISO()}-${new Date().toTimeString().slice(0, 5).replace(':', 'h')}.json`);
      toast('Sauvegarde cloud complète téléchargée. Conservez-la dans un endroit sûr.');
      return;
    }
    const [users, directions, services, mails, attachments, meta] = await Promise.all([getAll('users'), getAll('directions'), getAll('services'), getAll('mails'), getAll('attachments'), getAll('meta')]);
    const serializedAttachments = await Promise.all(attachments.map(async file => {
      const { blob, ...rest } = file;
      return { ...rest, dataUrl: await blobToDataURL(blob) };
    }));
    const backup = { app: 'MairieCourriers', version: 1, exportedAt: nowISO(), data: { users, directions, services, mails, attachments: serializedAttachments, meta } };
    downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), `sauvegarde-courriers-${todayISO()}-${new Date().toTimeString().slice(0, 5).replace(':', 'h')}.json`);
    toast('Sauvegarde complète téléchargée. Conservez-la dans un endroit sûr.');
  } catch (error) { toast(error.message, 'error'); }
}
function typedConfirmation(word, title, message) {
  return new Promise(resolve => {
    openModal({ title, size: 'modal-sm', body: `<p class="confirm-message">${esc(message)}</p><div class="field" style="margin-top:15px"><label for="typed-confirm">Saisissez <strong>${esc(word)}</strong> pour confirmer</label><input id="typed-confirm" type="text" autocomplete="off"></div>`, footer: `<button class="btn btn-outline" data-action="close-modal">Annuler</button><button class="btn ${word === 'EFFACER' ? 'btn-red' : 'btn-teal'}" id="typed-action" disabled>${word === 'EFFACER' ? 'Effacer définitivement' : 'Restaurer les données'}</button>` });
    $('#typed-confirm').addEventListener('input', event => { $('#typed-action').disabled = event.target.value !== word; });
    $('#typed-action').addEventListener('click', () => { closeModal(); resolve(true); });
  });
}
async function importBackup(file) {
  if (!file) return;
  if (!canManageSettings()) return toast('Seul un administrateur peut restaurer une sauvegarde.', 'error');
  try {
    const backup = JSON.parse(await file.text());
    if (backup.app !== 'MairieCourriers' || backup.version !== 1 || !backup.data) throw new Error('Ce fichier n’est pas une sauvegarde valide de Gestion des courriers.');
    const data = backup.data;
    if (!Array.isArray(data.users) || !Array.isArray(data.directions) || !Array.isArray(data.services) || !Array.isArray(data.mails) || !Array.isArray(data.attachments) || !Array.isArray(data.meta)) throw new Error('Le contenu de la sauvegarde est incomplet.');
    const message = `Remplacer toutes les données actuelles par la sauvegarde du ${formatDateTime(backup.exportedAt)} (${data.mails.length} courrier(s), ${data.users.length} compte(s)) ?`;
    if (!await typedConfirmation('RESTAURER', 'Restaurer la sauvegarde', message)) return;
    if (isCloud()) {
      await cloudClient().importBackup(backup);
      sessionStorage.removeItem('courriers_session');
      location.reload();
      return;
    }
    const attachments = await Promise.all(data.attachments.map(async item => ({ ...item, blob: dataUrlToBlob(item.dataUrl) })));
    const db = await openDB();
    const tx = db.transaction(['users', 'directions', 'services', 'mails', 'attachments', 'meta'], 'readwrite');
    ['users', 'directions', 'services', 'mails', 'attachments', 'meta'].forEach(name => tx.objectStore(name).clear());
    data.users.forEach(user => tx.objectStore('users').put(user));
    data.directions.forEach(direction => tx.objectStore('directions').put(direction));
    data.services.forEach(service => tx.objectStore('services').put(service));
    data.mails.forEach(mail => tx.objectStore('mails').put(mail));
    attachments.forEach(attachment => tx.objectStore('attachments').put(attachment));
    data.meta.forEach(item => tx.objectStore('meta').put(item));
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    sessionStorage.removeItem('courriers_session');
    location.reload();
  } catch (error) { toast(error.message, 'error'); }
}
async function resetApplication() {
  if (!canManageSettings()) return;
  if (!await typedConfirmation('EFFACER', 'Réinitialiser l’application', isCloud() ? 'Effacer définitivement toutes les archives cloud, les comptes, les pièces jointes, les directions et les paramètres ?' : 'Effacer définitivement tous les comptes, courriers, pièces jointes, directions et paramètres de cet ordinateur ?')) return;
  if (isCloud()) {
    await cloudClient().reset();
    sessionStorage.removeItem('courriers_session');
    location.reload();
    return;
  }
  const db = await openDB();
  const tx = db.transaction(['users', 'directions', 'services', 'mails', 'attachments', 'meta'], 'readwrite');
  ['users', 'directions', 'services', 'mails', 'attachments', 'meta'].forEach(name => tx.objectStore(name).clear());
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  sessionStorage.removeItem('courriers_session');
  location.reload();
}

async function refreshDependentServices(select) {
  const directionId = select.value;
  const target = document.getElementById(select.dataset.dependent);
  if (!target) return;
  const previous = target.value;
  const services = (await getAll('services')).filter(service => service.directionId === directionId).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const placeholder = target.id.includes('service') ? 'Non précisé' : 'Non précisé';
  target.innerHTML = optionTags(services, previous, 'id', 'name', placeholder);
}

async function handleMailAction(action, id) {
  const mail = await getOne('mails', id);
  if (!mail) return toast('Courrier introuvable.', 'error');
  if (action === 'open-mail') return openMailDetails(id);
  if (action === 'edit-mail') return openEditMail(id);
  if (action === 'archive-mail' || action === 'restore-mail') {
    if (!canEditMail(mail)) return toast('Vous n’êtes pas autorisé à modifier ce courrier.', 'error');
    const archived = action === 'archive-mail';
    await setMailArchived(id, archived);
    if (!$('#modal-root').classList.contains('hidden')) closeModal();
    await renderCurrentView();
    toast(archived ? 'Courrier archivé.' : 'Courrier restauré.');
    return;
  }
  if (action === 'delete-mail') {
    if (!canDeleteMail(mail)) return toast('Vous n’êtes pas autorisé à supprimer ce courrier.', 'error');
    if (!await askConfirm({ title: 'Supprimer le courrier', message: `Supprimer définitivement le courrier ${mail.reference} et ses pièces jointes ?`, confirmLabel: 'Supprimer le courrier', danger: true, callout: 'Cette action est irréversible.' })) return;
    await deleteMails([id]);
    await renderCurrentView();
    toast('Courrier supprimé.');
    return;
  }
  if (action === 'assign-mail') {
    if (!canEditMail(mail)) return toast('Vous n’êtes pas autorisé à imputer ce courrier.', 'error');
    if (!mail.assignedTo) return openEditMail(id);
    await updateMail({ ...mail, status: 'assigned' });
    await renderCurrentView();
    toast(`Le courrier ${mail.reference} a été imputé pour rédaction.`);
  }
}

async function handleBulkAction(action) {
  const type = state.view;
  const filter = state[type];
  if (!filter?.selected?.size) return toast('Sélectionnez au moins un courrier.', 'info');
  const ids = Array.from(filter.selected);
  if (action === 'archive-selected') {
    const allowed = [];
    for (const id of ids) { const mail = await getOne('mails', id); if (mail && canEditMail(mail) && mail.status !== 'archived') allowed.push(id); }
    if (!allowed.length) return toast('Aucun courrier sélectionné ne peut être archivé.', 'error');
    await archiveMails(allowed, true);
    filter.selected.clear();
    await renderCurrentView();
    toast(`${allowed.length} courrier(s) archivé(s).`);
  }
  if (action === 'delete-selected') {
    const allowed = [];
    for (const id of ids) { const mail = await getOne('mails', id); if (mail && canDeleteMail(mail)) allowed.push(id); }
    if (!allowed.length) return toast('Aucun courrier sélectionné ne peut être supprimé.', 'error');
    if (!await askConfirm({ title: 'Supprimer la sélection', message: `Supprimer définitivement ${allowed.length} courrier(s) sélectionné(s) et leurs pièces jointes ?`, confirmLabel: 'Supprimer la sélection', danger: true, callout: 'Cette action est irréversible.' })) return;
    await deleteMails(allowed);
    filter.selected.clear();
    await renderCurrentView();
    toast(`${allowed.length} courrier(s) supprimé(s).`);
  }
}

function bindGlobalEvents() {
  document.addEventListener('click', async event => {
    const nav = event.target.closest('[data-nav]');
    if (nav) { navigate(nav.dataset.nav); return; }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    try {
      if (['open-mail', 'edit-mail', 'archive-mail', 'restore-mail', 'delete-mail', 'assign-mail'].includes(action)) await handleMailAction(action, id);
      else if (action === 'close-modal') closeModal();
      else if (action === 'toggle-password') {
        const input = button.closest('.password-wrap')?.querySelector('input');
        if (input) input.type = input.type === 'password' ? 'text' : 'password';
      }
      else if (action === 'choose-file') document.getElementById(button.dataset.target)?.click();
      else if (action === 'header-search') {
        const target = button.closest('.search-box').querySelector('[data-search-target]').dataset.searchTarget;
        const query = button.closest('.search-box').querySelector('input').value;
        state[target].search = query; state[target].page = 1;
        if (target === 'incoming') await loadIncomingList(); else if (target === 'outgoing') await loadOutgoingList(); else await loadInternalList();
      }
      else if (action === 'page') { state[state.view].page = Number(button.dataset.page); if (state.view === 'incoming') await loadIncomingList(); else if (state.view === 'outgoing') await loadOutgoingList(); else await loadInternalList(); }
      else if (action === 'outgoing-tab') { state.outgoing.tab = button.dataset.tab; state.outgoing.page = 1; await loadOutgoingList(); }
      else if (action === 'archive-selected' || action === 'delete-selected') await handleBulkAction(action);
      else if (action === 'export-incoming-csv') await exportMailsCSV('incoming');
      else if (action === 'export-outgoing-csv') await exportMailsCSV('outgoing');
      else if (action === 'export-internal-csv') await exportMailsCSV('internal');
      else if (action === 'export-all-csv') await exportMailsCSV('all');
      else if (action === 'preview-attachment' || action === 'download-attachment') await handleAttachmentAction(action, id);
      else if (action === 'print-mail') await printMail(id);
      else if (action === 'window-print') window.print();
      else if (action === 'settings-tab') { state.settingsTab = button.dataset.tab; await renderSettings($('#view-container')); }
      else if (action === 'select-direction') { state.selectedDirection = id; await renderDirectionsSettings($('#settings-content')); }
      else if (action === 'edit-direction') await editDirection(id);
      else if (action === 'delete-direction') await deleteDirection(id);
      else if (action === 'edit-service') await editService(id);
      else if (action === 'delete-service') await deleteService(id);
      else if (action === 'edit-user') await editUser(id);
      else if (action === 'toggle-user') await toggleUser(id);
      else if (action === 'reset-password') await resetUserPassword(id);
      else if (action === 'open-profile') await openProfile();
      else if (action === 'export-backup') await exportBackup();
      else if (action === 'reset-application') await resetApplication();
      else if (action === 'reload-page') await renderCurrentView();
    } catch (error) { console.error(error); toast(error.message || 'Une erreur est survenue.', 'error'); }
  });
  document.addEventListener('change', async event => {
    if (event.target.matches('select[data-dependent]')) await refreshDependentServices(event.target);
  });
  $('#logout-button').addEventListener('click', async () => {
    if (!await askConfirm({ title: 'Se déconnecter', message: `Se déconnecter du compte de ${state.user.fullName} ?`, confirmLabel: 'Se déconnecter' })) return;
    if (isCloud()) await cloudClient().logout();
    sessionStorage.removeItem('courriers_session');
    state.user = null;
    closeModal();
    $('#app-shell').classList.add('hidden');
    $('#view-container').innerHTML = '';
    renderAuth(true);
    $('#auth-screen').classList.remove('hidden');
  });
  $('#mobile-menu').addEventListener('click', openSidebar);
  $('#sidebar-backdrop').addEventListener('click', closeSidebar);
  $('#modal-root').addEventListener('click', event => { if (event.target === event.currentTarget && !$('#confirm-action') && !$('#typed-action')) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('#modal-root').classList.contains('hidden')) closeModal(); });
  window.addEventListener('hashchange', () => {
    if (!state.user) return;
    const view = location.hash.replace('#/', '').split('?')[0];
    if (['dashboard', 'incoming', 'outgoing', 'internal', 'settings', 'stats'].includes(view) && view !== state.view) { state.view = view; renderCurrentView(); }
  });
  window.addEventListener('online', () => { updateConnectionBadge(); if (state.user && isCloud()) renderCurrentView(); });
  window.addEventListener('offline', () => updateConnectionBadge());
}

async function boot() {
  bindGlobalEvents();
  try {
    await cloudClient().init();
    await openDB();
    await seedDefaults();
    let user = null;
    let hasUsers;
    if (isCloud()) {
      hasUsers = cloudClient().hasUsers;
      try {
        user = await cloudClient().me();
      } catch (error) {
        if (error?.status !== 0 && navigator.onLine) throw error;
      }
      if (!user && (!navigator.onLine || cloudClient().mode === 'cache')) {
        try {
          const cached = JSON.parse(sessionStorage.getItem('courriers_session'));
          if (cached) user = await getOne('users', cached.id);
        } catch (_) {}
      }
      if (user) sessionStorage.setItem('courriers_session', JSON.stringify(sessionPayload(user)));
    } else {
      const users = await getAll('users');
      hasUsers = users.length > 0;
      try { user = JSON.parse(sessionStorage.getItem('courriers_session')); } catch (_) {}
      if (user) user = await getOne('users', user.id);
    }
    if (user && !user.active) user = null;
    $('#boot-screen').classList.add('hidden');
    if (user) await enterApplication(user);
    else {
      renderAuth(hasUsers);
      $('#auth-screen').classList.remove('hidden');
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch (error) { console.error('Démarrage de l’application impossible', error); showFatalError(error); }
}

window.CourriersApp = Object.freeze({ version: APP_VERSION, getCounts: async () => ({ mails: (await getAll('mails')).length, users: (await getAll('users')).length, attachments: (await getAll('attachments')).length }) });
boot();
