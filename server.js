'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'server-data.json');
const SESSION_COOKIE = 'pcm_session';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const COLLECTIONS = [
  'projects', 'budgetItems', 'contracts', 'milestones', 'fundRecords',
  'worklogs', 'keyTasks', 'personnel', 'trainings', 'achievements', 'awards',
  'partyInfo', 'partyStudies', 'partyMeetings', 'partyMembers', 'partyTalks',
  'partyTeams', 'partyPairs', 'partyNews', 'assets', 'securityRecords',
  'contractPlans', 'processRecords'
];

const ROLE_META = {
  admin: { name: '系统管理员', menus: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','imports','alerts','settings'] },
  leader: { name: '部门领导', menus: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','alerts'] },
  operations: { name: '项目运行管理岗', menus: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','imports','alerts'] },
  technical: { name: '专业技术管理岗', menus: ['dashboard','projects','process','milestoneOverview','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','alerts'] }
};

const EDITABLE = {
  admin: '*',
  leader: ['projects','keyTasks','personnel','trainings','achievements','awards','partyInfo','partyStudies','partyMeetings','partyMembers','partyTalks','partyTeams','partyPairs','partyNews','contractPlans','processRecords'],
  operations: ['projects','budgetItems','contracts','worklogs','keyTasks','personnel','trainings','achievements','awards','assets','securityRecords','partyInfo','partyStudies','partyMeetings','partyMembers','partyTalks','partyTeams','partyPairs','partyNews','contractPlans','processRecords'],
  technical: ['projects','worklogs','keyTasks','personnel','trainings','achievements','awards','milestones','processRecords']
};

function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(candidate, 'hex'));
}

function defaultUsers() {
  return [
    { id: 'U001', username: 'admin', passwordHash: hashPassword('Admin@123'), displayName: '系统管理员', role: 'admin', enabled: true },
    { id: 'U002', username: 'leader', passwordHash: hashPassword('Leader@123'), displayName: '部门领导', role: 'leader', enabled: true },
    { id: 'U003', username: 'ops', passwordHash: hashPassword('Ops@123'), displayName: '项目运行管理岗', role: 'operations', enabled: true },
    { id: 'U004', username: 'tech', passwordHash: hashPassword('Tech@123'), displayName: '专业技术管理岗', role: 'technical', enabled: true }
  ];
}

function loadInitialData() {
  const PCM = require('./core.js');
  const WB = require('./workbench.js');
  require('./sample-data.js');
  const data = JSON.parse(JSON.stringify(global.PCM_SAMPLE_DATA || {}));
  data.rules = PCM.defaultRules();
  WB.normalize(data);
  require('./process.js').normalize(data);
  data.users = defaultUsers();
  data.settings = Object.assign({ orgName: '示范建设集团', currency: '元', displayUnit: 'wan', alertHorizonDays: 30 }, data.settings || {});
  return data;
}

function seedProcessRecords(data) {
  require('./process.js').normalize(data);
  if (!Array.isArray(data.processRecords) || !data.processRecords.length) {
    Object.assign(data, require('./process.js').sample());
  }
  return data;
}

function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data.users) || !data.users.length) data.users = defaultUsers();
    return seedProcessRecords(data);
  } catch (e) {
    const data = loadInitialData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    return data;
  }
}

function sanitizeData(data) {
  const clean = {};
  COLLECTIONS.forEach(k => { clean[k] = Array.isArray(data[k]) ? data[k] : []; });
  clean.settings = data.settings || {};
  clean.rules = Array.isArray(data.rules) && data.rules.length ? data.rules : require('./core.js').defaultRules();
  clean.users = Array.isArray(data.users) && data.users.length ? data.users : defaultUsers();
  return clean;
}

class Store {
  constructor(file) {
    this.file = file || DATA_FILE;
    this.data = sanitizeData(readData());
    this.queue = Promise.resolve();
  }
  get() { return this.data; }
  commit(mutator) {
    this.queue = this.queue.then(() => {
      const result = mutator(this.data);
      const temp = `${this.file}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(temp, this.file);
      return result;
    }).catch(err => { console.error('Store commit failed:', err); throw err; });
    return this.queue;
  }
  replace(next) {
    return this.commit(data => {
      const users = data.users;
      const sanitized = sanitizeData(next);
      sanitized.users = users;
      Object.assign(data, sanitized);
      return data;
    });
  }
}

function canEdit(role, collection) {
  const allowed = EDITABLE[role];
  if (!allowed) return false;
  return allowed === '*' || allowed.includes(collection);
}

function publicUser(user) {
  return { id: user.id, username: user.username, displayName: user.displayName, role: user.role, enabled: user.enabled !== false };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 10 * 1024 * 1024) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach(part => {
    const index = part.indexOf('=');
    if (index > 0) out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  });
  return out;
}

function startServer(options) {
  options = options || {};
  const port = options.port != null ? Number(options.port) : Number(process.env.PORT || 3000);
  const host = options.host || '127.0.0.1';
  const store = new Store(options.dataFile);
  const sessions = new Map();

  function getSessionUser(req) {
    const token = parseCookies(req)[SESSION_COOKIE];
    if (!token || !sessions.has(token)) return null;
    const session = sessions.get(token);
    if (session.expires < Date.now()) { sessions.delete(token); return null; }
    return session.user;
  }

  const server = http.createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(requestUrl.pathname);

      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': 'same-origin',
          'Access-Control-Allow-Headers': 'Content-Type,X-Requested-With',
          'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
        });
        return res.end();
      }

      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, mode: 'multi-user', version: '3.0' });
      }

      if (pathname === '/api/login' && req.method === 'POST') {
        const body = await readBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        const user = store.get().users.find(x => String(x.username).toLowerCase() === username);
        if (!user || !verifyPassword(password, user.passwordHash) || user.enabled === false) {
          return sendJson(res, 401, { error: '用户名或密码不正确，或账号已停用' });
        }
        const token = crypto.randomBytes(32).toString('hex');
        const expires = Date.now() + 8 * 60 * 60 * 1000;
        sessions.set(token, { user: publicUser(user), expires });
        res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
        return sendJson(res, 200, { user: publicUser(user), role: user.role, roleMeta: ROLE_META[user.role] });
      }

      if (pathname === '/api/logout' && req.method === 'POST') {
        const token = parseCookies(req)[SESSION_COOKIE];
        if (token) sessions.delete(token);
        res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
        return sendJson(res, 200, { ok: true });
      }

      const user = getSessionUser(req);
      if (pathname === '/api/me' && req.method === 'GET') {
        if (!user) return sendJson(res, 401, { error: '未登录' });
        return sendJson(res, 200, { user, role: user.role, roleMeta: ROLE_META[user.role] });
      }

      if (pathname.startsWith('/api/')) {
        if (!user) return sendJson(res, 401, { error: '未登录或会话已过期' });
        if (req.headers['x-requested-with'] !== 'fetch') {
          return sendJson(res, 403, { error: '缺少安全请求标识' });
        }

        if (pathname === '/api/data' && req.method === 'GET') {
          const data = JSON.parse(JSON.stringify(store.get()));
          data.users = data.users.map(publicUser);
          return sendJson(res, 200, { data, user, roleMeta: ROLE_META[user.role] });
        }

        if (pathname === '/api/entities' && req.method === 'POST') {
          const body = await readBody(req);
          const action = body.action;
          const collection = body.collection;
          const item = body.item || {};
          if (!COLLECTIONS.includes(collection)) return sendJson(res, 400, { error: '不支持的数据集合' });
          if (!canEdit(user.role, collection)) return sendJson(res, 403, { error: `当前角色无权限维护 ${collection}` });
          if (!item.id && action !== 'delete') return sendJson(res, 400, { error: '缺少数据 ID' });

          await store.commit(data => {
            const list = data[collection];
            if (action === 'create') {
              const index = list.findIndex(x => x.id === item.id);
              if (index >= 0) throw Object.assign(new Error('数据 ID 已存在'), { statusCode: 409 });
              list.push(item);
            } else if (action === 'update') {
              const index = list.findIndex(x => x.id === item.id);
              if (index < 0) throw Object.assign(new Error('数据不存在'), { statusCode: 404 });
              list[index] = Object.assign({}, list[index], item);
            } else if (action === 'delete') {
              const index = list.findIndex(x => x.id === item.id);
              if (index < 0) throw Object.assign(new Error('数据不存在'), { statusCode: 404 });
              list.splice(index, 1);
            } else {
              throw Object.assign(new Error('不支持的操作'), { statusCode: 400 });
            }
            return data;
          });

          const data = JSON.parse(JSON.stringify(store.get()));
          data.users = data.users.map(publicUser);
          return sendJson(res, 200, { data, user });
        }

        if (pathname === '/api/settings' && req.method === 'POST') {
          if (user.role !== 'admin') return sendJson(res, 403, { error: '仅系统管理员可修改设置' });
          const body = await readBody(req);
          await store.commit(data => { data.settings = Object.assign({}, data.settings, body.settings || {}); return data; });
          return sendJson(res, 200, { data: store.get() });
        }

        if (pathname === '/api/import' && req.method === 'POST') {
          if (!['admin','operations'].includes(user.role)) return sendJson(res, 403, { error: '仅系统管理员或项目运行管理岗可导入' });
          const body = await readBody(req);
          await store.replace(body.data || {});
          const data = JSON.parse(JSON.stringify(store.get()));
          data.users = data.users.map(publicUser);
          return sendJson(res, 200, { data, user });
        }

        if (pathname === '/api/reset-demo' && req.method === 'POST') {
          if (user.role !== 'admin') return sendJson(res, 403, { error: '仅系统管理员可重置演示数据' });
          const initial = loadInitialData();
          const users = store.get().users;
          initial.users = users;
          await store.replace(initial);
          return sendJson(res, 200, { data: store.get() });
        }

        return sendJson(res, 404, { error: '接口不存在' });
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: '方法不允许' });

      let filePath = path.normalize(path.join(ROOT, pathname === '/' ? 'index.html' : pathname));
      if (!filePath.startsWith(ROOT)) return sendJson(res, 403, { error: '禁止访问' });
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        filePath = path.join(ROOT, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(filePath).pipe(res);
    } catch (error) {
      const status = error.statusCode || 500;
      sendJson(res, status, { error: error.message || '服务器内部错误' });
    }
  });

  return new Promise(resolve => {
    server.listen(port, host, () => {
    const actualPort = server.address().port;
    resolve({ server, store, port: actualPort, host, url: `http://${host}:${actualPort}` });
  });
  });
}

if (require.main === module) {
  startServer().then(({ url }) => {
    console.log(`多人协同数智工作台已启动：${url}`);
    console.log('默认账号：admin / Admin@123，leader / Leader@123，ops / Ops@123，tech / Tech@123');
    console.log('数据文件：server-data.json');
  }).catch(error => {
    console.error('启动失败：', error);
    process.exit(1);
  });
}

module.exports = { startServer, hashPassword, verifyPassword, canEdit, sanitizeData, ROLE_META, COLLECTIONS };
