const assert = require('assert');
const { describe, it } = require('node:test');
const PCM = require('../core.js');
require('../sample-data.js');
const data = Object.assign({}, global.PCM_SAMPLE_DATA, { rules: PCM.defaultRules() });
const today = '2026-12-17';

describe('PCM core engine', () => {
  it('builds a complete summary and alerts', () => {
    const s = PCM.summary(data, today);
    assert.strictEqual(s.projectTotal, 3);
    assert.ok(s.contractTotal > 0);
    assert.ok(s.alerts.length > 0);
    assert.ok(s.highAlerts > 0);
  });

  it('computes project budget and spending metrics', () => {
    const p = data.projects.find(x => x.id === 'P001');
    const m = PCM.projectMetrics(p, data, today);
    assert.strictEqual(m.actualSpend, 3860000);
    assert.strictEqual(m.plannedSpend, 11100000);
    assert.strictEqual(m.contractTotal, 11500000);
    assert.strictEqual(m.milestoneDelayed, 1);
  });

  it('computes contract progress deviation', () => {
    const c = data.contracts.find(x => x.id === 'C006');
    const m = PCM.contractMetrics(c, data.fundRecords, today);
    assert.ok(m.elapsedRate > m.progress);
    assert.ok(m.progressDeviation > 0.2);
    assert.strictEqual(m.paid, 990000);
  });

  it('identifies delayed milestone and forecast delay', () => {
    const m = data.milestones.find(x => x.id === 'M003');
    const st = PCM.milestoneStatus(m, today);
    assert.strictEqual(st.status, '已逾期');
    assert.strictEqual(st.overdueDays, 27);
    assert.strictEqual(st.forecastDelayDays, 38);
  });

  it('builds monthly cashflow with plan and actual buckets', () => {
    const flow = PCM.monthlyCashflow(data.fundRecords);
    const apr = flow.find(x => x.month === '2026-04');
    assert.strictEqual(apr.plannedIn, 3000000);
    assert.strictEqual(apr.actualIn, 3000000);
    const dec = flow.find(x => x.month === '2026-12');
    assert.strictEqual(dec.actualOut, 1870000);
  });

  it('includes project manager and contract owner fields', () => {
    assert.ok(data.projects.every(p => p.manager));
    assert.ok(data.contracts.every(c => c.owner));
    assert.strictEqual(data.projects.find(p => p.id === 'P001').manager, '王强');
    assert.strictEqual(data.contracts.find(c => c.id === 'C001').owner, '刘洋');
  });
  it('detects unlinked data quality alerts', () => {
    const alerts = PCM.generateAlerts(data, today);
    assert.ok(alerts.some(a => a.rule === 'dataQuality' && a.target.includes('临时采购')));
  });
});
