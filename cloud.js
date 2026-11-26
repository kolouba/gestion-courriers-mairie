'use strict';

(() => {
  class CloudError extends Error {
    constructor(message, status = 0) {
      super(message);
      this.name = 'CloudError';
      this.status = status;
    }
  }

  const state = { enabled: false, checked: false, mode: '', hasUsers: false };
  const segment = value => encodeURIComponent(String(value));

  function dataUrlToBlob(dataUrl) {
    const value = String(dataUrl || '');
    const comma = value.indexOf(',');
    if (!value.startsWith('data:') || comma < 0) throw new CloudError('Le contenu d’une pièce jointe est invalide.', 400);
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
      throw new CloudError('Le contenu d’une pièce jointe est invalide.', 400);
    }
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    headers.set('X-Courriers-Client', '1');
    let response;
    try {
      response = await fetch(path, { ...options, credentials: 'same-origin', headers, cache: 'no-store' });
    } catch (error) {
      throw new CloudError('Connexion au cloud indisponible. Vérifiez votre connexion Internet.', 0);
    }
    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json().catch(() => ({})) : null;
    if (!response.ok) {
      throw new CloudError(payload?.error || `Erreur cloud (${response.status}).`, response.status);
    }
    return payload;
  }

  async function init() {
    if (state.checked) return state.enabled;
    state.checked = true;
    const host = location.hostname;
    const localHost = ['localhost', '127.0.0.1', '::1', ''].includes(host);
    const forced = new URLSearchParams(location.search).get('cloud') === '1';
    const remembered = localStorage.getItem('courriers_cloud_mode') === '1';
    if (!forced && !remembered && (localHost || location.protocol === 'file:')) return false;
    if (remembered && !navigator.onLine) {
      state.enabled = true;
      state.mode = 'cache';
      state.hasUsers = localStorage.getItem('courriers_cloud_has_users') === '1';
      return true;
    }
    try {
      const config = await request('/api/config');
      if (config.cloud !== true) return false;
      state.enabled = true;
      state.mode = 'online';
      state.hasUsers = Boolean(config.hasUsers);
      localStorage.setItem('courriers_cloud_mode', '1');
      localStorage.setItem('courriers_cloud_has_users', config.hasUsers ? '1' : '0');
      return true;
    } catch (error) {
      if (remembered) {
        state.enabled = true;
        state.mode = 'cache';
        state.hasUsers = localStorage.getItem('courriers_cloud_has_users') === '1';
        return true;
      }
      if (error.status === 0) return false;
      throw error;
    }
  }

  async function list(kind) {
    const result = await request(`/api/data/${segment(kind)}`);
    return result.records;
  }

  async function get(kind, id) {
    try {
      const result = await request(`/api/data/${segment(kind)}/${segment(id)}`);
      return result.record;
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  }

  async function save(kind, value) {
    try {
      const result = await request(`/api/data/${segment(kind)}/${segment(value.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value)
      });
      return result.record;
    } catch (error) {
      if (error.status !== 404) throw error;
      const result = await request(`/api/data/${segment(kind)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value)
      });
      return result.record;
    }
  }

  async function remove(kind, id) {
    await request(`/api/data/${segment(kind)}/${segment(id)}`, { method: 'DELETE' });
  }

  async function createMail(data) {
    const result = await request('/api/data/mails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return result.record;
  }

  async function listAttachments(mailId) {
    const query = mailId ? `?mailId=${segment(mailId)}` : '';
    const result = await request(`/api/attachments${query}`);
    return result.attachments;
  }

  async function uploadAttachment(mailId, file) {
    if (!file?.name) return null;
    if (file.size > 4 * 1024 * 1024) throw new CloudError('Chaque fichier doit faire 4 Mo au maximum sur la version cloud.', 413);
    const result = await request('/api/attachments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Mail-Id': String(mailId),
        'X-File-Name': encodeURIComponent(file.name),
        'X-File-Type': file.type || 'application/octet-stream'
      },
      body: file
    });
    return result.attachment;
  }

  async function getAttachmentBlob(id) {
    let response;
    try {
      response = await fetch(`/api/attachments/${segment(id)}`, { credentials: 'same-origin', cache: 'no-store' });
    } catch {
      throw new CloudError('Connexion au cloud indisponible. Vérifiez votre connexion Internet.', 0);
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new CloudError(payload.error || 'Téléchargement du fichier impossible.', response.status);
    }
    return response.blob();
  }

  async function exportBackup() {
    return request('/api/backup');
  }

  async function importBackup(backup) {
    const data = {
      users: backup.data.users,
      directions: backup.data.directions,
      services: backup.data.services,
      mails: backup.data.mails,
      meta: backup.data.meta
    };
    await request('/api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: backup.app, version: backup.version, data })
    });
    for (const attachment of backup.data.attachments || []) {
      if (!attachment.dataUrl) continue;
      const blob = dataUrlToBlob(attachment.dataUrl);
      await uploadAttachment(attachment.mailId, new File([blob], attachment.name, { type: attachment.type || 'application/octet-stream' }));
    }
    await logout();
  }

  async function reset() {
    await request('/api/backup/reset', { method: 'POST' });
  }

  async function setupAdministrator(data) {
    const result = await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return result.user;
  }

  async function login(username, password) {
    const result = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return result.user;
  }

  async function logout() {
    await request('/api/auth/logout', { method: 'POST' }).catch(() => {});
  }

  async function me() {
    const result = await request('/api/auth/me');
    return result.user;
  }

  window.CourriersCloud = Object.freeze({
    init,
    get enabled() { return state.enabled; },
    get mode() { return state.mode; },
    get hasUsers() { return state.hasUsers; },
    list,
    get,
    save,
    remove,
    createMail,
    listAttachments,
    uploadAttachment,
    getAttachmentBlob,
    exportBackup,
    importBackup,
    reset,
    setupAdministrator,
    login,
    logout,
    me
  });
})();
