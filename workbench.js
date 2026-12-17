(function (global) {
  'use strict';

  const WB = {};
  const COLLECTIONS = [
    'worklogs', 'keyTasks', 'personnel', 'trainings', 'achievements', 'awards',
    'partyInfo', 'partyStudies', 'partyMeetings', 'partyMembers', 'partyTalks',
    'partyTeams', 'partyPairs', 'partyNews', 'assets', 'securityRecords',
    'contractPlans', 'imports', 'notifications'
  ];

  function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }
  function date(v) { const d = new Date(v); return isNaN(d.getTime()) ? null : d; }
  function days(a, b) { const x = date(a), y = date(b); return x && y ? Math.round((y - x) / 86400000) : 0; }
  function sum(list, fn) { return (list || []).reduce((acc, x) => acc + num(fn ? fn(x) : x), 0); }

  function emptyCollections() {
    const out = {};
    COLLECTIONS.forEach(k => { out[k] = []; });
    return out;
  }

  function normalize(data) {
    COLLECTIONS.forEach(k => { data[k] = Array.isArray(data[k]) ? data[k] : []; });
    return data;
  }

  function keyTaskStatus(task, today) {
    const overdue = task.endDate && !['已完成', '已取消'].includes(task.status) && days(task.endDate, today) < 0;
    const dueSoon = task.endDate && !['已完成', '已取消'].includes(task.status) && days(today, task.endDate) <= 7;
    return {
      overdue,
      dueSoon,
      progress: num(task.progress),
      status: overdue ? '已逾期' : task.status || '进行中'
    };
  }

  function contractPlanMetrics(plan, contract, today) {
    const stages = Array.isArray(plan.stages) ? plan.stages : [];
    const amount = num(contract && contract.amount);
    const planAmount = sum(stages, s => s.planAmount);
    const paidAmount = sum(stages, s => s.paidAmount);
    const ratio = sum(stages, s => num(s.ratio));
    const overdueStages = stages.filter(s => s.dueDate && !s.acceptanceDate && days(s.dueDate, today) < 0);
    const unaccepted = stages.filter(s => !s.acceptanceDate);
    return {
      stageCount: stages.length,
      planAmount,
      paidAmount,
      unpaidAmount: planAmount - paidAmount,
      ratio,
      ratioComplete: amount ? planAmount / amount : 0,
      paidRate: planAmount ? paidAmount / planAmount : 0,
      overdueStages: overdueStages.length,
      unaccepted: unaccepted.length,
      mode: plan.mode || '一次性验收'
    };
  }

  function metrics(data, today) {
    const keyTasks = data.keyTasks || [];
    const taskStats = keyTasks.map(t => keyTaskStatus(t, today));
    const assets = data.assets || [];
    const security = data.securityRecords || [];
    const plans = data.contractPlans || [];
    const contracts = data.contracts || [];
    const planStats = plans.map(p => contractPlanMetrics(p, contracts.find(c => c.id === p.contractId), today));
    return {
      worklogTotal: (data.worklogs || []).length,
      keyTaskTotal: keyTasks.length,
      keyTaskOverdue: taskStats.filter(t => t.overdue).length,
      keyTaskDueSoon: taskStats.filter(t => t.dueSoon).length,
      keyTaskCompleted: keyTasks.filter(t => t.status === '已完成').length,
      keyTaskCompletionRate: keyTasks.length ? keyTasks.filter(t => t.status === '已完成').length / keyTasks.length : 0,
      personnelTotal: (data.personnel || []).length,
      trainingTotal: (data.trainings || []).length,
      achievementTotal: (data.achievements || []).length,
      awardTotal: (data.awards || []).length,
      partyMemberTotal: (data.partyMembers || []).length,
      partyStudyTotal: (data.partyStudies || []).length,
      partyMeetingTotal: (data.partyMeetings || []).length,
      assetTotal: assets.length,
      assetValue: sum(assets, a => a.value),
      assetAbnormal: assets.filter(a => a.status && a.status !== '正常').length,
      securityTotal: security.length,
      securityRisk: sum(security, s => s.riskCount),
      securityCheckOverdue: security.filter(s => s.nextCheckDate && days(today, s.nextCheckDate) < 0).length,
      contractPlanTotal: plans.length,
      contractPlanOverdue: planStats.filter(p => p.overdueStages > 0).length,
      contractPlanUnpaid: sum(planStats, p => p.unpaidAmount),
      notificationTotal: (data.notifications || []).length,
      importTotal: (data.imports || []).length
    };
  }

  function alerts(data, today) {
    const out = [];
    const add = (level, title, target, detail, suggestion, metric) => out.push({ level, title, target, detail, suggestion, metric });

    (data.keyTasks || []).forEach(task => {
      const st = keyTaskStatus(task, today);
      if (st.overdue) add('high', '重点工作逾期', task.title, `计划完成日期 ${task.endDate}，当前状态 ${task.status}，进度 ${st.progress}%。`, '明确阻塞原因、责任人和补救计划，必要时调整目标或资源。', st.progress);
      else if (st.dueSoon && st.progress < 80) add('medium', '重点工作临期', task.title, `将在 ${days(today, task.endDate)} 天后到期，当前进度 ${st.progress}%。`, '加快执行或提前说明风险，避免逾期。', st.progress);
    });

    (data.assets || []).forEach(asset => {
      if (asset.status && asset.status !== '正常') add('medium', '资产状态异常', asset.name, `资产编号 ${asset.code || '-'}，状态 ${asset.status}，位置 ${asset.location || '-'}。`, '安排检修、调剂或报废流程，并同步更新台账。', 1);
    });

    (data.securityRecords || []).forEach(rec => {
      if (rec.nextCheckDate && days(today, rec.nextCheckDate) < 0) add('high', '安全检查逾期', rec.systemName, `下次检查日期 ${rec.nextCheckDate}，已逾期 ${Math.abs(days(today, rec.nextCheckDate))} 天。`, '立即组织复检，闭环风险项并留存检查记录。', Math.abs(days(today, rec.nextCheckDate)));
      if (num(rec.riskCount) > 0) add('medium', '存在安全风险', rec.systemName, `当前风险数 ${num(rec.riskCount)}，说明：${rec.note || '-'}`, '评估风险等级并制定整改计划。', num(rec.riskCount));
    });

    (data.partyStudies || []).forEach(study => {
      const rate = num(study.completionRate);
      if (rate < 80) add('low', '学习计划完成率偏低', study.title, `计划日期 ${study.planDate || '-'}，完成率 ${rate}%。`, '补充学习记录并更新参学人员情况。', rate);
    });

    (data.contractPlans || []).forEach(plan => {
      const contract = (data.contracts || []).find(c => c.id === plan.contractId);
      const st = contractPlanMetrics(plan, contract, today);
      if (st.overdueStages > 0) add('high', '合同验收阶段逾期', contract ? contract.name : plan.contractId, `验收模式 ${st.mode}，逾期阶段 ${st.overdueStages} 个，未入账金额 ${st.unpaidAmount}。`, '组织验收与入账，必要时启动变更或催办流程。', st.overdueStages);
      if (st.planAmount > num(contract && contract.amount) * 1.01) add('high', '合同计划金额超限', contract ? contract.name : plan.contractId, `阶段计划金额合计 ${st.planAmount}，合同金额 ${num(contract && contract.amount)}。`, '调整阶段比例或金额，确保计划合计不超过合同金额。', st.planAmount);
    });

    (data.personnel || []).forEach(p => {
      if (!p.employeeNo) add('low', '人员档案缺少员工编号', p.name, '员工编号为空，会影响用户、考核和党员数据对齐。', '补充员工编号并核对唯一性。', 1);
    });

    return out;
  }

  function sample() {
    return {
      worklogs: [
        { id: 'W001', projectId: 'P001', date: '2026-12-10', title: '设备到货协调', content: '协调第一批设备到货和现场交接。', progress: 100, issue: '清关文件补齐', nextPlan: '跟进第二批到货', author: '王强' },
        { id: 'W002', projectId: 'P002', date: '2026-12-12', title: '平台环境联调', content: '完成平台环境部署和权限初始化。', progress: 80, issue: '接口权限待确认', nextPlan: '补充联调用例', author: '李敏' },
        { id: 'W003', projectId: 'P003', date: '2026-12-15', title: '需求规格复核', content: '与业务确认寻源模块边界。', progress: 70, issue: '供应商字段口径不一致', nextPlan: '形成需求补充说明', author: '赵磊' }
      ],
      keyTasks: [
        { id: 'K001', title: '完成智能制造产线终验收', description: '组织设备、施工、控制系统联合验收。', owner: '王强', projectId: 'P001', priority: '高', status: '进行中', progress: 65, startDate: '2026-11-01', endDate: '2026-12-25', feedback: '等待控制系统联调完成。' },
        { id: 'K002', title: '数字孪生平台上线试运行', description: '完成平台部署、模型接入和看板试运行。', owner: '李敏', projectId: 'P002', priority: '中', status: '进行中', progress: 45, startDate: '2026-12-01', endDate: '2026-12-30', feedback: '模型数据接入中。' },
        { id: 'K003', title: '供应链系统需求规格定稿', description: '确认寻源、比价、合同履约协同流程。', owner: '赵磊', projectId: 'P003', priority: '高', status: '已完成', progress: 100, startDate: '2026-11-10', endDate: '2026-11-30', feedback: '需求规格已确认。' }
      ],
      personnel: [
        { id: 'PER001', employeeNo: 'XY001', name: '王强', birthMonth: '1985-03', age: 41, joinDate: '2010-07-01', education: '本科', major: '机械工程', school: '华中科技大学', position: '项目经理', experience: '负责智能制造产线升级。', achievements: '主导多条产线改造。', strengths: '项目统筹、现场协调。', intention: '向数字化项目管理发展。', resources: '设备供应商、工程分包资源。', emergencyContact: '王芳', note: '' },
        { id: 'PER002', employeeNo: 'XY002', name: '李敏', birthMonth: '1990-06', age: 36, joinDate: '2015-03-01', education: '硕士', major: '计算机科学', school: '浙江大学', position: '数字化负责人', experience: '负责数字孪生平台建设。', achievements: '建成园区数据看板。', strengths: '架构设计、数据分析。', intention: '深化平台产品化。', resources: '软件供应商、数据治理经验。', emergencyContact: '李强', note: '' },
        { id: 'PER003', employeeNo: 'XY003', name: '赵磊', birthMonth: '1988-09', age: 38, joinDate: '2013-08-01', education: '本科', major: '信息管理', school: '武汉大学', position: '供应链系统负责人', experience: '负责供应链协同系统。', achievements: '优化供应商协同流程。', strengths: '流程梳理、系统落地。', intention: '建设供应链数据闭环。', resources: '业务部门、供应商网络。', emergencyContact: '赵静', note: '' },
        { id: 'PER004', employeeNo: 'XY004', name: '刘洋', birthMonth: '1992-12', age: 34, joinDate: '2018-06-01', education: '本科', major: '采购管理', school: '中南大学', position: '采购经理', experience: '负责设备采购合同执行。', achievements: '完成多批次进口设备采购。', strengths: '合同谈判、供应商管理。', intention: '强化采购数字化。', resources: '装备供应商资源。', emergencyContact: '刘军', note: '' }
      ],
      trainings: [
        { id: 'T001', personnelId: 'PER001', direction: '数字化项目管理', targetLevel: '高级', measures: '参加项目管理进阶培训并主导产线改造。', expectedOutcome: '具备跨系统项目统筹能力。', cycle: '2026-2027', status: '进行中' },
        { id: 'T002', personnelId: 'PER002', direction: '数据平台架构', targetLevel: '专家', measures: '完成平台架构专题学习。', expectedOutcome: '输出平台技术路线。', cycle: '2026-2027', status: '进行中' },
        { id: 'T003', personnelId: 'PER003', direction: '供应链数字化', targetLevel: '高级', measures: '参与供应链系统建设。', expectedOutcome: '形成供应链协同方案。', cycle: '2026-2027', status: '已完成' }
      ],
      achievements: [
        { id: 'A001', name: '智能制造产线改造方案', year: 2026, category: '技术成果', level: '部门级', type: '方案', description: '形成产线自动化改造实施方案。', awardSummary: '', participants: '王强、刘洋', note: '' },
        { id: 'A002', name: '园区数字孪生平台', year: 2026, category: '平台成果', level: '中心级', type: '平台', description: '完成园区模型与数据看板。', awardSummary: '', participants: '李敏', note: '' },
        { id: 'A003', name: '供应商协同流程优化', year: 2026, category: '管理成果', level: '部门级', type: '流程', description: '优化寻源与合同履约协同。', awardSummary: '', participants: '赵磊', note: '' }
      ],
      awards: [
        { id: 'AW001', achievementId: 'A001', name: '年度优秀项目奖', year: 2026, type: '项目奖', level: '中心级', recipient: '王强', note: '' },
        { id: 'AW002', achievementId: 'A002', name: '数字化创新奖', year: 2026, type: '创新奖', level: '中心级', recipient: '李敏', note: '' }
      ],
      partyInfo: [
        { id: 'PI001', branchName: '信息技术应用研究中心党支部', foundedDate: '2018-05-12', secretary: '王强', disciplineCommittee: '刘洋', organizationCommittee: '李敏', publicityCommittee: '赵磊', summary: '围绕数字化转型开展学习和攻坚。' }
      ],
      partyStudies: [
        { id: 'PS001', title: '第一议题学习：数字中国建设', planDate: '2026-12-05', actualDate: '2026-12-05', leader: '王强', participants: 18, completionRate: 100, content: '学习数字中国建设整体布局。', type: '第一议题' },
        { id: 'PS002', title: '基础理论学习：新质生产力', planDate: '2026-12-12', actualDate: '2026-12-13', leader: '李敏', participants: 16, completionRate: 82, content: '学习新质生产力相关理论。', type: '基础理论' }
      ],
      partyMeetings: [
        { id: 'PM001', type: '党员大会', date: '2026-12-08', host: '王强', participants: 18, topic: '年度工作总结与计划', content: '总结年度工作，部署下阶段任务。', studyIds: ['PS001'] },
        { id: 'PM002', type: '主题党日', date: '2026-12-15', host: '李敏', participants: 16, topic: '数字化攻坚', content: '结合数字孪生平台开展攻坚讨论。', studyIds: ['PS002'] }
      ],
      partyMembers: [
        { id: 'PCM001', personnelId: 'PER001', category: '党员', group: '第一党小组', joinDate: '2012-06-30', activeDate: '2013-06-30', formalDate: '2013-06-30', pioneerPost: '产线攻坚先锋岗', responsibilityArea: '智能制造产线', note: '' },
        { id: 'PCM002', personnelId: 'PER002', category: '党员', group: '第二党小组', joinDate: '2016-09-30', activeDate: '2017-09-30', formalDate: '2017-09-30', pioneerPost: '', responsibilityArea: '数字平台建设', note: '' },
        { id: 'PCM003', personnelId: 'PER003', category: '入党积极分子', group: '第三党小组', joinDate: '', activeDate: '', formalDate: '', pioneerPost: '', responsibilityArea: '', note: '' }
      ],
      partyTalks: [
        { id: 'PT001', person: '刘洋', type: '日常提醒', date: '2026-12-10', talker: '王强', content: '提醒廉洁风险和合同纪律。', feedback: '已明确执行要求。', status: '已完成' }
      ],
      partyTeams: [
        { id: 'PTE001', team: '数字化攻坚突击队', activity: '平台上线保障', date: '2026-12-12', leader: '李敏', participants: '王强、李敏、赵磊', content: '集中保障平台上线。', effect: '完成核心功能联调。', status: '已完成' }
      ],
      partyPairs: [
        { id: 'PP001', partyMember: '王强', partner: '刘洋', date: '2026-11-20', goal: '提升采购合同管理能力。', measures: '结对复盘合同执行。', progress: '完成两轮复盘。', status: '进行中' }
      ],
      partyNews: [
        { id: 'PN001', title: '数字孪生平台上线纪实', type: '党建宣传', date: '2026-12-16', platform: '内部简报', author: '李敏', summary: '记录平台建设中的协同攻坚。', link: '', status: '已发布' }
      ],
      assets: [
        { id: 'AS001', code: 'AST-001', name: '高精度数控机床', type: '生产设备', model: 'VMC-850', location: '一号车间', owner: '刘洋', status: '正常', purchaseDate: '2026-06-15', value: 3200000 },
        { id: 'AS002', code: 'AST-002', name: '数据服务器', type: 'IT设备', model: 'R740', location: '机房A', owner: '李敏', status: '正常', purchaseDate: '2026-08-01', value: 450000 },
        { id: 'AS003', code: 'AST-003', name: '网络交换机', type: '网络设备', model: 'S5720', location: '机房A', owner: '赵磊', status: '维修中', purchaseDate: '2024-05-20', value: 80000 }
      ],
      securityRecords: [
        { id: 'SR001', systemName: '数字孪生平台', level: '二级', owner: '李敏', status: '运行中', lastCheckDate: '2026-11-20', nextCheckDate: '2026-12-20', riskCount: 0, note: '无待整改风险。' },
        { id: 'SR002', systemName: '供应链协同系统', level: '二级', owner: '赵磊', status: '试运行', lastCheckDate: '2026-11-25', nextCheckDate: '2026-12-18', riskCount: 2, note: '权限复核与日志留存待整改。' }
      ],
      contractPlans: [
        { id: 'CP001', contractId: 'C001', mode: '阶段验收', stages: [
          { id: 'S1', name: '设备到货验收', ratio: 40, planAmount: 2720000, dueDate: '2026-07-20', acceptanceDate: '2026-07-20', acceptanceStatus: '已验收', invoiceStatus: '已开票', paymentStatus: '已入账', paidAmount: 2720000, note: '第一批设备验收。' },
          { id: 'S2', name: '安装调试验收', ratio: 40, planAmount: 2720000, dueDate: '2026-11-30', acceptanceDate: null, acceptanceStatus: '验收中', invoiceStatus: '部分开票', paymentStatus: '部分入账', paidAmount: 1130000, note: '主体安装完成，联调中。' },
          { id: 'S3', name: '终验收', ratio: 20, planAmount: 1360000, dueDate: '2026-12-25', acceptanceDate: null, acceptanceStatus: '未验收', invoiceStatus: '未开票', paymentStatus: '未入账', paidAmount: 0, note: '等待终验收。' }
        ], note: '按阶段验收与付款。', updatedAt: '2026-12-10' },
        { id: 'CP002', contractId: 'C004', mode: '一次性验收', stages: [
          { id: 'S1', name: '平台交付验收', ratio: 100, planAmount: 3180000, dueDate: '2026-12-31', acceptanceDate: null, acceptanceStatus: '验收中', invoiceStatus: '部分开票', paymentStatus: '部分入账', paidAmount: 1600000, note: '平台环境已交付。' }
        ], note: '一次性验收。', updatedAt: '2026-12-12' }
      ],
      imports: [],
      notifications: []
    };
  }

  WB.COLLECTIONS = COLLECTIONS;
  WB.emptyCollections = emptyCollections;
  WB.normalize = normalize;
  WB.metrics = metrics;
  WB.alerts = alerts;
  WB.keyTaskStatus = keyTaskStatus;
  WB.contractPlanMetrics = contractPlanMetrics;
  WB.sample = sample;

  if (typeof module !== 'undefined' && module.exports) module.exports = WB;
  else global.PCM_WORKBENCH = WB;
})(typeof window !== 'undefined' ? window : globalThis);
