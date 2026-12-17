(function (global) {
  'use strict';
  const AUTH = global.PCM_AUTH || {};
  const app = global.PCM_APP;
  const ROLE_NAME = { admin:'系统管理员', leader:'部门领导', operations:'项目运行管理岗', technical:'专业技术管理岗' };

  function el(id) { return document.getElementById(id); }

  function updateUserChip(user) {
    if (!user) return;
    const name = el('userName'), role = el('userRole'), avatar = el('userAvatar');
    if (name) name.textContent = user.displayName || user.username;
    if (role) role.textContent = ROLE_NAME[user.role] || user.role;
    if (avatar) avatar.textContent = (user.displayName || user.username || '用').slice(0, 1);
  }

  function bindLogout() {
    const button = el('btnLogout');
    if (!button) return;
    button.addEventListener('click', async () => {
      if (!AUTH.logout) return;
      button.disabled = true;
      button.textContent = '退出中…';
      try { await AUTH.logout(); } finally {
        button.disabled = false;
        button.textContent = '退出';
      }
    });
  }

  function bindUserChip() {
    if (!app || !app.state) return;
    const watcher = setInterval(() => {
      if (app.state.currentUser) {
        updateUserChip(app.state.currentUser);
        clearInterval(watcher);
      }
    }, 300);
    bindLogout();
  }

  global.PCM_USER_UI = { updateUserChip, bindUserChip };
  document.addEventListener('DOMContentLoaded', bindUserChip);
})(typeof window !== 'undefined' ? window : globalThis);
