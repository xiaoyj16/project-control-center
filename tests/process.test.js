const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const PROCESS = require('../process.js');
require('../core.js');
require('../workbench.js');
require('../sample-data.js');

const data = global.PCM_SAMPLE_DATA;
PROCESS.normalize(data);
const today = '2026-12-27';

test('process template follows the exported business flow', () => {
  assert.equal(PROCESS.PROCESS_STAGES.length, 16);
  assert.equal(PROCESS.PHASES.length, 7);
  assert.deepEqual(PROCESS.PROCESS_STAGES.slice(0, 4).map(x => x.name), ['立项', '方案编制', '方案预审查', '预算申请与审批']);
  assert.ok(PROCESS.PROCESS_STAGES.every(stage => stage.owner && stage.deliverable && stage.gate));
});

test('sample process records cover every project and stage', () => {
  assert.equal(data.processRecords.length, 48);
  for (const project of data.projects) {
    const codes = new Set(data.processRecords.filter(x => x.projectId === project.id).map(x => x.stageCode));
    assert.equal(codes.size, 16);
  }
});

test('computes project process progress and bottlenecks', () => {
  const project = data.projects.find(x => x.id === 'P001');
  const metric = PROCESS.projectProcessMetrics(data, project, today);
  assert.equal(metric.completed, 11);
  assert.equal(metric.overdue, 2);
  assert.equal(metric.currentStage, 'ERP采购订单与服务确认');
  assert.equal(metric.nextMilestone, '验收组织');
  assert.ok(metric.progress >= 70 && metric.progress <= 85);
});

test('process metrics aggregate the portfolio', () => {
  const metrics = PROCESS.metrics(data, today);
  assert.equal(metrics.processProjectTotal, 3);
  assert.equal(metrics.processRunning, 3);
  assert.equal(metrics.processOverdue, 2);
  assert.equal(metrics.processAverageProgress, 77);
});

test('process alerts identify overdue stages and near-term milestones', () => {
  const alerts = PROCESS.alerts(data, today);
  assert.equal(alerts.filter(x => x.title === '流程阶段逾期').length, 2);
  assert.ok(alerts.some(x => x.target.includes('ERP采购订单与服务确认')));
  assert.ok(alerts.every(x => x.detail && x.suggestion));
});

test('milestone comparison exposes cross-project phase differences', () => {
  const comparison = PROCESS.milestoneComparison(data, today);
  assert.equal(comparison.phases.length, 7);
  assert.equal(comparison.rows.length, 3);
  assert.equal(comparison.rows.filter(row => row.cells.length === 7).length, 3);
  const lagging = comparison.rows.find(row => row.project.id === 'P003');
  assert.ok(lagging.progressGap < 0);
  assert.ok(comparison.rows.some(row => row.milestones.length > 0));
});

test('server exposes process records and enforces role permissions', async () => {
  const { startServer } = require('../server.js');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcm-process-'));
  const service = await startServer({ port: 0, host: '127.0.0.1', dataFile: path.join(tempDir, 'data.json') });
  try {
    const login = await fetch(`http://127.0.0.1:${service.port}/api/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tech', password: 'Tech@123' })
    });
    const cookie = login.headers.getSetCookie().map(x => x.split(';')[0]).join('; ');
    const dataResponse = await fetch(`http://127.0.0.1:${service.port}/api/data`, { headers: { Cookie: cookie, 'X-Requested-With': 'fetch' } });
    const payload = await dataResponse.json();
    assert.equal(dataResponse.status, 200);
    assert.equal(payload.data.processRecords.length, 48);
    assert.ok(payload.roleMeta.menus.includes('process'));
    assert.ok(payload.roleMeta.menus.includes('milestoneOverview'));

    const update = await fetch(`http://127.0.0.1:${service.port}/api/entities`, {
      method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      body: JSON.stringify({ action: 'update', collection: 'processRecords', item: { id: 'PR-P001-erpExecution', progress: 70, status: '进行中' } })
    });
    assert.equal(update.status, 200);
    const updated = await update.json();
    assert.equal(updated.data.processRecords.find(x => x.id === 'PR-P001-erpExecution').progress, 70);
  } finally {
    await new Promise(resolve => service.server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
