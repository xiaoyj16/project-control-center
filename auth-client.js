(function (global) {
  'use strict';

  const AUTH = {};
  const SESSION_KEY = 'pcm_multi_user_mode';
  const app = global.PCM_APP;
  const ui = global.PCM_WORKBENCH_UI;

  function el(id) { return document.getElementById(id); }

  async function api(path, options) {
    const opts = Object.assign({ credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } }, options || {});
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    } else if (opts.body) {
      opts.headers['Content-Type'] = 'application/json';
    }
    const response = await fetch(path, opts);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `请求失败（${response.status}）`);
    return data;
  }

  function isServerMode() {
    return location.protocol.startsWith('http') && localStorage.getItem(SESSION_KEY) !== 'offline';
  }

  function showLogin() {
    el('loginScreen').classList.remove('hidden');
    el('appShell').classList.add('hidden');
    const username = el('loginUsername');
    if (username) setTimeout(() => username.focus(), 50);
  }

  function showApp() {
    el('loginScreen').classList.add('hidden');
    el('appShell').classList.remove('hidden');
  }

  function applyIdentity(identity) {
    if (!app || !app.state) return;
    app.state.currentUser = identity.user;
    app.state.role = identity.user.role;
    app.state.roleMeta = identity.roleMeta || null;
    if (identity.roleMeta) {
      app.state.role = identity.user.role;
      app.state.menus = identity.roleMeta.menus;
      app.state.editable = identity.roleMeta.editable || [];
    }
    const roleSelect = el('roleSelect');
    if (roleSelect) {
      roleSelect.value = identity.user.role;
      roleSelect.disabled = true;
      roleSelect.title = '多人协同模式下角色由登录账号决定';
    }
    const nav = document.getElementById('nav');
    if (nav) {
      Array.from(nav.querySelectorAll('button')).forEach(button => {
        const allowed = identity.roleMeta ? identity.roleMeta.menus.includes(button.dataset.view) : true;
        button.style.display = allowed ? '' : 'none';
      });
    }
    if (ui && ui.applyRole) ui.applyRole();
  }

  function loadDataFromServer(data, identity) {
    if (!app) return;
    app.state.data = app.normalize(data);
    app.state.currentUser = identity.user;
    app.state.role = identity.user.role;
    applyIdentity(identity);
    app.renderAll();
    showApp();
  }

  async function fetchMe() {
    try {
      const identity = await api('/api/me');
      loadDataFromServer((await api('/api/data')).data, identity);
      return true;
    } catch (e) {
      if (e.message.includes('未登录')) showLogin();
      else throw e;
    }
    return false;
  }

  async function login(username, password) {
    const result = await api('/api/login', { method: 'POST', body: { username, password } });
    const dataResult = await api('/api/data');
    localStorage.setItem(SESSION_KEY, 'server');
    loadDataFromServer(dataResult.data, { user: result.user, roleMeta: result.roleMeta });
    return result;
  }

  async function logout() {
    try { await api('/api/logout', { method: 'POST' }); } catch (e) {}
    localStorage.removeItem(SESSION_KEY);
    location.reload();
  }

  async function saveEntity(action, collection, item) {
    if (!isServerMode() || !app) return null;
    const result = await api('/api/entities', { method: 'POST', body: { action, collection, item } });
    app.state.data = app.normalize(result.data);
    app.state.currentUser = result.user;
    app.renderAll();
    return result;
  }

  async function importEntity(data) {
    if (!isServerMode() || !app) return null;
    const result = await api('/api/import', { method: 'POST', body: { data } });
    app.state.data = app.normalize(result.data);
    app.renderAll();
    return result;
  }

  async function resetDemo() {
    if (!isServerMode()) return null;
    const result = await api('/api/reset-demo', { method: 'POST' });
    app.state.data = app.normalize(result.data);
    app.renderAll();
    return result;
  }

  function bindLogin() {
    const form = el('loginForm');
    if (!form) return;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const error = el('loginError');
      error.textContent = '';
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = '登录中…';
      try {
        await login(el('loginUsername').value.trim(), el('loginPassword').value);
      } catch (e) {
        error.textContent = e.message;
      } finally {
        button.disabled = false;
        button.textContent = '登录系统';
      }
    });
  }

  function patchAppFunctions() {
    if (!app) return;
    const originalSave = app.save;
    const originalImport = app.importData;
    const originalLoad = app.load;
    const originalSwitch = app.switchView;

    app.save = function serverSave() {
      if (!isServerMode()) return originalSave.call(app);
      return app.state.data;
    };

    app.saveModal = function serverSaveModal() {
      // Existing app.saveModal calls save + render; server mode intercepts through entity API below.
      return app.saveModal;
    };
  }

  async function init() {
    if (!isServerMode()) {
      if (el('loginScreen')) el('loginScreen').classList.add('hidden');
      if (el('appShell')) el('appShell').classList.remove('hidden');
      if (localStorage.getItem(SESSION_KEY) === 'offline') localStorage.removeItem(SESSION_KEY);
      return;
    }
    bindLogin();
    try {
      await fetchMe();
    } catch (e) {
      showLogin();
    }
  }

  AUTH.isServerMode = isServerMode;
  AUTH.login = login;
  AUTH.logout = logout;
  AUTH.saveEntity = saveEntity;
  AUTH.importEntity = importEntity;
  AUTH.resetDemo = resetDemo;
  AUTH.init = init;
  AUTH.api = api;
  global.PCM_AUTH = AUTH;

  document.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
