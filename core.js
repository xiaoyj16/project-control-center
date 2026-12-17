(function (global) {
  'use strict';

  const PCM = {};
  const DAY_MS = 24 * 60 * 60 * 1000;

  function parseDate(value) {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function dateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function num(value) {
    const n = Number(value);
    return isFinite(n) ? n : 0;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function round(n, digits) {
    const p = Math.pow(10, digits == null ? 2 : digits);
    return Math.round((n + Number.EPSILON) * p) / p;
  }

  function sum(list, fn) {
    return list.reduce((acc, item) => acc + num(fn ? fn(item) : item), 0);
  }

  function byId(list) {
    const map = {};
    list.forEach(item => { map[item.id] = item; });
    return map;
  }

  function monthKey(value) {
    const d = parseDate(value);
    if (!d) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function fmtMoney(value, unit) {
    const n = num(value);
    if (unit === 'wan') return `${round(n / 10000, 2).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 万`;
    return `${round(n, 2).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
  }

  function fmtPercent(value) {
    if (!isFinite(value)) return '-';
    return `${round(value * 100, 1)}%`;
  }

  function daysBetween(a, b) {
    const da = parseDate(a), db = parseDate(b);
    if (!da || !db) return 0;
    return Math.round((db - da) / DAY_MS);
  }

  function defaultRules() {
    return [
      { id: 'budgetOverrun', name: '预算超支', enabled: true, threshold: 0, unit: '比例', description: '实际支出大于项目总预算' },
      { id: 'budgetDeviation', name: '预算执行偏差', enabled: true, threshold: 0.15, unit: '比例', description: '实际支出与到期计划支出偏差超过阈值' },
      { id: 'budgetStructure', name: '预算编制不闭环', enabled: true, threshold: 0.05, unit: '比例', description: '预算明细合计与项目总预算差异超过阈值' },
      { id: 'contractOverBudget', name: '合同超预算', enabled: true, threshold: 0.05, unit: '比例', description: '合同总额超过项目预算' },
      { id: 'contractProgressDeviation', name: '合同进度偏差', enabled: true, threshold: 0.2, unit: '比例', description: '合同时间进度与完成进度偏差超过阈值' },
      { id: 'contractPaymentDeviation', name: '合同付款偏差', enabled: true, threshold: 0.15, unit: '比例', description: '付款比例低于合同完成进度阈值' },
      { id: 'milestoneDelay', name: '里程碑逾期', enabled: true, threshold: 0, unit: '天', description: '里程碑基准日期已过但未完成' },
      { id: 'milestoneForecastDelay', name: '里程碑预计延期', enabled: true, threshold: 3, unit: '天', description: '预测完成日期晚于基准日期超过阈值' },
      { id: 'milestoneDueSoon', name: '里程碑临期', enabled: true, threshold: 14, unit: '天', description: '里程碑将在阈值天数内到期' },
      { id: 'fundingGap', name: '资金缺口', enabled: true, threshold: 0, unit: '金额', description: '累计实际流入小于累计实际流出' },
      { id: 'fundReceiptDeviation', name: '资金回款偏差', enabled: true, threshold: 0.15, unit: '比例', description: '实际流入低于计划流入阈值' },
      { id: 'projectScheduleDelay', name: '项目工期超期', enabled: true, threshold: 0, unit: '天', description: '项目计划结束日期已过但仍在执行' },
      { id: 'contractExpiring', name: '合同临期未完成', enabled: true, threshold: 30, unit: '天', description: '合同将在阈值天数内结束且完成度不足90%' },
      { id: 'dataQuality', name: '数据拉通缺失', enabled: true, threshold: 0, unit: '条', description: '业务单据未关联项目，无法进入联动分析' }
    ];
  }

  function defaultSettings() {
    return {
      orgName: '示范建设集团',
      currency: '元',
      displayUnit: 'wan',
      alertHorizonDays: 30
    };
  }

  function contractMetrics(contract, fundRecords, today) {
    const records = (fundRecords || []).filter(r => r.contractId === contract.id);
    const paid = sum(records.filter(r => r.direction === 'out' && r.recordType === 'actual'), r => r.amount);
    const received = sum(records.filter(r => r.direction === 'in' && r.recordType === 'actual'), r => r.amount);
    const amount = num(contract.amount);
    const start = parseDate(contract.startDate);
    const end = parseDate(contract.endDate);
    const now = parseDate(today);
    let elapsedRate = 0;
    if (start && end && end > start) {
      elapsedRate = clamp((now - start) / (end - start), 0, 1);
    }
    const progress = clamp(num(contract.progressPercent) / 100, 0, 1);
    return {
      amount,
      paid,
      received,
      remaining: amount - paid,
      paymentRate: amount ? paid / amount : 0,
      progress,
      elapsedRate,
      progressDeviation: round(elapsedRate - progress, 4),
      paymentDeviation: round(progress - (amount ? paid / amount : 0), 4),
      daysToEnd: end ? daysBetween(now, end) : null,
      daysFromStart: start ? daysBetween(start, now) : null
    };
  }

  function milestoneStatus(milestone, today) {
    const now = parseDate(today);
    const base = parseDate(milestone.baselineDate);
    const forecast = parseDate(milestone.forecastDate || milestone.baselineDate);
    const actual = parseDate(milestone.actualDate);
    let status = '未开始';
    if (actual) status = '已完成';
    else if (base && now > base) status = '已逾期';
    else if (forecast && base && forecast > base) status = '有风险';
    else if (base) status = '进行中';
    return {
      status,
      overdueDays: actual ? 0 : (base ? Math.max(0, daysBetween(base, now)) : 0),
      forecastDelayDays: forecast && base ? Math.max(0, daysBetween(base, forecast)) : 0,
      actualDelayDays: actual && base ? daysBetween(base, actual) : 0,
      dueInDays: actual ? null : (base ? daysBetween(now, base) : null)
    };
  }

  function projectMetrics(project, data, today) {
    const budgetItems = (data.budgetItems || []).filter(x => x.projectId === project.id);
    const contracts = (data.contracts || []).filter(x => x.projectId === project.id);
    const milestones = (data.milestones || []).filter(x => x.projectId === project.id);
    const funds = (data.fundRecords || []).filter(x => x.projectId === project.id);
    const now = parseDate(today);

    const totalBudget = num(project.totalBudget);
    const budgetPlanned = sum(budgetItems, x => x.plannedAmount);
    const plannedSpend = sum(budgetItems.filter(x => parseDate(x.plannedDate) && parseDate(x.plannedDate) <= now), x => x.plannedAmount);
    const actualSpend = sum(funds.filter(x => x.direction === 'out' && x.recordType === 'actual' && parseDate(x.date) && parseDate(x.date) <= now), x => x.amount);
    const actualIn = sum(funds.filter(x => x.direction === 'in' && x.recordType === 'actual' && parseDate(x.date) && parseDate(x.date) <= now), x => x.amount);
    const plannedIn = sum(funds.filter(x => x.direction === 'in' && x.recordType === 'plan' && parseDate(x.date) && parseDate(x.date) <= now), x => x.amount);
    const contractTotal = sum(contracts, x => x.amount);
    const paid = sum(funds.filter(x => x.direction === 'out' && x.recordType === 'actual'), x => x.amount);
    const ms = milestones.map(x => milestoneStatus(x, today));

    return {
      budgetItems,
      contracts,
      milestones,
      funds,
      totalBudget,
      budgetPlanned,
      plannedSpend,
      actualSpend,
      spendDeviation: actualSpend - plannedSpend,
      spendDeviationRate: plannedSpend ? (actualSpend - plannedSpend) / plannedSpend : 0,
      executionRate: totalBudget ? actualSpend / totalBudget : 0,
      budgetStructureDeviation: totalBudget ? (budgetPlanned - totalBudget) / totalBudget : 0,
      contractTotal,
      contractOverBudgetRate: totalBudget ? (contractTotal - totalBudget) / totalBudget : 0,
      paid,
      actualIn,
      plannedIn,
      receiptDeviation: plannedIn ? (actualIn - plannedIn) / plannedIn : 0,
      cashBalance: actualIn - actualSpend,
      milestoneTotal: milestones.length,
      milestoneDone: ms.filter(x => x.status === '已完成').length,
      milestoneDelayed: ms.filter(x => x.status === '已逾期').length,
      milestoneRisk: ms.filter(x => x.status === '有风险').length,
      daysToEnd: parseDate(project.endDate) ? daysBetween(now, project.endDate) : null,
      healthScore: calcHealthScore({
        spendDeviationRate: plannedSpend ? (actualSpend - plannedSpend) / plannedSpend : 0,
        contractOverBudgetRate: totalBudget ? (contractTotal - totalBudget) / totalBudget : 0,
        milestoneDelayed: ms.filter(x => x.status === '已逾期').length,
        milestoneRisk: ms.filter(x => x.status === '有风险').length,
        cashBalance: actualIn - actualSpend,
        milestoneTotal: milestones.length
      })
    };
  }

  function calcHealthScore(input) {
    let score = 100;
    score -= Math.min(30, Math.abs(num(input.spendDeviationRate)) * 100);
    score -= Math.min(20, Math.max(0, num(input.contractOverBudgetRate)) * 100);
    score -= Math.min(25, num(input.milestoneDelayed) * 8);
    score -= Math.min(10, num(input.milestoneRisk) * 4);
    if (num(input.cashBalance) < 0) score -= 15;
    return Math.round(clamp(score, 0, 100));
  }

  function monthlyCashflow(fundRecords) {
    const map = {};
    (fundRecords || []).forEach(r => {
      const key = monthKey(r.date);
      if (!key) return;
      if (!map[key]) map[key] = { month: key, plannedIn: 0, actualIn: 0, plannedOut: 0, actualOut: 0 };
      const bucket = `${r.recordType === 'plan' ? 'planned' : 'actual'}${r.direction === 'in' ? 'In' : 'Out'}`;
      map[key][bucket] += num(r.amount);
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month)).map(x => {
      x.plannedNet = x.plannedIn - x.plannedOut;
      x.actualNet = x.actualIn - x.actualOut;
      return x;
    });
  }

  function projectCashflow(fundRecords, projectId) {
    return monthlyCashflow((fundRecords || []).filter(r => r.projectId === projectId));
  }

  function alert(rule, level, title, target, detail, suggestion, metric) {
    return {
      id: `${rule}:${target || Math.random().toString(36).slice(2)}`,
      rule,
      level,
      title,
      target,
      detail,
      suggestion,
      metric
    };
  }

  function ruleMap(rules) {
    const map = {};
    (rules || []).forEach(r => { map[r.id] = r; });
    return map;
  }

  function generateAlerts(data, today) {
    const rules = ruleMap(data.rules);
    const alerts = [];
    const enabled = id => rules[id] && rules[id].enabled !== false;
    const th = id => num(rules[id] && rules[id].threshold);
    const projects = data.projects || [];

    projects.forEach(project => {
      const pm = projectMetrics(project, data, today);
      const name = project.name;

      if (enabled('budgetOverrun') && pm.actualSpend > pm.totalBudget * (1 + th('budgetOverrun'))) {
        alerts.push(alert('budgetOverrun', 'high', '预算超支', name,
          `实际支出 ${fmtMoney(pm.actualSpend)} 已超过总预算 ${fmtMoney(pm.totalBudget)}，超出 ${fmtMoney(pm.actualSpend - pm.totalBudget)}。`,
          '冻结非关键支出，发起预算变更评审，并核查超支责任科目。', pm.executionRate));
      }

      if (enabled('budgetDeviation') && pm.plannedSpend > 0 && Math.abs(pm.spendDeviationRate) > th('budgetDeviation')) {
        alerts.push(alert('budgetDeviation', pm.spendDeviationRate > 0 ? 'high' : 'medium', '预算执行偏差', name,
          `到期计划支出 ${fmtMoney(pm.plannedSpend)}，实际支出 ${fmtMoney(pm.actualSpend)}，偏差率 ${fmtPercent(pm.spendDeviationRate)}。`,
          pm.spendDeviationRate > 0 ? '复核成本动因与变更签证，必要时调整后续资金计划。' : '排查执行滞后原因，评估是否影响里程碑和合同履约。', pm.spendDeviationRate));
      }

      if (enabled('budgetStructure') && pm.totalBudget > 0 && Math.abs(pm.budgetStructureDeviation) > th('budgetStructure')) {
        alerts.push(alert('budgetStructure', 'medium', '预算编制不闭环', name,
          `预算明细合计 ${fmtMoney(pm.budgetPlanned)}，项目总预算 ${fmtMoney(pm.totalBudget)}，差异率 ${fmtPercent(pm.budgetStructureDeviation)}。`,
          '补齐或校准预算明细，确保计划预算可分解、可追踪。', pm.budgetStructureDeviation));
      }

      if (enabled('contractOverBudget') && pm.totalBudget > 0 && pm.contractOverBudgetRate > th('contractOverBudget')) {
        alerts.push(alert('contractOverBudget', 'high', '合同总额超预算', name,
          `合同总额 ${fmtMoney(pm.contractTotal)}，项目预算 ${fmtMoney(pm.totalBudget)}，超出率 ${fmtPercent(pm.contractOverBudgetRate)}。`,
          '核查未签合同与变更合同，控制新增承诺，推进预算调整审批。', pm.contractOverBudgetRate));
      }

      if (enabled('fundReceiptDeviation') && pm.plannedIn > 0 && pm.receiptDeviation < -th('fundReceiptDeviation')) {
        alerts.push(alert('fundReceiptDeviation', 'medium', '资金回款偏差', name,
          `计划流入 ${fmtMoney(pm.plannedIn)}，实际流入 ${fmtMoney(pm.actualIn)}，偏差率 ${fmtPercent(pm.receiptDeviation)}。`,
          '跟进回款条件与业主确认流程，调整资金筹措与付款节奏。', pm.receiptDeviation));
      }

      if (enabled('fundingGap') && pm.cashBalance < -th('fundingGap')) {
        alerts.push(alert('fundingGap', pm.cashBalance < 0 ? 'high' : 'medium', '资金缺口', name,
          `累计实际流入 ${fmtMoney(pm.actualIn)}，累计实际流出 ${fmtMoney(pm.actualSpend)}，缺口 ${fmtMoney(Math.abs(pm.cashBalance))}。`,
          '安排融资、预收款或调整付款计划，避免停工与违约。', pm.cashBalance));
      }

      if (enabled('projectScheduleDelay') && pm.daysToEnd !== null && pm.daysToEnd < -th('projectScheduleDelay') && project.status !== '已完工') {
        alerts.push(alert('projectScheduleDelay', 'high', '项目工期超期', name,
          `计划结束日期 ${project.endDate}，已超期 ${Math.abs(pm.daysToEnd)} 天。`,
          '评估赶工方案、顺延责任和费用影响，更新项目基线。', pm.daysToEnd));
      }
    });

    (data.contracts || []).forEach(contract => {
      const cm = contractMetrics(contract, data.fundRecords || [], today);
      const project = projects.find(p => p.id === contract.projectId);
      const label = `${contract.contractNo} ${contract.name}`;

      if (enabled('contractProgressDeviation') && cm.progressDeviation > th('contractProgressDeviation')) {
        alerts.push(alert('contractProgressDeviation', cm.progressDeviation > 0.3 ? 'high' : 'medium', '合同进度滞后', label,
          `时间进度 ${fmtPercent(cm.elapsedRate)}，完成进度 ${fmtPercent(cm.progress)}，滞后 ${fmtPercent(cm.progressDeviation)}。`,
          '要求承包商提交纠偏计划，核对里程碑与资源投入。', cm.progressDeviation));
      }

      if (enabled('contractPaymentDeviation') && cm.amount > 0 && cm.paymentDeviation > th('contractPaymentDeviation')) {
        alerts.push(alert('contractPaymentDeviation', 'medium', '合同付款滞后', label,
          `完成进度 ${fmtPercent(cm.progress)}，付款比例 ${fmtPercent(cm.paymentRate)}，付款滞后 ${fmtPercent(cm.paymentDeviation)}。`,
          '核对验收与计量资料，按合同条款推进付款审批。', cm.paymentDeviation));
      }

      if (enabled('contractExpiring') && cm.daysToEnd !== null && cm.daysToEnd >= 0 && cm.daysToEnd <= th('contractExpiring') && cm.progress < 0.9) {
        alerts.push(alert('contractExpiring', 'medium', '合同临期未完成', label,
          `合同将在 ${cm.daysToEnd} 天后结束，当前完成进度 ${fmtPercent(cm.progress)}。`,
          '评估延期、追加资源或合同变更，明确责任与费用。', cm.daysToEnd));
      }

      if (!contract.projectId && project === undefined && enabled('dataQuality')) {
        alerts.push(alert('dataQuality', 'low', '合同未关联项目', label,
          '该合同没有关联项目，无法参与项目预算和资金联动分析。', '补充项目关联关系。', 1));
      }
    });

    (data.milestones || []).forEach(m => {
      const ms = milestoneStatus(m, today);
      const project = projects.find(p => p.id === m.projectId);
      const label = `${project ? project.name + ' / ' : ''}${m.name}`;
      if (enabled('milestoneDelay') && ms.overdueDays > th('milestoneDelay')) {
        alerts.push(alert('milestoneDelay', ms.overdueDays > 15 ? 'high' : 'medium', '里程碑逾期', label,
          `基准日期 ${m.baselineDate}，已逾期 ${ms.overdueDays} 天，尚未确认完成。`,
          '确认阻塞原因、责任方和赶工措施，更新预测完成日期。', ms.overdueDays));
      }
      if (enabled('milestoneForecastDelay') && ms.forecastDelayDays > th('milestoneForecastDelay')) {
        alerts.push(alert('milestoneForecastDelay', ms.forecastDelayDays > 15 ? 'high' : 'medium', '里程碑预计延期', label,
          `基准日期 ${m.baselineDate}，预测日期 ${m.forecastDate || m.baselineDate}，预计延期 ${ms.forecastDelayDays} 天。`,
          '提前协调资源与外部依赖，必要时启动变更与干系人沟通。', ms.forecastDelayDays));
      }
      if (enabled('milestoneDueSoon') && ms.dueInDays !== null && ms.dueInDays >= 0 && ms.dueInDays <= th('milestoneDueSoon')) {
        alerts.push(alert('milestoneDueSoon', 'low', '里程碑临期', label,
          `将在 ${ms.dueInDays} 天后到达基准日期 ${m.baselineDate}。`,
          '核对交付条件、验收标准和责任人准备情况。', ms.dueInDays));
      }
    });

    ['budgetItems', 'fundRecords'].forEach(entity => {
      (data[entity] || []).forEach(item => {
        if (enabled('dataQuality') && !item.projectId) {
          alerts.push(alert('dataQuality', 'low', '数据未关联项目', `${entity === 'budgetItems' ? item.code || item.name : item.note || item.id}`,
            '未关联项目，不能参与项目级动态分析和预警。', '补充项目关联。', 1));
        }
      });
    });

    const order = { high: 0, medium: 1, low: 2 };
    return alerts.sort((a, b) => order[a.level] - order[b.level]);
  }

  function summary(data, today) {
    const metrics = (data.projects || []).map(p => projectMetrics(p, data, today));
    const alerts = generateAlerts(data, today);
    return {
      projectTotal: metrics.length,
      activeProjects: (data.projects || []).filter(p => p.status === '在建' || p.status === '执行中').length,
      totalBudget: sum(metrics, m => m.totalBudget),
      actualSpend: sum(metrics, m => m.actualSpend),
      plannedSpend: sum(metrics, m => m.plannedSpend),
      contractTotal: sum(metrics, m => m.contractTotal),
      paid: sum(metrics, m => m.paid),
      actualIn: sum(metrics, m => m.actualIn),
      cashBalance: sum(metrics, m => m.cashBalance),
      milestoneTotal: sum(metrics, m => m.milestoneTotal),
      milestoneDelayed: sum(metrics, m => m.milestoneDelayed),
      milestoneRisk: sum(metrics, m => m.milestoneRisk),
      milestoneDone: sum(metrics, m => m.milestoneDone),
      highAlerts: alerts.filter(a => a.level === 'high').length,
      mediumAlerts: alerts.filter(a => a.level === 'medium').length,
      lowAlerts: alerts.filter(a => a.level === 'low').length,
      alerts,
      metrics
    };
  }

  function emptyData() {
    return {
      settings: defaultSettings(),
      rules: defaultRules(),
      projects: [],
      budgetItems: [],
      contracts: [],
      milestones: [],
      fundRecords: []
    };
  }

  PCM.parseDate = parseDate;
  PCM.dateStr = dateStr;
  PCM.todayStr = () => dateStr(new Date());
  PCM.num = num;
  PCM.round = round;
  PCM.sum = sum;
  PCM.byId = byId;
  PCM.monthKey = monthKey;
  PCM.fmtMoney = fmtMoney;
  PCM.fmtPercent = fmtPercent;
  PCM.daysBetween = daysBetween;
  PCM.defaultRules = defaultRules;
  PCM.defaultSettings = defaultSettings;
  PCM.contractMetrics = contractMetrics;
  PCM.milestoneStatus = milestoneStatus;
  PCM.projectMetrics = projectMetrics;
 PCM.monthlyCashflow = monthlyCashflow;
  PCM.projectCashflow = projectCashflow;
  PCM.generateAlerts = generateAlerts;
  PCM.summary = summary;
  PCM.emptyData = emptyData;

  if (typeof module !== 'undefined' && module.exports) module.exports = PCM;
  else global.PCM = PCM;
})(typeof window !== 'undefined' ? window : globalThis);
