(function () {
  'use strict';
  const PCM = window.PCM;
  const WB = window.PCM_WORKBENCH;
  const KEY = 'pcm_data_v1';
  const state = { view: 'dashboard', editing: null, filters: {}, asOfDate: null, dashboardProject: '' };

  const entityConfig = {
    projects: {
      title: '项目',
      fields: [
        { key: 'code', label: '项目编号', required: true },
        { key: 'name', label: '项目名称', required: true },
        { key: 'manager', label: '项目经理' },
        { key: 'owner', label: '项目负责人' },
        { key: 'department', label: '责任部门' },
        { key: 'startDate', label: '计划开始日期', type: 'date' },
        { key: 'endDate', label: '计划结束日期', type: 'date' },
        { key: 'totalBudget', label: '项目总预算（元）', type: 'number', step: '0.01' },
        { key: 'status', label: '项目状态', type: 'select', options: ['立项', '在建', '执行中', '已完工', '暂停'] },
        { key: 'description', label: '项目说明', type: 'textarea', full: true }
      ],
      defaults: { status: '立项' }
    },
    budgetItems: {
      title: '预算计划',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'code', label: '预算编号', required: true },
        { key: 'name', label: '预算科目 / 工作包', required: true },
        { key: 'category', label: '预算类别', type: 'select', options: ['资本性支出', '工程支出', '服务支出', '无形资产', '运营支出', '其他支出'] },
        { key: 'plannedAmount', label: '计划金额（元）', type: 'number', step: '0.01', required: true },
        { key: 'plannedDate', label: '计划支出日期', type: 'date' },
        { key: 'owner', label: '责任岗位' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: { category: '工程支出' }
    },
    contracts: {
      title: '合同',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'contractNo', label: '合同编号', required: true },
        { key: 'name', label: '合同名称', required: true },
        { key: 'counterparty', label: '合同相对方' },
        { key: 'owner', label: '合同负责人' },
        { key: 'contractType', label: '合同类型', type: 'select', options: ['采购合同', '施工合同', '服务合同', '开发合同', '销售合同', '其他合同'] },
        { key: 'signDate', label: '签订日期', type: 'date' },
        { key: 'startDate', label: '执行开始日期', type: 'date' },
        { key: 'endDate', label: '执行结束日期', type: 'date' },
        { key: 'amount', label: '合同金额（元）', type: 'number', step: '0.01', required: true },
        { key: 'progressPercent', label: '完成进度（%）', type: 'number', min: 0, max: 100, step: '0.1' },
        { key: 'status', label: '合同状态', type: 'select', options: ['待签订', '执行中', '已完结', '已中止'] },
        { key: 'note', label: '合同条款 / 付款条件备注', type: 'textarea', full: true }
      ],
      defaults: { contractType: '采购合同', status: '执行中', progressPercent: 0 }
    },
    milestones: {
      title: '里程碑',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'contractId', label: '关联合同', type: 'contract' },
        { key: 'name', label: '里程碑名称', required: true },
        { key: 'baselineDate', label: '基准日期', type: 'date', required: true },
        { key: 'forecastDate', label: '预测完成日期', type: 'date' },
        { key: 'actualDate', label: '实际完成日期', type: 'date' },
        { key: 'owner', label: '责任人' },
        { key: 'deliverable', label: '交付物 / 验收标准' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: {}
    },
    fundRecords: {
      title: '资金记录',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'contractId', label: '关联合同', type: 'contract' },
        { key: 'direction', label: '资金方向', type: 'select', options: [{ value: 'in', label: '流入（回款/拨款）' }, { value: 'out', label: '流出（付款/支出）' }] },
        { key: 'recordType', label: '记录类型', type: 'select', options: [{ value: 'plan', label: '计划' }, { value: 'actual', label: '实际' }] },
        { key: 'date', label: '发生日期', type: 'date', required: true },
        { key: 'amount', label: '金额（元）', type: 'number', step: '0.01', required: true },
        { key: 'note', label: '备注 / 款项说明', type: 'textarea', full: true }
      ],
      defaults: { direction: 'out', recordType: 'plan' }
    },
    worklogs: {
      title: '工作日志',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'title', label: '标题', required: true },
        { key: 'content', label: '工作内容', type: 'textarea', full: true },
        { key: 'progress', label: '进度（%）', type: 'number', min: 0, max: 100, step: '1' },
        { key: 'issue', label: '存在问题', type: 'textarea', full: true },
        { key: 'nextPlan', label: '下一步计划', type: 'textarea', full: true },
        { key: 'author', label: '记录人' }
      ],
      defaults: { progress: 0 }
    },
    keyTasks: {
      title: '重点任务',
      fields: [
        { key: 'projectId', label: '所属项目', type: 'project', required: true },
        { key: 'title', label: '任务标题', required: true },
        { key: 'description', label: '任务说明', type: 'textarea', full: true },
        { key: 'owner', label: '负责人' },
        { key: 'priority', label: '优先级', type: 'select', options: ['高', '中', '低'] },
        { key: 'status', label: '状态', type: 'select', options: ['未开始', '进行中', '待验收', '已完成', '已取消'] },
        { key: 'progress', label: '进度（%）', type: 'number', min: 0, max: 100, step: '1' },
        { key: 'startDate', label: '开始日期', type: 'date' },
        { key: 'endDate', label: '完成日期', type: 'date' },
        { key: 'feedback', label: '执行反馈', type: 'textarea', full: true }
      ],
      defaults: { priority: '中', status: '进行中', progress: 0 }
    },
    personnel: {
      title: '人员',
      fields: [
        { key: 'employeeNo', label: '员工编号', required: true },
        { key: 'name', label: '姓名', required: true },
        { key: 'birthMonth', label: '出生月份' },
        { key: 'age', label: '年龄', type: 'number', min: 0, max: 120, step: '1' },
        { key: 'joinDate', label: '参加工作时间', type: 'date' },
        { key: 'education', label: '学历', type: 'select', options: ['博士', '硕士', '本科', '专科', '其他'] },
        { key: 'major', label: '专业' },
        { key: 'school', label: '学校' },
        { key: 'position', label: '岗位' },
        { key: 'experience', label: '主要经历', type: 'textarea', full: true },
        { key: 'achievements', label: '成果简述', type: 'textarea', full: true },
        { key: 'strengths', label: '优势', type: 'textarea', full: true },
        { key: 'intention', label: '发展意向', type: 'textarea', full: true },
        { key: 'resources', label: '资源', type: 'textarea', full: true },
        { key: 'emergencyContact', label: '紧急联系人' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: {}
    },
    trainings: {
      title: '培养计划',
      fields: [
        { key: 'personnelId', label: '关联人员', type: 'personnel', required: true },
        { key: 'direction', label: '培养方向', required: true },
        { key: 'targetLevel', label: '等级目标' },
        { key: 'measures', label: '培养措施', type: 'textarea', full: true },
        { key: 'expectedOutcome', label: '预期成果', type: 'textarea', full: true },
        { key: 'cycle', label: '培养周期' },
        { key: 'status', label: '状态', type: 'select', options: ['未开始', '进行中', '已完成', '已暂停'] }
      ],
      defaults: { status: '进行中' }
    },
    achievements: {
      title: '成果',
      fields: [
        { key: 'name', label: '成果名称', required: true },
        { key: 'year', label: '年度', type: 'number', step: '1' },
        { key: 'category', label: '类别', type: 'select', options: ['技术成果', '管理成果', '平台成果', '其他成果'] },
        { key: 'level', label: '级别', type: 'select', options: ['中心级', '部门级', '公司级', '行业级', '其他'] },
        { key: 'type', label: '类型' },
        { key: 'description', label: '说明', type: 'textarea', full: true },
        { key: 'awardSummary', label: '获奖简述', type: 'textarea', full: true },
        { key: 'participants', label: '参与人' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: { year: 2026, category: '技术成果', level: '部门级' }
    },
    awards: {
      title: '奖励/认证',
      fields: [
        { key: 'achievementId', label: '关联成果', type: 'achievement' },
        { key: 'name', label: '名称', required: true },
        { key: 'year', label: '年度', type: 'number', step: '1' },
        { key: 'type', label: '类型' },
        { key: 'level', label: '级别' },
        { key: 'recipient', label: '获得者' },
        { key: 'note', label: '说明', type: 'textarea', full: true }
      ],
      defaults: { year: 2026 }
    },
    partyInfo: {
      title: '支部信息',
      fields: [
        { key: 'branchName', label: '支部名称', required: true },
        { key: 'foundedDate', label: '成立日期', type: 'date' },
        { key: 'secretary', label: '书记' },
        { key: 'disciplineCommittee', label: '纪律委员' },
        { key: 'organizationCommittee', label: '组织委员' },
        { key: 'publicityCommittee', label: '宣传委员' },
        { key: 'summary', label: '简介', type: 'textarea', full: true }
      ],
      defaults: {}
    },
    partyStudies: {
      title: '学习计划',
      fields: [
        { key: 'title', label: '学习主题', required: true },
        { key: 'type', label: '学习类型', type: 'select', options: ['第一议题', '基础理论', '专题学习', '其他'] },
        { key: 'planDate', label: '计划日期', type: 'date' },
        { key: 'actualDate', label: '实际日期', type: 'date' },
        { key: 'leader', label: '领学人' },
        { key: 'participants', label: '参学人数', type: 'number', step: '1' },
        { key: 'completionRate', label: '完成率（%）', type: 'number', min: 0, max: 100, step: '1' },
        { key: 'content', label: '学习内容', type: 'textarea', full: true }
      ],
      defaults: { type: '第一议题', completionRate: 0 }
    },
    partyMeetings: {
      title: '支部大会',
      fields: [
        { key: 'type', label: '会议类型', type: 'select', options: ['党员大会', '支委会', '民主评议', '集中学习', '主题党日'] },
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'host', label: '主持人' },
        { key: 'participants', label: '参会人数', type: 'number', step: '1' },
        { key: 'topic', label: '主题' },
        { key: 'content', label: '内容', type: 'textarea', full: true },
        { key: 'studyIds', label: '关联学习计划 ID（逗号分隔）' }
      ],
      defaults: { type: '党员大会' }
    },
    partyMembers: {
      title: '党员属性',
      fields: [
        { key: 'personnelId', label: '关联人员', type: 'personnel', required: true },
        { key: 'category', label: '党内类别', type: 'select', options: ['党员', '正式党员', '预备党员', '入党积极分子', '发展对象', '提交入党申请', '支部书记', '纪律委员', '组织委员', '宣传委员', '群众'] },
        { key: 'group', label: '党小组' },
        { key: 'joinDate', label: '申请入党日期', type: 'date' },
        { key: 'activeDate', label: '确定为积极分子日期', type: 'date' },
        { key: 'formalDate', label: '转为正式党员日期', type: 'date' },
        { key: 'pioneerPost', label: '先锋岗' },
        { key: 'responsibilityArea', label: '责任区' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: { category: '党员' }
    },
    partyTalks: {
      title: '廉政谈话',
      fields: [
        { key: 'person', label: '谈话对象', required: true },
        { key: 'type', label: '谈话类型' },
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'talker', label: '谈话人' },
        { key: 'content', label: '内容', type: 'textarea', full: true },
        { key: 'feedback', label: '反馈', type: 'textarea', full: true },
        { key: 'status', label: '状态', type: 'select', options: ['进行中', '已完成', '需跟进'] }
      ],
      defaults: { status: '进行中' }
    },
    partyTeams: {
      title: '突击队活动',
      fields: [
        { key: 'team', label: '队伍', required: true },
        { key: 'activity', label: '活动', required: true },
        { key: 'date', label: '日期', type: 'date', required: true },
        { key: 'leader', label: '队长' },
        { key: 'participants', label: '参与人员' },
        { key: 'content', label: '内容', type: 'textarea', full: true },
        { key: 'effect', label: '成效', type: 'textarea', full: true },
        { key: 'status', label: '状态', type: 'select', options: ['进行中', '已完成', '已暂停'] }
      ],
      defaults: { status: '进行中' }
    },
    partyPairs: {
      title: '结对帮扶',
      fields: [
        { key: 'partyMember', label: '党员', required: true },
        { key: 'partner', label: '结对对象', required: true },
        { key: 'date', label: '结对日期', type: 'date', required: true },
        { key: 'goal', label: '目标', type: 'textarea', full: true },
        { key: 'measures', label: '措施', type: 'textarea', full: true },
        { key: 'progress', label: '进展', type: 'textarea', full: true },
        { key: 'status', label: '状态', type: 'select', options: ['进行中', '已完成', '已暂停'] }
      ],
      defaults: { status: '进行中' }
    },
    partyNews: {
      title: '新闻宣传',
      fields: [
        { key: 'title', label: '标题', required: true },
        { key: 'type', label: '类型' },
        { key: 'date', label: '发布日期', type: 'date', required: true },
        { key: 'platform', label: '平台' },
        { key: 'author', label: '作者' },
        { key: 'summary', label: '摘要', type: 'textarea', full: true },
        { key: 'link', label: '链接' },
        { key: 'status', label: '状态', type: 'select', options: ['草稿', '已发布', '已归档'] }
      ],
      defaults: { status: '草稿' }
    },
    assets: {
      title: '资产',
      fields: [
        { key: 'code', label: '资产编号', required: true },
        { key: 'name', label: '资产名称', required: true },
        { key: 'type', label: '类型' },
        { key: 'model', label: '型号' },
        { key: 'location', label: '位置' },
        { key: 'owner', label: '保管人' },
        { key: 'status', label: '状态', type: 'select', options: ['正常', '维修中', '停用', '报废'] },
        { key: 'purchaseDate', label: '购置日期', type: 'date' },
        { key: 'value', label: '价值（元）', type: 'number', step: '0.01' }
      ],
      defaults: { status: '正常' }
    },
    securityRecords: {
      title: '安全记录',
      fields: [
        { key: 'systemName', label: '系统名称', required: true },
        { key: 'level', label: '等保/安全级别' },
        { key: 'owner', label: '负责人' },
        { key: 'status', label: '状态' },
        { key: 'lastCheckDate', label: '最近检查日期', type: 'date' },
        { key: 'nextCheckDate', label: '下次检查日期', type: 'date' },
        { key: 'riskCount', label: '风险数', type: 'number', step: '1' },
        { key: 'note', label: '说明', type: 'textarea', full: true }
      ],
      defaults: { riskCount: 0 }
    },
    contractPlans: {
      title: '验收计划',
      fields: [
        { key: 'contractId', label: '关联合同', type: 'contract', required: true },
        { key: 'mode', label: '验收模式', type: 'select', options: ['一次性验收', '阶段验收'] },
        { key: 'stages', label: '阶段 JSON', type: 'stages' },
        { key: 'note', label: '备注', type: 'textarea', full: true }
      ],
      defaults: { mode: '阶段验收' }
    }
  };

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function el(id) { return document.getElementById(id); }
  function money(v) { return PCM.fmtMoney(v, state.data.settings.displayUnit === 'wan' ? 'wan' : 'yuan'); }
  function pct(v) { return PCM.fmtPercent(v); }
  function toast(msg) { const t = el('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function uid() { return 'X' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function projectName(id) { const p = state.data.projects.find(x => x.id === id); return p ? p.name : '未关联'; }
  function contractLabel(id) { const c = state.data.contracts.find(x => x.id === id); return c ? `${c.contractNo} ${c.name}` : '未关联'; }

  function normalize(data) {
    const base = PCM.emptyData();
    data = data || {};
    data.settings = Object.assign(base.settings, data.settings || {});
    data.rules = Array.isArray(data.rules) && data.rules.length ? data.rules : PCM.defaultRules();
    ['projects', 'budgetItems', 'contracts', 'milestones', 'fundRecords'].forEach(k => { data[k] = Array.isArray(data[k]) ? data[k] : []; });
    WB.normalize(data);
    if (window.PCM_PROCESS) PCM_PROCESS.normalize(data);
    return data;
  }
  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
    if (!data || !data.projects) { data = clone(window.PCM_SAMPLE_DATA); data.rules = PCM.defaultRules(); }
    return normalize(data);
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state.data)); }

  function projectOptions(selected) {
    return state.data.projects.map(p => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.code)} ${esc(p.name)}</option>`).join('');
  }
  function personnelOptions(selected) {
    return `<option value="">请选择人员</option>` + state.data.personnel.map(p => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.employeeNo)} ${esc(p.name)}</option>`).join('');
  }
  function achievementOptions(selected) {
    return `<option value="">未关联</option>` + state.data.achievements.map(a => `<option value="${esc(a.id)}" ${a.id === selected ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  }

  function stageOptions(selected) {
    return PCM_PROCESS.PROCESS_STAGES.map(stage => `<option value="${esc(stage.code)}" ${stage.code === selected ? 'selected' : ''}>${esc(stage.order)} ${esc(stage.name)}（${esc(stage.phase)}）</option>`).join('');
  }
  function contractOptions(selected) {
    return `<option value="">未关联</option>` + state.data.contracts.map(c => `<option value="${esc(c.id)}" ${c.id === selected ? 'selected' : ''}>${esc(c.contractNo)} ${esc(c.name)}（${esc(projectName(c.projectId))}）</option>`).join('');
  }
  function renderProjectFilters() {
    document.querySelectorAll('.project-filter').forEach(select => {
      const value = select.value;
      select.innerHTML = `<option value="">全部项目</option>` + state.data.projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
      select.value = value;
    });
  }

  function effectiveToday() { return state.asOfDate || PCM.todayStr(); }

  function scopedData() {
    if (!state.dashboardProject) return state.data;
    const pid = state.dashboardProject;
    return Object.assign({}, state.data, {
      projects: state.data.projects.filter(p => p.id === pid),
      budgetItems: state.data.budgetItems.filter(x => x.projectId === pid),
      contracts: state.data.contracts.filter(x => x.projectId === pid),
      milestones: state.data.milestones.filter(x => x.projectId === pid),
      fundRecords: state.data.fundRecords.filter(x => x.projectId === pid)
    });
  }

  function getSummary(dataArg) {
    const data = dataArg || scopedData();
    const today = effectiveToday();
    const base = PCM.summary(data, today);
    const wbMetrics = WB.metrics(data, today);
    const wbAlerts = WB.alerts(data, today).concat(window.PCM_PROCESS ? PCM_PROCESS.alerts(data, today) : []);
    const order = { high: 0, medium: 1, low: 2 };
    const alerts = base.alerts.concat(wbAlerts).sort((a,b)=>order[a.level]-order[b.level]);
    return Object.assign({}, base, wbMetrics, { alerts });
  }

  function sparkline(values, color) {
    const nums = values.map(PCM.num);
    if (nums.length < 2) return '';
    const max = Math.max(...nums), min = Math.min(...nums);
    const span = max - min || 1;
    const pts = nums.map((v, i) => `${(i / (nums.length - 1) * 100).toFixed(1)},${(25 - (v - min) / span * 20).toFixed(1)}`).join(' ');
    const area = `0,28 ${pts} 100,28`;
    return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none"><defs><linearGradient id="spark${color.replace('#','')}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".28"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="${area}" fill="url(#spark${color.replace('#','')})" /><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" /></svg>`;
  }

  function renderKpis() {
    const data = scopedData();
    const s = getSummary(data);
    const flow = PCM.monthlyCashflow(data.fundRecords).filter(f => f.month <= effectiveToday().slice(0, 7));
    const actualOutTrend = flow.map(f => f.actualOut);
    const actualInTrend = flow.map(f => f.actualIn);
    const executionRate = s.totalBudget ? s.actualSpend / s.totalBudget : 0;
    const spendRate = s.plannedSpend ? (s.actualSpend - s.plannedSpend) / s.plannedSpend : 0;
    const cards = [
      { label: '项目组合', value: `${s.projectTotal}`, foot: `在建 / 执行中 ${s.activeProjects} 个`, cls: '', icon: '📁', spark: null },
      { label: '总预算', value: money(s.totalBudget), foot: `到期计划支出 ${money(s.plannedSpend)}`, cls: '', icon: '🧮', spark: null },
      { label: '实际支出', value: money(s.actualSpend), foot: `预算执行率 ${pct(executionRate)}`, cls: executionRate > 1 ? 'bad' : executionRate > .85 ? 'warn' : 'good', icon: '💸', spark: actualOutTrend, color: '#ef4444' },
      { label: '支出偏差', value: money(s.actualSpend - s.plannedSpend), foot: `偏差率 ${pct(spendRate)}`, cls: spendRate > .15 ? 'bad' : spendRate > .05 ? 'warn' : 'good', icon: '⚠️' },
      { label: '合同承诺', value: money(s.contractTotal), foot: `已付 ${money(s.paid)} · 付款率 ${pct(s.contractTotal ? s.paid / s.contractTotal : 0)}`, cls: '', icon: '📄' },
      { label: '里程碑风险', value: `${s.milestoneDelayed}`, foot: `总数 ${s.milestoneTotal} · 有风险 ${s.milestoneRisk}`, cls: s.milestoneDelayed ? 'bad' : s.milestoneRisk ? 'warn' : 'good', icon: '🚩' },
      { label: '资金结余', value: money(s.cashBalance), foot: `实际流入 ${money(s.actualIn)}`, cls: s.cashBalance < 0 ? 'bad' : 'good', icon: '💰', spark: actualInTrend, color: '#10b981' },
      { label: '预警等级', value: `${s.highAlerts}/${s.mediumAlerts}/${s.lowAlerts}`, foot: '高风险 / 中风险 / 提示', cls: s.highAlerts ? 'bad' : s.mediumAlerts ? 'warn' : 'good', icon: '🔔' }
    ];
    el('kpiGrid').innerHTML = cards.map(c => `<div class="kpi ${c.cls}">
      <div class="icon">${c.icon}</div>
      <div class="label">${esc(c.label)}</div>
      <div class="value">${esc(c.value)}</div>
      <div class="foot">${esc(c.foot)}</div>
      ${c.spark && c.spark.length > 1 ? sparkline(c.spark, c.color || '#1668ff') : ''}
    </div>`).join('');
  }

  function renderInsights() {
    const data = scopedData();
    const s = PCM.summary(data, effectiveToday());
    const avgHealth = s.metrics.length ? Math.round(PCM.sum(s.metrics, m => m.healthScore) / s.metrics.length) : 0;
    const spendRate = s.plannedSpend ? (s.actualSpend - s.plannedSpend) / s.plannedSpend : 0;
    const items = [
      { title: `组合健康度 ${avgHealth}`, text: avgHealth >= 80 ? '整体受控，可关注低分项目的过程改进。' : '整体风险偏高，建议优先处置高风险预警。', cls: avgHealth >= 80 ? 'green' : avgHealth >= 60 ? 'amber' : 'red' },
      { title: `支出偏差 ${pct(spendRate)}`, text: spendRate > 0 ? '实际支出快于计划，需核查变更与超支责任。' : '实际支出慢于计划，需评估里程碑与履约影响。', cls: Math.abs(spendRate) > .15 ? 'red' : 'green' },
      { title: `逾期节点 ${s.milestoneDelayed}`, text: s.milestoneDelayed ? '已有节点逾期，建议锁定阻塞原因和责任方。' : '当前无逾期节点，继续保持交付节奏。', cls: s.milestoneDelayed ? 'red' : 'green' },
      { title: `资金结余 ${money(s.cashBalance)}`, text: s.cashBalance < 0 ? '存在资金缺口，需调整回款或付款节奏。' : '现金流为正，可支撑当前执行计划。', cls: s.cashBalance < 0 ? 'red' : 'green' }
    ];
    el('insightStrip').innerHTML = items.map(x => `<div class="insight ${x.cls}"><strong>${esc(x.title)}</strong>${esc(x.text)}</div>`).join('');
  }

  function barChart(container, categories, series) {
    const width = 860, height = 320, left = 82, bottom = 52, top = 22;
    const values = series.flatMap(s => s.data.map(PCM.num));
    const max = Math.max(1, ...values.map(Math.abs));
    const plotW = width - left - 20, plotH = height - top - bottom;
    const groupW = plotW / Math.max(1, categories.length);
    const barW = Math.max(5, groupW / (series.length + 1));
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    svg += `<defs><linearGradient id="barG${Date.now() % 1000}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#1668ff" stop-opacity=".9"/><stop offset="100%" stop-color="#22c3f2" stop-opacity=".55"/></linearGradient></defs>`;
    for (let i = 0; i <= 4; i++) {
      const y = top + plotH - plotH * i / 4;
      svg += `<line x1="${left}" y1="${y}" x2="${width - 20}" y2="${y}" stroke="#edf1f7" /><text x="${left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#667085">${money(max * i / 4)}</text>`;
    }
    categories.forEach((cat, ci) => {
      const cx = left + groupW * ci + groupW / 2;
      series.forEach((s, si) => {
        const h = Math.max(0, plotH * PCM.num(s.data[ci]) / max);
        const x = cx - (series.length * barW) / 2 + barW * si;
        svg += `<rect x="${x.toFixed(1)}" y="${(top + plotH - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${s.color}" opacity=".92"><title>${esc(cat)} ${esc(s.name)}：${money(s.data[ci])}</title></rect>`;
      });
      svg += `<text x="${cx}" y="${height - 26}" text-anchor="middle" font-size="10" fill="#475467">${esc(cat.length > 9 ? cat.slice(0, 9) + '…' : cat)}</text>`;
    });
    svg += '</svg>';
    container.innerHTML = svg + `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  }

  function lineChart(container, categories, series) {
    const width = 860, height = 320, left = 82, bottom = 52, top = 22;
    const values = series.flatMap(s => s.data.map(PCM.num));
    const max = Math.max(1, ...values.map(Math.abs));
    const plotW = width - left - 34, plotH = height - top - bottom;
    const x = i => left + (categories.length <= 1 ? plotW / 2 : plotW * i / (categories.length - 1));
    const y = v => top + plotH - plotH * PCM.num(v) / max;
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    for (let i = 0; i <= 4; i++) {
      const yy = top + plotH - plotH * i / 4;
      svg += `<line x1="${left}" y1="${yy}" x2="${width - 34}" y2="${yy}" stroke="#edf1f7" /><text x="${left - 8}" y="${yy + 4}" text-anchor="end" font-size="10" fill="#667085">${money(max * i / 4)}</text>`;
    }
    series.forEach((s, si) => {
      const pts = s.data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
      if (s.area) svg += `<polygon points="${left},${top + plotH} ${pts} ${x(s.data.length - 1).toFixed(1)},${top + plotH}" fill="${s.color}" opacity=".08" />`;
      svg += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".92" />`;
      s.data.forEach((v, i) => {
        svg += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="white" stroke="${s.color}" stroke-width="2.5"><title>${esc(categories[i])} ${esc(s.name)}：${money(v)}</title></circle>`;
      });
    });
    categories.forEach((cat, i) => {
      if (categories.length <= 14 || i % Math.ceil(categories.length / 12) === 0) {
        svg += `<text x="${x(i).toFixed(1)}" y="${height - 26}" text-anchor="middle" font-size="10" fill="#475467">${esc(cat)}</text>`;
      }
    });
    svg += '</svg>';
    container.innerHTML = svg + `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  }

  function donutChart(container, data) {
    const total = PCM.sum(data, d => d.value);
    let angle = -Math.PI / 2;
    const cx = 135, cy = 135, r = 94, inner = 58;
    let svg = `<svg class="chart" viewBox="0 0 310 270" role="img">`;
    if (!total) svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f2f5f9" /><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" fill="#667085">暂无数据</text>`;
    else {
      data.forEach(d => {
        const a = total ? d.value / total * Math.PI * 2 : 0;
        const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
        const x2 = cx + r * Math.cos(angle + a), y2 = cy + r * Math.sin(angle + a);
        const xi2 = cx + inner * Math.cos(angle + a), yi2 = cy + inner * Math.sin(angle + a);
        const xi1 = cx + inner * Math.cos(angle), yi1 = cy + inner * Math.sin(angle);
        const large = a > Math.PI ? 1 : 0;
        svg += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large} 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${xi2.toFixed(1)},${yi2.toFixed(1)} A${inner},${inner} 0 ${large} 0 ${xi1.toFixed(1)},${yi1.toFixed(1)} Z" fill="${d.color}" stroke="white" stroke-width="2"><title>${esc(d.label)}：${money(d.value)}</title></path>`;
        angle += a;
      });
      svg += `<text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="19" font-weight="800" fill="#101828">${money(total)}</text><text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11" fill="#667085">合同总额</text>`;
    }
    svg += '</svg>';
    container.innerHTML = svg + `<div class="legend">${data.map(d => `<span><i style="background:${d.color}"></i>${esc(d.label)} ${money(d.value)}</span>`).join('')}</div>`;
  }

  function healthChart(container, rows) {
    const width = 420, rowH = 38, height = Math.max(150, rows.length * rowH + 18);
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    rows.forEach((r, i) => {
      const y = 10 + i * rowH;
      const w = Math.max(3, 205 * r.score / 100);
      const color = r.score >= 80 ? '#10b981' : r.score >= 60 ? '#f59f0b' : '#ef4444';
      svg += `<text x="0" y="${y + 13}" font-size="11" fill="#475467">${esc(r.name.length > 10 ? r.name.slice(0, 10) + '…' : r.name)}</text>`;
      svg += `<rect x="118" y="${y}" width="205" height="15" rx="8" fill="#eef2f6" />`;
      svg += `<rect x="118" y="${y}" width="${w.toFixed(1)}" height="15" rx="8" fill="${color}"><title>${esc(r.name)} 健康度 ${r.score}</title></rect>`;
      svg += `<text x="360" y="${y + 13}" font-size="11" text-anchor="end" fill="#101828" font-weight="800">${r.score}</text>`;
    });
    svg += '</svg>';
    container.innerHTML = svg;
  }

  function gaugeChart(container, score) {
    const scoreNum = PCM.num(score);
    const pctValue = Math.max(0, Math.min(100, scoreNum)) / 100;
    const cx = 150, cy = 136, r = 98;
    const start = Math.PI * .75, end = Math.PI * 2.25;
    const current = start + (end - start) * pctValue;
    const polar = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x1, y1] = polar(start), [x2, y2] = polar(end), [cx2, cy2] = polar(current);
    const color = scoreNum >= 80 ? '#10b981' : scoreNum >= 60 ? '#f59f0b' : '#ef4444';
    let svg = `<svg class="chart" viewBox="0 0 300 210" role="img"><defs><linearGradient id="gaugeG" x1="0" x2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="50%" stop-color="#f59f0b"/><stop offset="100%" stop-color="#10b981"/></linearGradient></defs>`;
    svg += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 1 1 ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="#e8edf4" stroke-width="18" stroke-linecap="round" />`;
    svg += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 1 1 ${cx2.toFixed(1)},${cy2.toFixed(1)}" fill="none" stroke="url(#gaugeG)" stroke-width="18" stroke-linecap="round" />`;
    svg += `<circle cx="${cx}" cy="${cy}" r="58" fill="white" filter="drop-shadow(0 6px 18px rgba(16,24,40,.12))" />`;
    svg += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="31" font-weight="900" fill="${color}">${Math.round(scoreNum)}</text>`;
    svg += `<text x="${cx}" y="${cy + 21}" text-anchor="middle" font-size="11" fill="#667085">综合健康度</text></svg>`;
    container.innerHTML = svg;
  }

  function radarChart(container, values) {
    const cx = 165, cy = 148, r = 96;
    const labels = values.map(v => v.label);
    let svg = `<svg class="chart" viewBox="0 0 330 300" role="img">`;
    [0.25, .5, .75, 1].forEach(level => {
      const points = values.map((v, i) => {
        const a = -Math.PI / 2 + i / values.length * Math.PI * 2;
        return `${(cx + r * level * Math.cos(a)).toFixed(1)},${(cy + r * level * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      svg += `<polygon points="${points}" fill="#f7f9fc" stroke="#e4e9f2" />`;
    });
    const dataPoints = values.map((v, i) => {
      const a = -Math.PI / 2 + i / values.length * Math.PI * 2;
      const radius = r * Math.max(0, Math.min(100, v.value)) / 100;
      return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
    });
    svg += `<polygon points="${dataPoints.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="rgba(22,104,255,.18)" stroke="#1668ff" stroke-width="3" />`;
    dataPoints.forEach(p => svg += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="white" stroke="#1668ff" stroke-width="2.5" />`);
    values.forEach((v, i) => {
      const a = -Math.PI / 2 + i / values.length * Math.PI * 2;
      const lx = cx + (r + 24) * Math.cos(a), ly = cy + (r + 24) * Math.sin(a);
      svg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" fill="#475467">${esc(v.label)}</text>`;
      svg += `<text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#101828">${Math.round(v.value)}</text>`;
    });
    svg += '</svg>';
    container.innerHTML = svg;
  }

  function heatmapChart(container, rowNames, columns, cells) {
    const cellW = 35, cellH = 36, left = 118, top = 20;
    const width = left + Math.max(1, columns.length) * cellW + 10;
    const height = top + Math.max(1, rowNames.length) * cellH + 16;
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    columns.forEach((c, i) => {
      svg += `<text x="${left + i * cellW + cellW / 2}" y="${top - 6}" text-anchor="middle" font-size="9" fill="#667085">${esc(c.slice(2))}</text>`;
    });
    rowNames.forEach((name, ri) => {
      svg += `<text x="0" y="${top + ri * cellH + 23}" font-size="10" fill="#475467">${esc(name.length > 9 ? name.slice(0, 9) + '…' : name)}</text>`;
      columns.forEach((col, ci) => {
        const key = `${ri}:${ci}`;
        const v = cells[key] || 0;
        const color = v >= 3 ? '#ef4444' : v === 2 ? '#f59f0b' : v === 1 ? '#22c3f2' : '#f1f5f9';
        svg += `<rect x="${left + ci * cellW + 2}" y="${top + ri * cellH + 3}" width="${cellW - 4}" height="${cellH - 6}" rx="5" fill="${color}" opacity="${v ? .9 : .55}"><title>${esc(name)} ${esc(col)}：${v ? v + ' 个风险节点' : '无风险'}</title></rect>`;
        if (v) svg += `<text x="${left + ci * cellW + cellW / 2}" y="${top + ri * cellH + 23}" text-anchor="middle" font-size="11" font-weight="800" fill="white">${v}</text>`;
      });
    });
    svg += '</svg>';
    container.innerHTML = svg + '<div class="legend"><span><i style="background:#22c3f2"></i>临期/1项</span><span><i style="background:#f59f0b"></i>风险/2项</span><span><i style="background:#ef4444"></i>高风险≥3项</span></div>';
  }

  function waterfallChart(container, rows) {
    const width = 620, height = 300, left = 84, bottom = 62, top = 22;
    const max = Math.max(1, ...rows.map(r => Math.max(PCM.num(r.start), PCM.num(r.end), PCM.num(r.start) + PCM.num(r.delta))));
    const plotH = height - top - bottom, plotW = width - left - 20;
    const step = plotW / Math.max(1, rows.length);
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    for (let i = 0; i <= 4; i++) {
      const y = top + plotH - plotH * i / 4;
      svg += `<line x1="${left}" y1="${y}" x2="${width - 20}" y2="${y}" stroke="#edf1f7" /><text x="${left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#667085">${money(max * i / 4)}</text>`;
    }
    rows.forEach((r, i) => {
      const x = left + step * i + step / 2;
      if (i === 0 || i === rows.length - 1) {
        const h = plotH * PCM.num(i === 0 ? r.start : r.end) / max;
        svg += `<rect x="${(x - 28).toFixed(1)}" y="${(top + plotH - h).toFixed(1)}" width="56" height="${h.toFixed(1)}" rx="5" fill="#1668ff"><title>${esc(r.name)}：${money(i === 0 ? r.start : r.end)}</title></rect>`;
        svg += `<text x="${x.toFixed(1)}" y="${height - 40}" text-anchor="middle" font-size="10" fill="#475467">${esc(r.name)}</text>`;
      } else {
        const base = PCM.num(r.start), delta = PCM.num(r.delta);
        const yValue = Math.min(base, base + delta);
        const h = Math.max(2, plotH * Math.abs(delta) / max);
        const color = delta >= 0 ? '#ef4444' : '#10b981';
        svg += `<rect x="${(x - 28).toFixed(1)}" y="${(top + plotH - plotH * yValue / max).toFixed(1)}" width="56" height="${h.toFixed(1)}" rx="5" fill="${color}" opacity=".88"><title>${esc(r.name)}：${delta >= 0 ? '+' : ''}${money(delta)}</title></rect>`;
        svg += `<text x="${x.toFixed(1)}" y="${height - 40}" text-anchor="middle" font-size="10" fill="#475467">${esc(r.name)}</text>`;
      }
    });
    svg += '</svg>';
    container.innerHTML = svg + '<div class="legend"><span><i style="background:#1668ff"></i>期初/期末</span><span><i style="background:#ef4444"></i>超支</span><span><i style="background:#10b981"></i>节约</span></div>';
  }

  function treemapChart(container, data) {
    const items = data.filter(d => PCM.num(d.value) > 0).sort((a, b) => PCM.num(b.value) - PCM.num(a.value));
    const total = PCM.sum(items, d => d.value);
    const width = 420, height = 280, pad = 3;
    let rects = [];
    function layout(list, x, y, w, h) {
      if (!list.length) return;
      if (list.length === 1) {
        rects.push({ item: list[0], x, y, w, h });
        return;
      }
      const sum = PCM.sum(list, d => d.value) || 1;
      const split = Math.max(1, Math.ceil(list.length / 2));
      const first = list.slice(0, split), second = list.slice(split);
      const ratio = Math.min(.95, Math.max(.05, PCM.sum(first, d => d.value) / sum));
      if (w >= h) {
        layout(first, x, y, w * ratio, h); layout(second, x + w * ratio, y, w * (1 - ratio), h);
      } else {
        layout(first, x, y, w, h * ratio); layout(second, x, y + h * ratio, w, h * (1 - ratio));
      }
    }
    layout(items, 0, 0, width, height);
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    rects.forEach(r => {
      const ratio = total ? PCM.num(r.item.value) / total : 0;
      svg += `<rect x="${(r.x + pad).toFixed(1)}" y="${(r.y + pad).toFixed(1)}" width="${Math.max(0, r.w - pad * 2).toFixed(1)}" height="${Math.max(0, r.h - pad * 2).toFixed(1)}" rx="7" fill="${r.item.color}" opacity=".9"><title>${esc(r.item.label)}：${money(r.item.value)}（${PCM.fmtPercent(ratio)}）</title></rect>`;
      if (r.w > 75 && r.h > 40) {
        svg += `<text x="${(r.x + r.w / 2).toFixed(1)}" y="${(r.y + r.h / 2 - 3).toFixed(1)}" text-anchor="middle" font-size="11" fill="white" font-weight="800">${esc(r.item.label)}</text>`;
        svg += `<text x="${(r.x + r.w / 2).toFixed(1)}" y="${(r.y + r.h / 2 + 12).toFixed(1)}" text-anchor="middle" font-size="10" fill="white">${money(r.item.value)}</text>`;
      }
    });
    svg += '</svg>';
    container.innerHTML = svg;
  }

  function renderDashboardCharts() {
    const data = scopedData();
    const s = PCM.summary(data, effectiveToday());
    const metrics = s.metrics;
    const cats = data.projects.map(p => p.name);

    barChart(el('chartBudget'), cats, [
      { name: '项目总预算', color: '#98a2b3', data: metrics.map(m => m.totalBudget) },
      { name: '到期计划支出', color: '#1668ff', data: metrics.map(m => m.plannedSpend) },
      { name: '实际支出', color: '#ef4444', data: metrics.map(m => m.actualSpend) }
    ]);

    const avgHealth = metrics.length ? Math.round(PCM.sum(metrics, m => m.healthScore) / metrics.length) : 0;
    gaugeChart(el('chartGauge'), avgHealth);

    const avg = fn => metrics.length ? PCM.sum(metrics, fn) / metrics.length : 0;
    radarChart(el('chartRadar'), [
      { label: '预算执行', value: Math.max(0, 100 - Math.abs(avg(m => m.spendDeviationRate)) * 100) },
      { label: '合同管控', value: Math.max(0, 100 - Math.max(0, avg(m => m.contractOverBudgetRate)) * 100) },
      { label: '进度交付', value: metrics.length ? Math.max(0, 100 - 18 * (PCM.sum(metrics, m => m.milestoneDelayed) / metrics.length)) : 100 },
      { label: '资金保障', value: Math.max(0, Math.min(100, 50 + avg(m => m.cashBalance) / Math.max(1, avg(m => m.actualSpend)) * 50)) },
      { label: '计划闭环', value: Math.max(0, 100 - Math.abs(avg(m => m.budgetStructureDeviation)) * 100) },
      { label: '综合健康', value: avgHealth }
    ]);

    const flow = PCM.monthlyCashflow(data.fundRecords);
    lineChart(el('chartCash'), flow.map(f => f.month), [
      { name: '计划流入', color: '#10b981', data: flow.map(f => f.plannedIn) },
      { name: '实际流入', color: '#059669', data: flow.map(f => f.actualIn), area: true },
      { name: '计划流出', color: '#f59f0b', data: flow.map(f => f.plannedOut) },
      { name: '实际流出', color: '#ef4444', data: flow.map(f => f.actualOut), area: true }
    ]);

    let pi = 0, ai = 0, po = 0, ao = 0;
    const cumulative = flow.map(f => {
      pi += f.plannedIn; ai += f.actualIn; po += f.plannedOut; ao += f.actualOut;
      return { month: f.month, pi, ai, po, ao };
    });
    lineChart(el('chartCumulative'), cumulative.map(f => f.month), [
      { name: '累计计划流入', color: '#10b981', data: cumulative.map(f => f.pi) },
      { name: '累计实际流入', color: '#059669', data: cumulative.map(f => f.ai), area: true },
      { name: '累计计划流出', color: '#f59f0b', data: cumulative.map(f => f.po) },
      { name: '累计实际流出', color: '#ef4444', data: cumulative.map(f => f.ao), area: true }
    ]);

    healthChart(el('chartHealth'), data.projects.map((p, i) => ({ name: p.name, score: metrics[i].healthScore })));

    const groups = {};
    data.contracts.forEach(c => { groups[c.contractType || '其他合同'] = (groups[c.contractType || '其他合同'] || 0) + PCM.num(c.amount); });
    const palette = ['#1668ff', '#10b981', '#f59f0b', '#8b5cf6', '#ec4899', '#64748b'];
    donutChart(el('chartContract'), Object.entries(groups).map(([label, value], i) => ({ label, value, color: palette[i % palette.length] })));

    const budgetGroups = {};
    data.budgetItems.forEach(b => { budgetGroups[b.category || '其他'] = (budgetGroups[b.category || '其他'] || 0) + PCM.num(b.plannedAmount); });
    treemapChart(el('chartBudgetMix'), Object.entries(budgetGroups).map(([label, value], i) => ({ label, value, color: palette[i % palette.length] })));

    const months = Array.from(new Set(data.milestones.map(m => PCM.monthKey(m.baselineDate)))).sort();
    const rowNames = data.projects.map(p => p.name);
    const cells = {};
    data.milestones.forEach(m => {
      const ri = rowNames.indexOf(projectName(m.projectId));
      const ci = months.indexOf(PCM.monthKey(m.baselineDate));
      if (ri < 0 || ci < 0) return;
      const st = PCM.milestoneStatus(m, effectiveToday());
      const weight = st.status === '已逾期' ? 3 : st.status === '有风险' ? 2 : st.status === '进行中' ? 1 : 0;
      const key = `${ri}:${ci}`;
      cells[key] = (cells[key] || 0) + weight;
    });
    heatmapChart(el('chartMilestoneHeatmap'), rowNames, months, cells);

    const waterfallRows = [{ name: '计划支出', start: s.plannedSpend, delta: 0, end: s.actualSpend }];
    metrics.forEach((m, i) => {
      waterfallRows.push({ name: data.projects[i].name, start: s.plannedSpend, delta: m.spendDeviation, end: s.actualSpend });
    });
    waterfallRows.push({ name: '实际支出', start: s.plannedSpend, delta: 0, end: s.actualSpend });
    waterfallChart(el('chartWaterfall'), waterfallRows);

    el('topAlerts').innerHTML = s.alerts.slice(0, 8).map(alertItem).join('') || '<div class="empty">当前无预警</div>';
    el('projectSummary').innerHTML = projectSummaryTable(metrics);
  }

  function alertItem(a) {
    const map = { high: '高风险', medium: '中风险', low: '提示' };
    return `<div class="alert-item ${a.level}">
      <div class="title"><span class="badge ${a.level}">${map[a.level]}</span>${esc(a.title)} · ${esc(a.target || '')}</div>
      <div class="meta">${esc(a.detail)}</div>
      <div class="suggest">建议：${esc(a.suggestion)}</div>
    </div>`;
  }

  function projectSummaryTable(metrics) {
    const rows = state.data.projects.map((p, i) => {
      const m = metrics[i];
      const cls = m.healthScore >= 80 ? 'good' : m.healthScore >= 60 ? 'warn' : 'bad';
      return `<tr>
        <td>${esc(p.name)}</td><td>${esc(p.status)}</td>
        <td>${money(m.totalBudget)}</td><td>${money(m.plannedSpend)}</td><td>${money(m.actualSpend)}</td>
        <td class="${m.spendDeviation > 0 ? 'warn' : 'good'}">${pct(m.spendDeviationRate)}</td>
        <td>${money(m.contractTotal)}</td><td>${m.milestoneDelayed}</td><td><span class="badge ${cls}">${m.healthScore}</span></td>
      </tr>`;
    });
    return `<table><thead><tr><th>项目</th><th>状态</th><th>总预算</th><th>到期计划</th><th>实际支出</th><th>支出偏差</th><th>合同额</th><th>逾期节点</th><th>健康度</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }

  function renderProjects() {
    const q = (el('projectSearch').value || '').toLowerCase();
    const status = el('projectStatus').value;
    const list = state.data.projects.filter(p => {
      const text = `${p.code} ${p.name} ${p.manager} ${p.owner} ${p.department}`.toLowerCase();
      return (!q || text.includes(q)) && (!status || p.status === status);
    });
    const today = effectiveToday();
    const rows = list.map(p => {
      const m = PCM.projectMetrics(p, state.data, today);
      return `<tr>
        <td>${esc(p.code)}</td><td><strong>${esc(p.name)}</strong></td><td>${esc(p.manager || '-')}</td><td>${esc(p.owner || '-')}</td><td>${esc(p.department || '-')}</td>
        <td>${esc(p.startDate || '-')} ~ ${esc(p.endDate || '-')}</td>
        <td>${money(p.totalBudget)}</td><td>${money(m.plannedSpend)}</td><td>${money(m.actualSpend)}</td>
        <td>${pct(m.executionRate)}</td>
        <td><span class="badge ${m.milestoneDelayed ? 'bad' : 'good'}">${m.milestoneDelayed}/${m.milestoneTotal}</span></td>
        <td><span class="badge ${m.healthScore >= 80 ? 'good' : m.healthScore >= 60 ? 'warn' : 'bad'}">${m.healthScore}</span></td>
        <td><button class="btn small" data-edit="projects:${esc(p.id)}">编辑</button> <button class="btn small" data-drill="${esc(p.id)}">查看联动</button></td>
      </tr>`;
    }).join('');
    el('projectTable').innerHTML = rows ? `<table><thead><tr><th>编号</th><th>项目</th><th>项目经理</th><th>项目负责人</th><th>部门</th><th>计划工期</th><th>总预算</th><th>到期计划</th><th>实际支出</th><th>执行率</th><th>逾期节点</th><th>健康度</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无项目</div>';
  }

  function renderBudget() {
    const q = (el('budgetSearch').value || '').toLowerCase();
    const pid = el('budgetProject').value;
    const list = state.data.budgetItems.filter(b => (!pid || b.projectId === pid) && (!q || `${b.code} ${b.name} ${b.category} ${b.owner}`.toLowerCase().includes(q)));
    const today = effectiveToday();
    const rows = list.map(b => {
      const due = b.plannedDate && b.plannedDate <= today;
      return `<tr>
        <td>${esc(projectName(b.projectId))}</td><td>${esc(b.code)}</td><td><strong>${esc(b.name)}</strong></td><td>${esc(b.category)}</td>
        <td>${money(b.plannedAmount)}</td><td>${esc(b.plannedDate || '-')}</td><td>${due ? '<span class="badge warn">应执行</span>' : '<span class="badge neutral">未到期</span>'}</td>
        <td>${esc(b.owner || '-')}</td><td>${esc(b.note || '')}</td>
        <td><button class="btn small" data-edit="budgetItems:${esc(b.id)}">编辑</button></td>
      </tr>`;
    }).join('');
    el('budgetTable').innerHTML = rows ? `<table><thead><tr><th>项目</th><th>编号</th><th>预算科目</th><th>类别</th><th>计划金额</th><th>计划日期</th><th>状态</th><th>责任岗位</th><th>备注</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无预算计划</div>';
  }

  function renderContracts() {
    const q = (el('contractSearch').value || '').toLowerCase();
    const pid = el('contractProject').value;
    const status = el('contractStatus').value;
    const today = effectiveToday();
    const list = state.data.contracts.filter(c => (!pid || c.projectId === pid) && (!status || c.status === status) && (!q || `${c.contractNo} ${c.name} ${c.counterparty} ${c.owner}`.toLowerCase().includes(q)));
    const rows = list.map(c => {
      const m = PCM.contractMetrics(c, state.data.fundRecords, today);
      const pcls = m.progressDeviation > 0.2 ? 'bad' : m.progressDeviation > 0.1 ? 'warn' : 'good';
      return `<tr>
        <td>${esc(projectName(c.projectId))}</td><td>${esc(c.contractNo)}</td><td><strong>${esc(c.name)}</strong></td><td>${esc(c.counterparty || '-')}</td><td>${esc(c.owner || '-')}</td>
        <td>${esc(c.contractType)}</td><td>${money(c.amount)}</td>
        <td><span class="progress"><i class="${m.progressDeviation > .2 ? 'bad' : m.progressDeviation > .1 ? 'warn' : ''}" style="width:${Math.round(m.progress * 100)}%"></i></span> ${Math.round(m.progress * 100)}%</td>
        <td>${pct(m.elapsedRate)}</td><td>${money(m.paid)}</td><td>${pct(m.paymentRate)}</td>
        <td><span class="badge ${pcls}">${pct(m.progressDeviation)}</span></td><td>${esc(c.status)}</td>
        <td><button class="btn small" data-edit="contracts:${esc(c.id)}">编辑</button></td>
      </tr>`;
    }).join('');
    el('contractTable').innerHTML = rows ? `<table><thead><tr><th>项目</th><th>合同号</th><th>名称</th><th>相对方</th><th>负责人</th><th>类型</th><th>金额</th><th>完成进度</th><th>时间进度</th><th>已付</th><th>付款率</th><th>进度偏差</th><th>状态</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无合同</div>';
  }

  function renderMilestones() {
    const q = (el('milestoneSearch').value || '').toLowerCase();
    const pid = el('milestoneProject').value;
    const statusFilter = el('milestoneStatus').value;
    const today = effectiveToday();
    const list = state.data.milestones.filter(m => (!pid || m.projectId === pid) && (!q || `${m.name} ${m.owner} ${m.deliverable}`.toLowerCase().includes(q)));
    const rows = list.map(m => {
      const st = PCM.milestoneStatus(m, today);
      if (statusFilter && st.status !== statusFilter) return '';
      const cls = st.status === '已逾期' ? 'bad' : st.status === '有风险' ? 'warn' : st.status === '已完成' ? 'good' : 'neutral';
      return `<tr>
        <td>${esc(projectName(m.projectId))}</td><td>${esc(contractLabel(m.contractId))}</td><td><strong>${esc(m.name)}</strong></td>
        <td>${esc(m.baselineDate)}</td><td>${esc(m.forecastDate || '-')}</td><td>${esc(m.actualDate || '-')}</td>
        <td><span class="badge ${cls}">${st.status}</span></td>
        <td>${st.overdueDays ? `<span class="badge bad">${st.overdueDays} 天</span>` : '-'}</td>
        <td>${st.forecastDelayDays ? `<span class="badge warn">${st.forecastDelayDays} 天</span>` : '-'}</td>
        <td>${esc(m.owner || '-')}</td><td>${esc(m.deliverable || '-')}</td>
        <td><button class="btn small" data-edit="milestones:${esc(m.id)}">编辑</button></td>
      </tr>`;
    }).join('');
    el('milestoneTable').innerHTML = rows ? `<table><thead><tr><th>项目</th><th>合同</th><th>里程碑</th><th>基准</th><th>预测</th><th>实际</th><th>状态</th><th>逾期</th><th>预计延期</th><th>责任人</th><th>交付物</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无里程碑</div>';
  }

  function renderFunds() {
    const records = state.data.fundRecords;
    const flow = PCM.monthlyCashflow(records);
    const now = effectiveToday();
    const passed = flow.filter(f => f.month <= now.slice(0, 7));
    const plannedIn = PCM.sum(passed, f => f.plannedIn), actualIn = PCM.sum(passed, f => f.actualIn);
    const plannedOut = PCM.sum(passed, f => f.plannedOut), actualOut = PCM.sum(passed, f => f.actualOut);
    const cards = [
      { label: '计划流入（累计已到期）', value: money(plannedIn), cls: '' },
      { label: '实际流入', value: money(actualIn), cls: actualIn < plannedIn ? 'warn' : 'good' },
      { label: '计划流出', value: money(plannedOut), cls: '' },
      { label: '实际流出', value: money(actualOut), cls: actualOut > plannedOut ? 'warn' : 'good' },
      { label: '累计结余', value: money(actualIn - actualOut), cls: actualIn - actualOut < 0 ? 'bad' : 'good' },
      { label: '回款偏差率', value: pct(plannedIn ? (actualIn - plannedIn) / plannedIn : 0), cls: actualIn < plannedIn ? 'bad' : 'good' }
    ];
    el('fundKpis').innerHTML = cards.map(c => `<div class="kpi ${c.cls}"><div class="label">${c.label}</div><div class="value">${c.value}</div></div>`).join('');
    lineChart(el('fundChart'), flow.map(f => f.month), [
      { name: '计划流入', color: '#12a67a', data: flow.map(f => f.plannedIn) },
      { name: '实际流入', color: '#08916b', data: flow.map(f => f.actualIn) },
      { name: '计划流出', color: '#f4a261', data: flow.map(f => f.plannedOut) },
      { name: '实际流出', color: '#d92d20', data: flow.map(f => f.actualOut) }
    ]);
    const q = (el('fundSearch').value || '').toLowerCase();
    const pid = el('fundProject').value, dir = el('fundDirection').value, type = el('fundType').value;
    const list = records.filter(r => (!pid || r.projectId === pid) && (!dir || r.direction === dir) && (!type || r.recordType === type) && (!q || `${r.note} ${contractLabel(r.contractId)}`.toLowerCase().includes(q)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const rows = list.map(r => `<tr>
      <td>${esc(r.date)}</td><td>${esc(projectName(r.projectId))}</td><td>${esc(contractLabel(r.contractId))}</td>
      <td>${r.direction === 'in' ? '<span class="badge good">流入</span>' : '<span class="badge bad">流出</span>'}</td>
      <td>${r.recordType === 'plan' ? '<span class="badge neutral">计划</span>' : '<span class="badge warn">实际</span>'}</td>
      <td>${money(r.amount)}</td><td>${esc(r.note || '')}</td>
      <td><button class="btn small" data-edit="fundRecords:${esc(r.id)}">编辑</button></td></tr>`).join('');
    el('fundTable').innerHTML = rows ? `<table><thead><tr><th>日期</th><th>项目</th><th>合同</th><th>方向</th><th>类型</th><th>金额</th><th>备注</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无资金记录</div>';
  }

  function renderAlerts() {
    const s = getSummary();
    const q = (el('alertSearch').value || '').toLowerCase();
    const level = el('alertLevel').value;
    const list = s.alerts.filter(a => (!level || a.level === level) && (!q || `${a.title} ${a.target} ${a.detail} ${a.suggestion}`.toLowerCase().includes(q)));
    const cards = [
      { label: '高风险预警', value: s.highAlerts, cls: s.highAlerts ? 'bad' : 'good' },
      { label: '中风险预警', value: s.mediumAlerts, cls: s.mediumAlerts ? 'warn' : 'good' },
      { label: '提示类预警', value: s.lowAlerts, cls: '' }
    ];
    el('alertKpis').innerHTML = cards.map(c => `<div class="kpi ${c.cls}"><div class="label">${c.label}</div><div class="value">${c.value}</div></div>`).join('');
    el('alertList').innerHTML = list.map(alertItem).join('') || '<div class="empty">当前无预警</div>';
  }

  function renderSettings() {
    const st = state.data.settings;
    el('setOrgName').value = st.orgName || '';
    if (el('asOfDate')) el('asOfDate').value = state.asOfDate || PCM.todayStr();
    if (el('dashboardProject')) el('dashboardProject').value = state.dashboardProject || '';
    el('setDisplayUnit').value = st.displayUnit || 'wan';
    el('ruleList').innerHTML = state.data.rules.map(r => `
      <div class="rule-row">
        <div><strong>${esc(r.name)}</strong><div class="hint">${esc(r.description || '')}</div></div>
        <label class="switch"><input type="checkbox" data-rule="${esc(r.id)}" ${r.enabled ? 'checked' : ''}/>启用</label>
        <input type="number" step="0.01" value="${PCM.num(r.threshold)}" data-rule-th="${esc(r.id)}" />
        <div class="hint">${esc(r.unit || '')}</div>
      </div>`).join('');
  }

  function openModal(entity, id) {
    const config = entityConfig[entity];
    const list = state.data[entity];
    const item = id ? list.find(x => x.id === id) : null;
    state.editing = { entity, id: item ? item.id : null };
    const values = item || Object.assign({ id: uid() }, config.defaults || {});
    el('modalTitle').textContent = `${item ? '编辑' : '新增'}${config.title}`;
    el('modalDelete').style.display = item ? '' : 'none';
    el('modalFields').innerHTML = config.fields.map(f => {
      const value = values[f.key] == null ? '' : values[f.key];
      let input;
      if (f.type === 'select') {
        input = `<select data-field="${f.key}">` + f.options.map(o => {
          const v = typeof o === 'string' ? o : o.value, label = typeof o === 'string' ? o : o.label;
          return `<option value="${esc(v)}" ${String(value) === String(v) ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('') + `</select>`;
      } else if (f.type === 'project') {
        input = `<select data-field="${f.key}"><option value="">请选择项目</option>${projectOptions(value)}</select>`;
      } else if (f.type === 'contract') {
        input = `<select data-field="${f.key}">${contractOptions(value)}</select>`;
      } else if (f.type === 'stage') {
        input = `<select data-field="${f.key}">${stageOptions(value)}</select>`;
      } else if (f.type === 'personnel') {
        input = `<select data-field="${f.key}">${personnelOptions(value)}</select>`;
      } else if (f.type === 'achievement') {
        input = `<select data-field="${f.key}">${achievementOptions(value)}</select>`;
      } else if (f.type === 'stages') {
        input = `<textarea data-field="${f.key}" class="stage-json" placeholder="阶段 JSON，可由系统生成">${esc(JSON.stringify(value || [], null, 2))}</textarea>`;
      } else if (f.type === 'textarea') {
        input = `<textarea data-field="${f.key}">${esc(value)}</textarea>`;
      } else {
        input = `<input data-field="${f.key}" type="${f.type || 'text'}" value="${esc(value)}" ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} />`;
      }
      return `<div class="field ${f.full ? 'full' : ''}"><label>${esc(f.label)}${f.required ? ' *' : ''}</label>${input}</div>`;
    }).join('');
    el('modalBackdrop').classList.add('show');
  }

  function closeModal() { el('modalBackdrop').classList.remove('show'); state.editing = null; }

  function saveModal() {
    if (!state.editing) return;
    const { entity, id } = state.editing;
    const config = entityConfig[entity];
    const inputs = Array.from(document.querySelectorAll('#modalFields [data-field]'));
    const values = { id: id || uid() };
    let valid = true;
    inputs.forEach(input => {
      const field = config.fields.find(f => f.key === input.dataset.field);
      let value = input.value;
      if (field.type === 'number') value = PCM.num(value);
      if (field.type === 'stages') {
        try { value = JSON.parse(value || '[]'); if (!Array.isArray(value)) throw new Error('not array'); }
        catch (e) { valid = false; }
      }
      if (field.required && (value === '' || (field.type === 'number' && !isFinite(value)))) valid = false;
      values[field.key] = value;
    });
    if (!valid) { toast('请填写必填字段'); return; }
    const list = state.data[entity];
    const index = list.findIndex(x => x.id === values.id);
    const action = index >= 0 ? 'update' : 'create';
    const auth = window.PCM_AUTH;
    if (auth && auth.isServerMode && auth.isServerMode()) {
      auth.saveEntity(action, entity, values).then(() => {
        closeModal(); toast('已保存到服务端，协同数据已刷新');
      }).catch(error => {
        toast('保存失败：' + error.message);
      });
      return;
    }
    if (index >= 0) list[index] = Object.assign({}, list[index], values);
    else list.push(values);
    save(); closeModal(); renderAll(); toast('保存成功，指标与预警已动态刷新');
  }

  function deleteModal() {
    if (!state.editing || !state.editing.id) return;
    const { entity, id } = state.editing;
    const auth = window.PCM_AUTH;
    if (auth && auth.isServerMode && auth.isServerMode()) {
      auth.saveEntity('delete', entity, { id }).then(() => {
        closeModal(); toast('已删除，并同步刷新协同数据');
      }).catch(error => {
        toast('删除失败：' + error.message);
      });
      return;
    }
    state.data[entity] = state.data[entity].filter(x => x.id !== id);
    if (entity === 'projects') {
      ['budgetItems', 'contracts', 'milestones', 'fundRecords'].forEach(k => {
        state.data[k] = state.data[k].filter(x => x.projectId !== id);
      });
    }
    if (entity === 'contracts') {
      state.data.milestones.forEach(m => { if (m.contractId === id) m.contractId = ''; });
      state.data.fundRecords.forEach(r => { if (r.contractId === id) r.contractId = ''; });
    }
    save(); closeModal(); renderAll(); toast('已删除，并同步清理关联关系');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `项目管控数据_${PCM.todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = normalize(JSON.parse(String(reader.result)));
        const auth = window.PCM_AUTH;
        if (auth && auth.isServerMode && auth.isServerMode()) {
          auth.importEntity(imported).then(() => toast('已导入服务端共享数据')).catch(error => toast('导入失败：' + error.message));
        } else {
          state.data = imported;
          save(); renderAll(); toast('导入成功');
        }
      } catch (e) { toast('导入失败：JSON 格式不正确'); }
    };
    reader.readAsText(file, 'utf-8');
  }

  function switchView(view) {
    state.view = view;
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.section').forEach(s => s.classList.toggle('show', s.id === `view-${view}`));
    const titles = {
      dashboard: ['总览驾驶舱', '动态分析项目计划、预算、合同、里程碑与资金执行情况'],
      projects: ['项目管理', '项目主数据、预算执行、合同与里程碑联动汇总'],
      budget: ['计划预算', '预算科目分解、计划支出日期与执行到期状态'],
      contracts: ['合同管理', '合同签订、执行进度、付款与预算占用联动分析'],
      milestones: ['里程碑管理', '基准、预测与实际完成偏差跟踪'],
      funds: ['资金计划管理', '流入流出计划、实际执行、累计结余与缺口预警'],
      process: ['流程管控', '按项目全流程追踪阶段执行、责任方、交付物与瓶颈'],
      milestoneOverview: ['里程碑总览', '跨项目按流程泳道对比关键节点进度差异'],
      worklogs: ['工作台账', '项目日常执行记录、问题与下一步计划跟踪'],
      keyTasks: ['重点工作', '重点任务、负责人、进度、优先级与逾期预警'],
      talent: ['人才与成果', '人员档案、培养计划、成果和奖励认证一体化管理'],
      party: ['党建工作', '支部信息、学习计划、支部大会、党员属性与党建活动'],
      assets: ['资产与网络安全', '资产台账、状态监控、等保检查与风险预警'],
      contractPlans: ['合同验收计划', '一次性/阶段验收、入账金额与逾期阶段管理'],
      imports: ['数据导入中心', 'JSON 数据导入、模板下载与导入批次记录'],
      alerts: ['预警中心', '异常与执行偏差提前预警，附处置建议'],
      settings: ['系统管理', '组织设置、预警阈值与数据备份']
    };
    const titleInfo = titles[view] || ['数智工作台', '统一管理项目、预算、合同、人才、党建与资产安全'];
    el('pageTitle').textContent = titleInfo[0];
    el('pageSub').textContent = titleInfo[1];
    renderView();
  }

  function renderView() {
    renderProjectFilters();
    if (window.PCM_PROCESS_UI && window.PCM_PROCESS_UI.renderView(state.view)) return;
    if (window.PCM_WORKBENCH_UI && window.PCM_WORKBENCH_UI.renderView(state.view)) return;
    if (state.view === 'dashboard') { renderInsights(); renderKpis(); renderDashboardCharts(); }
    if (state.view === 'projects') renderProjects();
    if (state.view === 'budget') renderBudget();
    if (state.view === 'contracts') renderContracts();
    if (state.view === 'milestones') renderMilestones();
    if (state.view === 'funds') renderFunds();
    if (state.view === 'alerts') renderAlerts();
    if (state.view === 'settings') renderSettings();
  }

  function renderAll() { renderProjectFilters(); renderView(); }

  function bind() {
    document.querySelectorAll('#nav button').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
    if (el('asOfDate')) el('asOfDate').addEventListener('change', e => { state.asOfDate = e.target.value || PCM.todayStr(); renderView(); });
    if (el('dashboardProject')) el('dashboardProject').addEventListener('change', e => { state.dashboardProject = e.target.value; renderView(); });
    if (el('btnToday')) el('btnToday').addEventListener('click', () => { state.asOfDate = PCM.todayStr(); el('asOfDate').value = state.asOfDate; renderView(); });
    if (el('btnAllProjects')) el('btnAllProjects').addEventListener('click', () => { state.dashboardProject = ''; el('dashboardProject').value = ''; renderView(); });
    if (el('btnRefreshAnalysis')) el('btnRefreshAnalysis').addEventListener('click', () => { renderView(); toast('分析已刷新'); });
    document.querySelectorAll('[data-new]').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.new, null)));
    document.addEventListener('click', e => {
      const edit = e.target.closest('[data-edit]');
      if (edit) { const parts = edit.dataset.edit.split(':'); openModal(parts[0], parts[1]); }
      const drill = e.target.closest('[data-drill]');
      if (drill) {
        const pid = drill.dataset.drill;
        switchView('budget');
        el('budgetProject').value = pid;
        renderBudget();
        toast('已按项目过滤预算计划，可继续查看合同/里程碑/资金联动');
      }
    });
    ['projectSearch', 'projectStatus'].forEach(id => el(id).addEventListener('input', renderProjects));
    ['budgetSearch', 'budgetProject'].forEach(id => el(id).addEventListener('input', renderBudget));
    ['contractSearch', 'contractProject', 'contractStatus'].forEach(id => el(id).addEventListener('input', renderContracts));
    ['milestoneSearch', 'milestoneProject', 'milestoneStatus'].forEach(id => el(id).addEventListener('input', renderMilestones));
    ['fundSearch', 'fundProject', 'fundDirection', 'fundType'].forEach(id => el(id).addEventListener('input', renderFunds));
    ['alertSearch', 'alertLevel'].forEach(id => el(id).addEventListener('input', renderAlerts));
    el('modalClose').addEventListener('click', closeModal);
    el('modalCancel').addEventListener('click', closeModal);
    el('modalSave').addEventListener('click', saveModal);
    el('modalDelete').addEventListener('click', deleteModal);
    el('modalBackdrop').addEventListener('click', e => { if (e.target === el('modalBackdrop')) closeModal(); });
    el('btnExport').addEventListener('click', exportData);
    el('btnExport2').addEventListener('click', exportData);
    el('btnImport').addEventListener('click', () => el('fileImport').click());
    el('fileImport').addEventListener('change', e => { if (e.target.files[0]) importData(e.target.files[0]); e.target.value = ''; });
    el('btnSample').addEventListener('click', () => {
      state.data = normalize(clone(window.PCM_SAMPLE_DATA));
      save(); renderAll(); toast('已载入演示数据');
    });
    el('btnClear').addEventListener('click', () => {
      if (!confirm('确定清空全部业务数据？')) return;
      state.data = PCM.emptyData();
      save(); renderAll(); toast('已清空');
    });
    el('btnSaveSettings').addEventListener('click', () => {
      state.data.settings.orgName = el('setOrgName').value;
      state.data.settings.displayUnit = el('setDisplayUnit').value;
      state.data.rules.forEach(r => {
        const enabledInput = document.querySelector(`[data-rule="${r.id}"]`);
        const thInput = document.querySelector(`[data-rule-th="${r.id}"]`);
        if (enabledInput) r.enabled = enabledInput.checked;
        if (thInput) r.threshold = PCM.num(thInput.value);
      });
      save(); renderAll(); toast('设置已保存，预警已按新阈值刷新');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  }

  function init() {
    state.data = load();
    bind();
    if (window.PCM_WORKBENCH_UI && window.PCM_WORKBENCH_UI.bind) window.PCM_WORKBENCH_UI.bind();
    renderAll();
    const s = PCM.summary(state.data, effectiveToday());
    if (s.highAlerts) toast(`发现 ${s.highAlerts} 条高风险预警，请查看预警中心`);
  }

  window.PCM_APP = {
    state, el, esc, money, pct, clone, uid, projectName, contractLabel,
    effectiveToday, scopedData, getSummary, switchView, renderView, renderAll, openModal,
    save, load, normalize, toast
  };

  document.addEventListener('DOMContentLoaded', init);
})();
