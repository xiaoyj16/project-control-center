const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

function block(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `${startMarker} should exist`);
  const end = source.indexOf(endMarker, start);
  assert.ok(end >= 0, `${endMarker} should exist`);
  return source.slice(start, end + endMarker.length);
}

test('topbar has a single controlled layout hierarchy', () => {
  const topbar = block(html, '<header class="topbar">', '</header>');
  assert.equal((topbar.match(/class="topbar"/g) || []).length, 1);
  assert.equal((topbar.match(/class="topbar-row"/g) || []).length, 1);
  assert.equal((topbar.match(/class="topbar-tools"/g) || []).length, 1);
  assert.equal((topbar.match(/class="page-title"/g) || []).length, 1);
  assert.equal((topbar.match(/class="actions"/g) || []).length, 1);
  ['userChip', 'roleSelect', 'globalSearch', 'btnNotifications', 'btnImport', 'btnExport'].forEach(id => {
    assert.ok(topbar.includes(`id="${id}"`), `${id} should remain in topbar`);
  });
  assert.ok(!html.includes('class="top-tools"'), 'legacy top-tools class should be removed');
  assert.ok(!css.includes('.top-tools'), 'legacy top-tools CSS should be removed');
});

test('login shell and application shell do not overlap', () => {
  const loginStart = html.indexOf('<div class="login-screen" id="loginScreen">');
  const appStart = html.indexOf('<div class="app hidden" id="appShell">');
  assert.ok(loginStart >= 0 && appStart > loginStart, 'login shell should precede app shell');
  const login = html.slice(loginStart, appStart);
  assert.ok(login.includes('id="loginForm"'));
  assert.ok(html.includes('<div class="app hidden" id="appShell">'));
  assert.ok(css.includes('.hidden { display: none !important; }'));
  assert.ok(!html.startsWith('\uFEFF'));
});

test('sidebar exposes every registered view and remains scrollable', () => {
  const views = [...html.matchAll(/data-view="([^"]+)"/g)].map(match => match[1]);
  const sections = [...html.matchAll(/id="view-([^"]+)"/g)].map(match => match[1]);
  assert.equal(views.length, 15);
  assert.deepEqual(sections.sort(), [...new Set(views)].sort());
  assert.ok(css.includes('.nav {'));
  assert.ok(/\.nav \{[^}]*overflow-y:\s*auto/.test(css));
  assert.ok(css.includes('.version {'));
  assert.ok(html.includes('v3.0 · 多人协同版'));
});

test('layout CSS is syntactically balanced and responsive', () => {
  assert.ok(!css.includes('\\n'), 'CSS must not contain literal escaped newlines');
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal((clean.match(/{/g) || []).length, (clean.match(/}/g) || []).length, 'CSS braces should balance');
  const topbarRule = clean.match(/\.topbar \{[^}]+\}/);
  assert.ok(topbarRule, '.topbar rule should exist');
  assert.ok(/display:\s*block/.test(topbarRule[0]), 'topbar should not force three-child flex spacing');
  assert.ok(/\.topbar-row \{[^}]*flex-wrap:\s*wrap/.test(clean));
  assert.ok(/\.topbar-tools \{[^}]*flex-wrap:\s*wrap/.test(clean));
  assert.ok(/\.global-search \{[^}]*flex:\s*1 1 235px/.test(clean));
  const media1200 = clean.match(/@media \(max-width: 1200px\) \{([\s\S]*?)\n\}/);
  assert.ok(media1200, '1200px breakpoint should exist');
  assert.ok(/\.page-title \{[^}]*min-width:\s*100%/.test(media1200[1]));
  assert.ok(/\.global-search \{[^}]*flex:\s*1 1 100%/.test(media1200[1]));
  assert.ok(/\.topbar-tools \{[^}]*width:\s*100%/.test(media1200[1]));
  assert.ok(/\.bi-grid, \.two-col, \.three-col \{[^}]*minmax\(0, 1fr\)/.test(clean), 'single-column grids must allow shrink');
});

test('multi-user server serves the repaired shell', async () => {
  const { startServer } = require(path.join(root, 'server.js'));
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcm-layout-'));
  const service = await startServer({ port: 0, host: '127.0.0.1', dataFile: path.join(tempDir, 'data.json') });
  try {
    const response = await fetch(`http://127.0.0.1:${service.port}/`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.ok(body.includes('topbar-row'));
    assert.ok(body.includes('appShell'));
    assert.ok(body.includes('loginScreen'));
  } finally {
    await new Promise(resolve => service.server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('sample data is browser and Node compatible', () => {
  const sample = fs.readFileSync(path.join(root, 'sample-data.js'), 'utf8');
  assert.ok(sample.includes('const globalScope = typeof window !== \'undefined\' ? window : globalThis;'));
  assert.ok(sample.includes('})(typeof window !== \'undefined\' ? window : globalThis);'));
  assert.ok(sample.includes('const workbench = globalScope.PCM_WORKBENCH || require(\'./workbench.js\');'));
});
