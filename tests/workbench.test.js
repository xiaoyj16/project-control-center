const { describe, it } = require('node:test');
const assert = require('assert');
const PCM = require('../core.js');
const WB = require('../workbench.js');
require('../sample-data.js');
const data = Object.assign({}, global.PCM_SAMPLE_DATA, { rules: PCM.defaultRules() });
WB.normalize(data);
const today = '2026-12-17';

describe('workbench extension', () => {
  it('normalizes all document collections', () => {
    WB.COLLECTIONS.forEach(k => assert.ok(Array.isArray(data[k])));
  });

  it('computes cross-module metrics', () => {
    const m = WB.metrics(data, today);
    assert.strictEqual(m.keyTaskTotal, 3);
    assert.strictEqual(m.keyTaskOverdue, 2);
    assert.strictEqual(m.personnelTotal, 4);
    assert.strictEqual(m.assetTotal, 3);
    assert.strictEqual(m.securityRisk, 2);
    assert.strictEqual(m.contractPlanTotal, 2);
  });

  it('computes contract plan metrics and unpaid amount', () => {
    const plan = data.contractPlans.find(x => x.id === 'CP001');
    const contract = data.contracts.find(x => x.id === 'C001');
    const m = WB.contractPlanMetrics(plan, contract, today);
    assert.strictEqual(m.stageCount, 3);
    assert.strictEqual(m.planAmount, 6800000);
    assert.strictEqual(m.paidAmount, 3850000);
    assert.strictEqual(m.unpaidAmount, 2950000);
    assert.ok(m.overdueStages >= 1);
  });

  it('generates workbench alerts', () => {
    const alerts = WB.alerts(data, today);
    assert.ok(alerts.length > 0);
    assert.ok(alerts.some(a => a.title === '重点工作逾期'));
    assert.ok(alerts.some(a => a.title === '存在安全风险'));
    assert.ok(alerts.some(a => a.title === '合同验收阶段逾期'));
  });

  it('supports key task status calculation', () => {
    const st = WB.keyTaskStatus(data.keyTasks[0], today);
    assert.strictEqual(st.overdue, true);
    assert.strictEqual(st.progress, 65);
  });
});

