(function (global) {
  'use strict';

  const PF = {};
  const DAY_MS = 86400000;

  const PROCESS_STAGES = [
    { code: 'initiation', name: '立项', phase: '立项启动', owner: '项目组', deliverable: '项目立项通知', gate: '立项批准', milestone: true },
    { code: 'scheme', name: '方案编制', phase: '立项启动', owner: '项目组', deliverable: '项目方案', gate: '方案成稿', milestone: false },
    { code: 'schemeReview', name: '方案预审查', phase: '立项启动', owner: '部门领导、生产运行部', deliverable: '预审查意见', gate: '预审查通过', milestone: true },
    { code: 'budget', name: '预算申请与审批', phase: '预算造价', owner: '项目组、部门领导、财务部', deliverable: 'OA预算审批文件', gate: '预算批复', milestone: true },
    { code: 'cost', name: '项目造价与前置审查', phase: '预算造价', owner: '项目组、部门领导、造价中心', deliverable: '控制价文件', gate: '控制价确认', milestone: true },
    { code: 'procurementPlan', name: '非招标需求计划', phase: '采购执行', owner: '项目组', deliverable: '需求计划', gate: '需求计划确认', milestone: false },
    { code: 'procurementApproval', name: '非招标方案与文件报审', phase: '采购执行', owner: '项目组', deliverable: '采购方案文件报审、邀请函、采购文件', gate: '采购方案批准', milestone: true },
    { code: 'evaluation', name: '评审、谈判与询价', phase: '采购执行', owner: '采购（评审）小组', deliverable: '初评、谈判、询价记录、评审报告', gate: '评审结论确认', milestone: true },
    { code: 'procurementResult', name: '非招标结果确认', phase: '采购执行', owner: '项目组', deliverable: '非招标结果', gate: '采购结果确认', milestone: true },
    { code: 'contractNegotiation', name: '合同谈判', phase: '合同签订', owner: '甲方乙方', deliverable: '合同谈判记录单', gate: '谈判结论确认', milestone: true },
    { code: 'contractApproval', name: '合同申报与签订', phase: '合同签订', owner: '合同管理', deliverable: '合同签约审查审批表、正式合同文本', gate: '合同签订完成', milestone: true },
    { code: 'erpExecution', name: 'ERP采购订单与服务确认', phase: '履约支付', owner: 'ERP/SAP', deliverable: '采购订单、服务确认单', gate: '订单及服务确认完成', milestone: false },
    { code: 'acceptance', name: '验收组织', phase: '验收结算', owner: '项目组、甲方', deliverable: '验收资料、验收意见书', gate: '验收通过', milestone: true },
    { code: 'settlement', name: '结算造价审查', phase: '验收结算', owner: '造价中心', deliverable: '项目结算审定书', gate: '结算审定完成', milestone: true },
    { code: 'change', name: '合同变更', phase: '变更管理', owner: '合同管理、甲方乙方', deliverable: '合同变更协议', gate: '变更合同签订', milestone: false },
    { code: 'payment', name: '发票、审批与支付', phase: '履约支付', owner: '财务、BPM、TR', deliverable: '支付完成凭证', gate: '支付完成', milestone: true }
  ];

  const PHASES = ['立项启动', '预算造价', '采购执行', '合同签订', '履约支付', '验收结算', '变更管理'];
  const DONE = ['已完成', '已通过', '已签订', '已审定', '已支付'];
  const BLOCKED = ['受阻', '退回', '暂停'];

  function num(value) { const n = Number(value); return isFinite(n) ? n : 0; }
  function date(value) { const d = new Date(value); return isNaN(d.getTime()) ? null : d; }
  function days(a, b) { const x = date(a), y = date(b); return x && y ? Math.round((y - x) / DAY_MS) : 0; }
  function statusOf(record, today) {
    const progress = Math.max(0, Math.min(100, num(record.progress)));
    if (DONE.includes(record.status)) return { code: 'done', label: '已完成', progress: 100, overdue: false };
    if (BLOCKED.includes(record.status)) return { code: 'blocked', label: record.status, progress, overdue: false };
    const overdue = record.dueDate && days(today, record.dueDate) < 0;
    if (overdue) return { code: 'overdue', label: '已逾期', progress, overdue: true, overdueDays: Math.abs(days(today, record.dueDate)) };
    if (progress >= 80) return { code: 'risk', label: '临期冲刺', progress, overdue: false };
    if (progress > 0) return { code: 'running', label: '进行中', progress, overdue: false };
    return { code: 'pending', label: '未开始', progress: 0, overdue: false };
  }

  function normalize(data) {
    if (!Array.isArray(data.processRecords)) data.processRecords = [];
    data.processRecords.forEach(item => {
      item.progress = num(item.progress);
      item.stageCode = String(item.stageCode || '');
      item.projectId = String(item.projectId || '');
    });
    return data;
  }

  function recordsByProject(data, projectId) {
    const map = new Map();
    (data.processRecords || []).filter(x => !projectId || x.projectId === projectId).forEach(item => {
      if (!map.has(item.stageCode) || (item.updatedAt || '') > (map.get(item.stageCode).updatedAt || '')) map.set(item.stageCode, item);
    });
    return map;
  }

  function projectProcessMetrics(data, project, today) {
    const records = recordsByProject(data, project.id);
    const stages = PROCESS_STAGES.map((stage, index) => {
      const record = records.get(stage.code) || {};
      const status = statusOf(record, today);
      return Object.assign({}, stage, {
        order: index + 1,
        status: record.status || status.label,
        progress: status.progress,
        owner: record.owner || stage.owner,
        deliverable: record.deliverable || stage.deliverable,
        startDate: record.startDate || '',
        dueDate: record.dueDate || '',
        actualDate: record.actualDate || '',
        note: record.note || '',
        result: status
      });
    });
    const completed = stages.filter(x => x.result.code === 'done').length;
    const overdue = stages.filter(x => x.result.overdue).length;
    const blocked = stages.filter(x => x.result.code === 'blocked').length;
    const running = stages.filter(x => x.result.code === 'running' || x.result.code === 'risk').length;
    const current = stages.find(x => x.result.code !== 'done') || stages[stages.length - 1];
    const progress = stages.length ? Math.round(stages.reduce((sum, x) => sum + x.progress, 0) / stages.length) : 0;
    const nextMilestone = stages.find(x => x.milestone && x.result.code !== 'done');
    return {
      projectId: project.id,
      projectName: project.name,
      manager: project.manager,
      stages,
      completed,
      overdue,
      blocked,
      running,
      progress,
      currentStage: current ? current.name : '流程完成',
      currentStageCode: current ? current.code : '',
      nextMilestone: nextMilestone ? nextMilestone.name : '无',
      nextMilestoneDue: nextMilestone ? nextMilestone.dueDate : '',
      lastStage: stages.filter(x => x.result.code === 'done').slice(-1)[0] || null,
      finished: completed === stages.length
    };
  }

  function metrics(data, today) {
    const projects = data.projects || [];
    const projectMetrics = projects.map(project => projectProcessMetrics(data, project, today));
    return {
      processProjectTotal: projectMetrics.length,
      processRunning: projectMetrics.filter(x => !x.finished).length,
      processCompleted: projectMetrics.filter(x => x.finished).length,
      processOverdue: projectMetrics.reduce((sum, x) => sum + x.overdue, 0),
      processBlocked: projectMetrics.reduce((sum, x) => sum + x.blocked, 0),
      processAverageProgress: projectMetrics.length ? Math.round(projectMetrics.reduce((sum, x) => sum + x.progress, 0) / projectMetrics.length) : 0,
      projectProcessMetrics: projectMetrics
    };
  }

  function alerts(data, today) {
    const out = [];
    metrics(data, today).projectProcessMetrics.forEach(pm => {
      pm.stages.filter(stage => stage.result.overdue).forEach(stage => {
        out.push({
          level: stage.result.overdueDays > 15 ? 'high' : 'medium',
          title: '流程阶段逾期',
          target: `${pm.projectName} / ${stage.name}`,
          detail: `计划完成日期 ${stage.dueDate || '-'}，当前进度 ${stage.progress}%，已逾期 ${stage.result.overdueDays} 天。`,
          suggestion: '定位阻塞环节，明确责任人和补救措施，必要时启动流程催办或变更。',
          metric: stage.result.overdueDays
        });
      });
      pm.stages.filter(stage => stage.result.code === 'blocked').forEach(stage => {
        out.push({
          level: 'high',
          title: '流程受阻',
          target: `${pm.projectName} / ${stage.name}`,
          detail: `流程状态为 ${stage.status}，责任方 ${stage.owner}。`,
          suggestion: '立即组织跨部门协调，明确退回原因和处理时限。',
          metric: 1
        });
      });
      if (pm.nextMilestone && pm.nextMilestone.dueDate && days(today, pm.nextMilestone.dueDate) <= 7 && days(today, pm.nextMilestone.dueDate) >= 0) {
        out.push({
          level: 'medium',
          title: '关键流程节点临期',
          target: `${pm.projectName} / ${pm.nextMilestone.name}`,
          detail: `距离基准日期还有 ${days(today, pm.nextMilestone.dueDate)} 天，当前流程进度 ${pm.progress}%。`,
          suggestion: '核对交付条件、验收标准和审批材料，确保节点按期闭环。',
          metric: days(today, pm.nextMilestone.dueDate)
        });
      }
    });
    return out;
  }

  function milestoneStatus(m, today) {
    if (m.actualDate) return { code: 'done', label: '已完成', delay: days(m.baselineDate, m.actualDate) };
    const overdue = days(m.baselineDate, today);
    if (overdue > 0) return { code: 'overdue', label: '已逾期', delay: overdue };
    const forecastDelay = days(m.baselineDate, m.forecastDate || m.baselineDate);
    if (forecastDelay > 0) return { code: 'risk', label: '有风险', delay: forecastDelay };
    return { code: 'running', label: '进行中', delay: 0 };
  }

  function phaseOfMilestone(m) {
    if (m.phase && PHASES.includes(m.phase)) return m.phase;
    const text = `${m.name || ''}${m.deliverable || ''}${m.note || ''}`;
    if (/立项|需求/.test(text)) return '立项启动';
    if (/预算|造价|控制价|结算/.test(text)) return '预算造价';
    if (/采购|到货|招标|评审|询价/.test(text)) return '采购执行';
    if (/合同|签订/.test(text)) return '合同签订';
    if (/支付|发票|报账/.test(text)) return '履约支付';
    if (/验收|试运行|上线|联调/.test(text)) return '验收结算';
    if (/变更/.test(text)) return '变更管理';
    return '验收结算';
  }

  function milestoneComparison(data, today) {
    const projects = data.projects || [];
    const milestones = data.milestones || [];
    const rows = projects.map(project => {
      const list = milestones.filter(m => m.projectId === project.id).map(m => Object.assign({}, m, { phase: phaseOfMilestone(m), statusInfo: milestoneStatus(m, today) }));
      const delayed = list.filter(m => m.statusInfo.code === 'overdue');
      const risk = list.filter(m => m.statusInfo.code === 'risk');
      const done = list.filter(m => m.statusInfo.code === 'done');
      const process = projectProcessMetrics(data, project, today);
      const cells = PHASES.map(phase => {
        const items = list.filter(m => m.phase === phase);
        const worst = items.some(m => m.statusInfo.code === 'overdue') ? 'overdue' : items.some(m => m.statusInfo.code === 'risk') ? 'risk' : items.some(m => m.statusInfo.code === 'done') ? 'done' : items.length ? 'running' : 'empty';
        const maxDelay = items.reduce((max, m) => Math.max(max, m.statusInfo.delay || 0), 0);
        return { phase, items, status: worst, maxDelay };
      });
      return {
        project,
        milestones: list,
        cells,
        delayed: delayed.length,
        risk: risk.length,
        done: done.length,
        total: list.length,
        completion: list.length ? Math.round(done.length / list.length * 100) : 0,
        processProgress: process.progress,
        currentStage: process.currentStage,
        maxDelay: list.reduce((max, m) => Math.max(max, m.statusInfo.delay || 0), 0)
      };
    });
    const averageProgress = rows.length ? Math.round(rows.reduce((sum, r) => sum + r.processProgress, 0) / rows.length) : 0;
    rows.forEach(row => { row.progressGap = row.processProgress - averageProgress; });
    return { phases: PHASES, rows, averageProgress };
  }

  function sample() {
    const base = (projectId, stage, status, progress, owner, start, due, actual, note) => ({
      id: `PR-${projectId}-${stage}`, projectId, stageCode: stage, status, progress, owner, startDate: start, dueDate: due, actualDate: actual, note, updatedAt: actual || due || start
    });
    return {
      processRecords: [
        base('P001', 'initiation', '已完成', 100, '项目组', '2026-03-01', '2026-03-05', '2026-03-05', '立项批复完成'),
        base('P001', 'scheme', '已完成', 100, '王强', '2026-03-06', '2026-03-20', '2026-03-19', '方案已编制'),
        base('P001', 'schemeReview', '已完成', 100, '部门领导、生产运行部', '2026-03-21', '2026-03-28', '2026-03-27', '预审查通过'),
        base('P001', 'budget', '已完成', 100, '项目组、财务部', '2026-03-29', '2026-04-10', '2026-04-12', '预算批复完成'),
        base('P001', 'cost', '已完成', 100, '造价中心', '2026-04-13', '2026-05-10', '2026-05-08', '控制价确认'),
        base('P001', 'procurementPlan', '已完成', 100, '项目组', '2026-05-11', '2026-05-20', '2026-05-20', '需求计划确认'),
        base('P001', 'procurementApproval', '已完成', 100, '项目组', '2026-05-21', '2026-06-05', '2026-06-04', '采购方案批准'),
        base('P001', 'evaluation', '已完成', 100, '采购（评审）小组', '2026-06-06', '2026-07-10', '2026-07-12', '评审完成'),
        base('P001', 'procurementResult', '已完成', 100, '项目组', '2026-07-13', '2026-07-18', '2026-07-20', '到货验收完成'),
        base('P001', 'contractNegotiation', '已完成', 100, '甲方乙方', '2026-04-01', '2026-04-18', '2026-04-18', '谈判完成'),
        base('P001', 'contractApproval', '已完成', 100, '合同管理', '2026-04-19', '2026-05-10', '2026-05-10', '合同已签订'),
        base('P001', 'erpExecution', '进行中', 65, 'ERP/SAP', '2026-08-01', '2026-12-20', '', '订单执行中'),
        base('P001', 'acceptance', '进行中', 55, '项目组、甲方', '2026-11-01', '2026-12-25', '', '等待终验收'),
        base('P001', 'settlement', '未开始', 0, '造价中心', '2026-12-26', '2027-01-15', '', '待验收后启动'),
        base('P001', 'change', '未开始', 0, '合同管理', '', '', '', '暂无变更'),
        base('P001', 'payment', '进行中', 45, '财务、BPM、TR', '2026-09-01', '2026-12-31', '', '阶段款支付中'),

        base('P002', 'initiation', '已完成', 100, '项目组', '2026-06-01', '2026-06-05', '2026-06-05', '立项完成'),
        base('P002', 'scheme', '已完成', 100, '李敏', '2026-06-06', '2026-06-20', '2026-06-19', '方案完成'),
        base('P002', 'schemeReview', '已完成', 100, '部门领导、生产运行部', '2026-06-21', '2026-06-28', '2026-06-27', '审查通过'),
        base('P002', 'budget', '已完成', 100, '项目组、财务部', '2026-06-29', '2026-07-10', '2026-07-09', '预算批复'),
        base('P002', 'cost', '已完成', 100, '造价中心', '2026-07-11', '2026-07-25', '2026-07-24', '控制价确认'),
        base('P002', 'procurementPlan', '已完成', 100, '项目组', '2026-07-26', '2026-08-02', '2026-08-02', '需求计划确认'),
        base('P002', 'procurementApproval', '已完成', 100, '项目组', '2026-08-03', '2026-08-18', '2026-08-18', '方案批准'),
        base('P002', 'evaluation', '已完成', 100, '采购（评审）小组', '2026-08-19', '2026-09-10', '2026-09-12', '评审完成'),
        base('P002', 'procurementResult', '已完成', 100, '项目组', '2026-09-13', '2026-09-18', '2026-09-18', '结果确认'),
        base('P002', 'contractNegotiation', '已完成', 100, '甲方乙方', '2026-07-01', '2026-07-18', '2026-07-18', '谈判完成'),
        base('P002', 'contractApproval', '已完成', 100, '合同管理', '2026-07-19', '2026-08-10', '2026-08-10', '合同签订'),
        base('P002', 'erpExecution', '进行中', 72, 'ERP/SAP', '2026-09-01', '2026-12-31', '', '平台执行中'),
        base('P002', 'acceptance', '进行中', 40, '项目组、甲方', '2026-12-01', '2027-01-10', '', '平台环境交付'),
        base('P002', 'settlement', '未开始', 0, '造价中心', '2027-01-11', '2027-02-10', '', '待启动'),
        base('P002', 'change', '未开始', 0, '合同管理', '', '', '', '暂无变更'),
        base('P002', 'payment', '进行中', 50, '财务、BPM、TR', '2026-10-01', '2026-12-31', '', '支付中'),

        base('P003', 'initiation', '已完成', 100, '项目组', '2026-09-01', '2026-09-05', '2026-09-05', '立项完成'),
        base('P003', 'scheme', '已完成', 100, '赵磊', '2026-09-06', '2026-09-20', '2026-09-20', '方案完成'),
        base('P003', 'schemeReview', '已完成', 100, '部门领导、生产运行部', '2026-09-21', '2026-09-28', '2026-09-28', '审查通过'),
        base('P003', 'budget', '已完成', 100, '项目组、财务部', '2026-09-29', '2026-10-10', '2026-10-11', '预算批复'),
        base('P003', 'cost', '已完成', 100, '造价中心', '2026-10-12', '2026-10-25', '2026-10-24', '控制价确认'),
        base('P003', 'procurementPlan', '已完成', 100, '项目组', '2026-10-26', '2026-11-02', '2026-11-02', '需求确认'),
        base('P003', 'procurementApproval', '已完成', 100, '项目组', '2026-11-03', '2026-11-18', '2026-11-18', '方案批准'),
        base('P003', 'evaluation', '已完成', 100, '采购（评审）小组', '2026-11-19', '2026-12-01', '2026-12-02', '评审完成'),
        base('P003', 'procurementResult', '已完成', 100, '项目组', '2026-12-03', '2026-12-08', '2026-12-08', '结果确认'),
        base('P003', 'contractNegotiation', '已完成', 100, '甲方乙方', '2026-10-01', '2026-10-18', '2026-10-18', '谈判完成'),
        base('P003', 'contractApproval', '已完成', 100, '合同管理', '2026-10-19', '2026-11-08', '2026-11-08', '合同签订'),
        base('P003', 'erpExecution', '进行中', 30, 'ERP/SAP', '2026-12-09', '2027-02-28', '', '开发执行中'),
        base('P003', 'acceptance', '进行中', 25, '项目组、甲方', '2026-12-10', '2027-02-20', '', '试运行准备中'),
        base('P003', 'settlement', '未开始', 0, '造价中心', '2027-02-21', '2027-03-15', '', '待启动'),
        base('P003', 'change', '未开始', 0, '合同管理', '', '', '', '暂无变更'),
        base('P003', 'payment', '进行中', 20, '财务、BPM、TR', '2026-12-01', '2027-03-31', '', '首期款已支付')
      ]
    };
  }

  PF.PROCESS_STAGES = PROCESS_STAGES;
  PF.PHASES = PHASES;
  PF.normalize = normalize;
  PF.statusOf = statusOf;
  PF.projectProcessMetrics = projectProcessMetrics;
  PF.metrics = metrics;
  PF.alerts = alerts;
  PF.milestoneComparison = milestoneComparison;
  PF.sample = sample;

  if (typeof module !== 'undefined' && module.exports) module.exports = PF;
  else global.PCM_PROCESS = PF;
})(typeof window !== 'undefined' ? window : globalThis);
