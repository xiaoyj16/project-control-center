(function (global) {
  'use strict';
  const A = global.PCM_APP;
  const WB = global.PCM_WORKBENCH;
  const PCM = global.PCM;
  const state = A.state;
  const el = A.el, esc = A.esc, money = A.money, pct = A.pct;

  const ROLE_MENU = {
    admin: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','imports','alerts','settings'],
    leader: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','alerts'],
    operations: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','imports','alerts'],
    technical: ['dashboard','projects','process','milestoneOverview','budget','contracts','milestones','funds','worklogs','keyTasks','talent','party','assets','contractPlans','alerts']
  };
  const ROLE_EDIT = {
    admin: '*',
    leader: ['projects','keyTasks','personnel','trainings','achievements','awards','partyInfo','partyStudies','partyMeetings','partyMembers','partyTalks','partyTeams','partyPairs','partyNews','contractPlans','processRecords'],
    operations: ['projects','budgetItems','contracts','worklogs','keyTasks','personnel','trainings','achievements','awards','assets','securityRecords','partyInfo','partyStudies','partyMeetings','partyMembers','partyTalks','partyTeams','partyPairs','partyNews','contractPlans','processRecords'],
    technical: ['projects','worklogs','keyTasks','personnel','trainings','achievements','awards','milestones','processRecords']
  };
  const ROLE_NAME = { admin:'系统管理员', leader:'部门领导', operations:'项目运行管理岗', technical:'专业技术管理岗' };

  function personLabel(id) { const p = state.data.personnel.find(x => x.id === id); return p ? `${p.employeeNo} ${p.name}` : '未关联'; }
  function achievementLabel(id) { const a = state.data.achievements.find(x => x.id === id); return a ? a.name : '未关联'; }
  function text(v) { return v == null || v === '' ? '-' : String(v); }

  function kpi(label, value, foot, cls) {
    return `<div class="kpi ${cls || ''}"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="foot">${esc(foot || '')}</div></div>`;
  }

  function table(headers, rows) {
    return `<table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }

  function renderEntityTable(entity, containerId, columns, searchId, filterFns) {
    const list = state.data[entity] || [];
    const q = searchId && el(searchId) ? (el(searchId).value || '').toLowerCase() : '';
    const filters = filterFns || [];
    const rows = list.filter(item => {
      const textValue = columns.map(c => {
        const v = c.value ? c.value(item) : item[c.key];
        return v == null ? '' : String(v);
      }).join(' ').toLowerCase();
      return (!q || textValue.includes(q)) && filters.every(fn => fn(item));
    }).map(item => `<tr>${columns.map(c => `<td>${c.html ? c.html(item) : esc(text(c.value ? c.value(item) : item[c.key]))}</td>`).join('')}<td><button class="btn small" data-edit="${entity}:${esc(item.id)}">编辑</button></td></tr>`);
    el(containerId).innerHTML = rows.length ? table(columns.map(c => c.label).concat('操作'), rows) : '<div class="empty">暂无数据</div>';
  }

  function renderWorklogs() {
    renderEntityTable('worklogs', 'worklogTable', [
      { label:'日期', key:'date' },
      { label:'项目', value:x=>A.projectName(x.projectId) },
      { label:'标题', key:'title' },
      { label:'内容', key:'content' },
      { label:'进度', html:x=>`${PCM.num(x.progress)}%` },
      { label:'问题', key:'issue' },
      { label:'下一步', key:'nextPlan' },
      { label:'记录人', key:'author' }
    ], 'worklogSearch', [x => !el('worklogProject').value || x.projectId === el('worklogProject').value]);
  }

  function renderKeyTasks() {
    const m = WB.metrics(state.data, A.effectiveToday());
    el('keyTaskKpis').innerHTML = [
      kpi('重点任务', `${m.keyTaskTotal}`, `已完成 ${m.keyTaskCompleted} 个`),
      kpi('逾期任务', `${m.keyTaskOverdue}`, `临期 ${m.keyTaskDueSoon} 个`, m.keyTaskOverdue ? 'bad' : m.keyTaskDueSoon ? 'warn' : 'good'),
      kpi('完成率', pct(m.keyTaskCompletionRate), `总数 ${m.keyTaskTotal} 个`, m.keyTaskCompletionRate >= .8 ? 'good' : 'warn'),
      kpi('工作日志', `${m.worklogTotal}`, `导入批次 ${m.importTotal} 个`)
    ].join('');
    renderEntityTable('keyTasks', 'keyTaskTable', [
      { label:'任务', key:'title' },
      { label:'项目', value:x=>A.projectName(x.projectId) },
      { label:'负责人', key:'owner' },
      { label:'优先级', key:'priority' },
      { label:'状态', value:x=>WB.keyTaskStatus(x, A.effectiveToday()).status },
      { label:'进度', html:x=>`<span class="progress"><i style="width:${PCM.num(x.progress)}%"></i></span> ${PCM.num(x.progress)}%` },
      { label:'开始', key:'startDate' },
      { label:'完成', key:'endDate' },
      { label:'反馈', key:'feedback' }
    ], 'keyTaskSearch', [
      x => !el('keyTaskProject').value || x.projectId === el('keyTaskProject').value,
      x => !el('keyTaskStatus').value || x.status === el('keyTaskStatus').value
    ]);
  }

  function renderTalent() {
    const m = WB.metrics(state.data, A.effectiveToday());
    el('talentKpis').innerHTML = [
      kpi('人员档案', `${m.personnelTotal}`, `培养计划 ${m.trainingTotal} 项`),
      kpi('成果', `${m.achievementTotal}`, `奖励/认证 ${m.awardTotal} 项`),
      kpi('党员属性', `${m.partyMemberTotal}`, `学习计划 ${m.partyStudyTotal} 项`),
      kpi('资产价值', money(m.assetValue), `资产 ${m.assetTotal} 台/套`)
    ].join('');
    renderEntityTable('personnel', 'personnelTable', [
      { label:'员工编号', key:'employeeNo' },
      { label:'姓名', key:'name' },
      { label:'岗位', key:'position' },
      { label:'年龄', key:'age' },
      { label:'学历', key:'education' },
      { label:'专业', key:'major' },
      { label:'学校', key:'school' },
      { label:'发展意向', key:'intention' }
    ], 'talentSearch');
    renderEntityTable('trainings', 'trainingTable', [
      { label:'人员', value:x=>personLabel(x.personnelId) },
      { label:'培养方向', key:'direction' },
      { label:'等级目标', key:'targetLevel' },
      { label:'周期', key:'cycle' },
      { label:'状态', key:'status' },
      { label:'预期成果', key:'expectedOutcome' }
    ], 'trainingSearch');
    renderEntityTable('achievements', 'achievementTable', [
      { label:'成果名称', key:'name' },
      { label:'年度', key:'year' },
      { label:'类别', key:'category' },
      { label:'级别', key:'level' },
      { label:'类型', key:'type' },
      { label:'参与人', key:'participants' }
    ], 'achievementSearch');
    renderEntityTable('awards', 'awardTable', [
      { label:'名称', key:'name' },
      { label:'关联成果', value:x=>achievementLabel(x.achievementId) },
      { label:'年度', key:'year' },
      { label:'类型', key:'type' },
      { label:'级别', key:'level' },
      { label:'获得者', key:'recipient' }
    ], 'awardSearch');
  }

  function renderParty() {
    const m = WB.metrics(state.data, A.effectiveToday());
    el('partyKpis').innerHTML = [
      kpi('党员属性', `${m.partyMemberTotal}`, `支部大会 ${m.partyMeetingTotal} 次`),
      kpi('学习计划', `${m.partyStudyTotal}`, `完成率自动统计`),
      kpi('支部大会', `${m.partyMeetingTotal}`, `新闻宣传 ${state.data.partyNews.length} 条`),
      kpi('结对帮扶', `${state.data.partyPairs.length}`, `突击队 ${state.data.partyTeams.length} 次`)
    ].join('');
    renderEntityTable('partyInfo', 'partyInfoTable', [
      { label:'支部名称', key:'branchName' },
      { label:'成立日期', key:'foundedDate' },
      { label:'书记', key:'secretary' },
      { label:'纪律委员', key:'disciplineCommittee' },
      { label:'组织委员', key:'organizationCommittee' },
      { label:'宣传委员', key:'publicityCommittee' },
      { label:'简介', key:'summary' }
    ], 'partySearch');
    renderEntityTable('partyStudies', 'partyStudyTable', [
      { label:'学习主题', key:'title' },
      { label:'类型', key:'type' },
      { label:'计划日期', key:'planDate' },
      { label:'实际日期', key:'actualDate' },
      { label:'领学人', key:'leader' },
      { label:'参学人数', key:'participants' },
      { label:'完成率', html:x=>`${PCM.num(x.completionRate)}%` }
    ], 'partyStudySearch');
    renderEntityTable('partyMeetings', 'partyMeetingTable', [
      { label:'类型', key:'type' },
      { label:'日期', key:'date' },
      { label:'主持人', key:'host' },
      { label:'参会人数', key:'participants' },
      { label:'主题', key:'topic' },
      { label:'关联学习', value:x=>Array.isArray(x.studyIds) ? x.studyIds.join('、') : (x.studyIds || '-') }
    ], 'partyMeetingSearch');
    renderEntityTable('partyMembers', 'partyMemberTable', [
      { label:'人员', value:x=>personLabel(x.personnelId) },
      { label:'党内类别', key:'category' },
      { label:'党小组', key:'group' },
      { label:'申请入党', key:'joinDate' },
      { label:'积极分子', key:'activeDate' },
      { label:'正式党员', key:'formalDate' },
      { label:'先锋岗', key:'pioneerPost' },
      { label:'责任区', key:'responsibilityArea' }
    ], 'partyMemberSearch');
    const otherRows = [].concat(
      state.data.partyTalks.map(x => `<tr><td>廉政谈话</td><td>${esc(x.date)}</td><td>${esc(x.person)}</td><td>${esc(x.type)}</td><td>${esc(x.content)}</td><td>${esc(x.status)}</td><td><button class="btn small" data-edit="partyTalks:${esc(x.id)}">编辑</button></td></tr>`),
      state.data.partyTeams.map(x => `<tr><td>突击队</td><td>${esc(x.date)}</td><td>${esc(x.team)}</td><td>${esc(x.activity)}</td><td>${esc(x.effect)}</td><td>${esc(x.status)}</td><td><button class="btn small" data-edit="partyTeams:${esc(x.id)}">编辑</button></td></tr>`),
      state.data.partyPairs.map(x => `<tr><td>结对帮扶</td><td>${esc(x.date)}</td><td>${esc(x.partyMember)}</td><td>${esc(x.partner)}</td><td>${esc(x.goal)}</td><td>${esc(x.status)}</td><td><button class="btn small" data-edit="partyPairs:${esc(x.id)}">编辑</button></td></tr>`),
      state.data.partyNews.map(x => `<tr><td>新闻宣传</td><td>${esc(x.date)}</td><td>${esc(x.title)}</td><td>${esc(x.platform)}</td><td>${esc(x.summary)}</td><td>${esc(x.status)}</td><td><button class="btn small" data-edit="partyNews:${esc(x.id)}">编辑</button></td></tr>`)
    );
    el('partyOtherTable').innerHTML = otherRows.length ? table(['类型','日期','对象','主题','内容/成效','状态','操作'], otherRows) : '<div class="empty">暂无数据</div>';
  }

  function renderAssets() {
    const m = WB.metrics(state.data, A.effectiveToday());
    el('assetKpis').innerHTML = [
      kpi('资产总数', `${m.assetTotal}`, `资产价值 ${money(m.assetValue)}`),
      kpi('异常资产', `${m.assetAbnormal}`, `需检修或处置`, m.assetAbnormal ? 'warn' : 'good'),
      kpi('安全系统', `${m.securityTotal}`, `风险数 ${m.securityRisk}`),
      kpi('检查逾期', `${m.securityCheckOverdue}`, `按下次检查日期统计`, m.securityCheckOverdue ? 'bad' : 'good')
    ].join('');
    renderEntityTable('assets', 'assetTable', [
      { label:'资产编号', key:'code' },
      { label:'名称', key:'name' },
      { label:'类型', key:'type' },
      { label:'型号', key:'model' },
      { label:'位置', key:'location' },
      { label:'保管人', key:'owner' },
      { label:'状态', key:'status' },
      { label:'购置日期', key:'purchaseDate' },
      { label:'价值', value:x=>money(x.value) }
    ], 'assetSearch');
    renderEntityTable('securityRecords', 'securityTable', [
      { label:'系统名称', key:'systemName' },
      { label:'级别', key:'level' },
      { label:'负责人', key:'owner' },
      { label:'状态', key:'status' },
      { label:'最近检查', key:'lastCheckDate' },
      { label:'下次检查', key:'nextCheckDate' },
      { label:'风险数', key:'riskCount' },
      { label:'说明', key:'note' }
    ], 'securitySearch');
  }

  function renderContractPlans() {
    const plans = state.data.contractPlans || [];
    const totalPlan = PCM.sum(plans, p => PCM.sum(p.stages || [], s => s.planAmount));
    const totalPaid = PCM.sum(plans, p => PCM.sum(p.stages || [], s => s.paidAmount));
    const overdue = plans.filter(p => WB.contractPlanMetrics(p, state.data.contracts.find(c => c.id === p.contractId), A.effectiveToday()).overdueStages > 0).length;
    el('contractPlanKpis').innerHTML = [
      kpi('验收计划', `${plans.length}`, `一次性 + 阶段验收`),
      kpi('计划金额', money(totalPlan), `已入账 ${money(totalPaid)}`),
      kpi('未入账', money(totalPlan - totalPaid), `自动汇总阶段金额`, totalPlan - totalPaid > 0 ? 'warn' : 'good'),
      kpi('逾期阶段', `${overdue}`, `按计划验收日期统计`, overdue ? 'bad' : 'good')
    ].join('');
    const rows = plans.map(p => {
      const c = state.data.contracts.find(x => x.id === p.contractId);
      const st = WB.contractPlanMetrics(p, c, A.effectiveToday());
      return `<tr>
        <td>${esc(c ? c.contractNo + ' ' + c.name : '未关联')}</td>
        <td>${esc(p.mode)}</td>
        <td>${st.stageCount}</td>
        <td>${money(st.planAmount)}</td>
        <td>${money(st.paidAmount)}</td>
        <td>${money(st.unpaidAmount)}</td>
        <td>${st.overdueStages}</td>
        <td>${esc(p.note || '')}</td>
        <td><button class="btn small" data-edit="contractPlans:${esc(p.id)}">编辑</button></td>
      </tr>`;
    });
    el('contractPlanTable').innerHTML = rows.length ? table(['合同','验收模式','阶段数','计划金额','已入账','未入账','逾期阶段','备注','操作'], rows) : '<div class="empty">暂无验收计划</div>';
  }

  function renderImports() {
    const rows = (state.data.imports || []).map(x => `<tr><td>${esc(x.time || '-')}</td><td>${esc(x.fileName || '-')}</td><td>${esc(x.type || '-')}</td><td>${PCM.num(x.total)}</td><td>${PCM.num(x.success)}</td><td>${PCM.num(x.failed)}</td><td>${esc(x.operator || '-')}</td><td>${esc(x.note || '')}</td></tr>`);
    el('importTable').innerHTML = rows.length ? table(['时间','文件','类型','总数','成功','失败','操作人','说明'], rows) : '<div class="empty">暂无导入批次，可通过顶部“导入”或本页按钮导入 JSON 数据。</div>';
  }

  function applyRole() {
    const role = state.role || 'admin';
    document.querySelectorAll('#nav button').forEach(btn => {
      const view = btn.dataset.view;
      btn.style.display = ROLE_MENU[role].includes(view) ? '' : 'none';
    });
    document.querySelectorAll('[data-new]').forEach(btn => {
      const entity = btn.dataset.new;
      const allowed = ROLE_EDIT[role];
      const can = allowed === '*' || allowed.includes(entity);
      btn.disabled = !can;
      btn.title = can ? '' : `${ROLE_NAME[role]}无新增权限`;
    });
    document.querySelectorAll('[data-edit]').forEach(btn => {
      const entity = btn.dataset.edit.split(':')[0];
      const allowed = ROLE_EDIT[role];
      const can = allowed === '*' || allowed.includes(entity);
      btn.disabled = !can;
      btn.title = can ? '' : `${ROLE_NAME[role]}无编辑权限`;
    });
  }

  function renderNotifications() {
    const s = A.getSummary();
    const items = s.alerts.slice(0, 30).map(a => `<div class="notification-item ${a.level}"><strong>${esc(a.title)}</strong><span>${esc(a.target || '')}</span><p>${esc(a.detail || '')}</p></div>`);
    el('notificationList').innerHTML = items.join('') || '<div class="empty">暂无通知</div>';
    el('notificationCount').textContent = s.alerts.filter(a => a.level === 'high' || a.level === 'medium').length;
  }

  function searchAll(q) {
    if (!q) return [];
    const out = [];
    const add = (type, id, title, desc, view) => out.push({ type, id, title, desc, view });
    state.data.projects.filter(x => `${x.code} ${x.name} ${x.manager} ${x.owner}`.toLowerCase().includes(q)).forEach(x => add('项目', x.id, x.name, x.code, 'projects'));
    state.data.contracts.filter(x => `${x.contractNo} ${x.name} ${x.counterparty} ${x.owner}`.toLowerCase().includes(q)).forEach(x => add('合同', x.id, x.name, x.contractNo, 'contracts'));
    state.data.budgetItems.filter(x => `${x.code} ${x.name} ${x.category}`.toLowerCase().includes(q)).forEach(x => add('预算', x.id, x.name, x.code, 'budget'));
    state.data.milestones.filter(x => `${x.name} ${x.owner}`.toLowerCase().includes(q)).forEach(x => add('里程碑', x.id, x.name, x.baselineDate, 'milestones'));
    state.data.worklogs.filter(x => `${x.title} ${x.content} ${x.author}`.toLowerCase().includes(q)).forEach(x => add('工作日志', x.id, x.title, x.date, 'worklogs'));
    state.data.keyTasks.filter(x => `${x.title} ${x.owner} ${x.description}`.toLowerCase().includes(q)).forEach(x => add('重点任务', x.id, x.title, x.owner, 'keyTasks'));
    state.data.personnel.filter(x => `${x.employeeNo} ${x.name} ${x.position}`.toLowerCase().includes(q)).forEach(x => add('人员', x.id, x.name, x.position, 'talent'));
    state.data.assets.filter(x => `${x.code} ${x.name} ${x.location}`.toLowerCase().includes(q)).forEach(x => add('资产', x.id, x.name, x.location, 'assets'));
    return out.slice(0, 20);
  }

  function renderGlobalSearch() {
    const q = (el('globalSearch').value || '').toLowerCase();
    const results = searchAll(q);
    el('globalSearchResults').innerHTML = q ? results.map(r => `<button data-search-view="${r.view}" data-search-id="${esc(r.id)}"><span>${esc(r.type)}</span><strong>${esc(r.title)}</strong><small>${esc(r.desc || '')}</small></button>`).join('') : '';
    el('globalSearchResults').style.display = q ? 'block' : 'none';
  }

  function renderView(view) {
    if (['worklogs','keyTasks','talent','party','assets','contractPlans','imports'].includes(view)) {
      if (view === 'worklogs') renderWorklogs();
      if (view === 'keyTasks') renderKeyTasks();
      if (view === 'talent') renderTalent();
      if (view === 'party') renderParty();
      if (view === 'assets') renderAssets();
      if (view === 'contractPlans') renderContractPlans();
      if (view === 'imports') renderImports();
      applyRole();
      renderNotifications();
      return true;
    }
    if (view === 'dashboard' || view === 'alerts') {
      renderNotifications();
      applyRole();
    }
    return false;
  }

  function bind() {
    state.role = state.role || 'admin';
    el('roleSelect').value = state.role;
    el('roleSelect').addEventListener('change', e => {
      state.role = e.target.value;
      applyRole();
      renderNotifications();
      A.toast(`已切换为${ROLE_NAME[state.role]}视角`);
      if (!ROLE_MENU[state.role].includes(state.view)) A.switchView('dashboard');
    });
    ['worklogSearch','worklogProject'].forEach(id => el(id).addEventListener('input', renderWorklogs));
    ['keyTaskSearch','keyTaskProject','keyTaskStatus'].forEach(id => el(id).addEventListener('input', renderKeyTasks));
    ['talentSearch','trainingSearch','achievementSearch','awardSearch'].forEach(id => el(id).addEventListener('input', renderTalent));
    ['partySearch','partyStudySearch','partyMeetingSearch','partyMemberSearch','partyOtherSearch'].forEach(id => el(id).addEventListener('input', renderParty));
    ['assetSearch','securitySearch'].forEach(id => el(id).addEventListener('input', renderAssets));
    ['contractPlanSearch'].forEach(id => el(id).addEventListener('input', renderContractPlans));
    ['importSearch'].forEach(id => el(id).addEventListener('input', renderImports));
    el('globalSearch').addEventListener('input', renderGlobalSearch);
    el('globalSearch').addEventListener('focus', renderGlobalSearch);
    el('globalSearchResults').addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      A.switchView(btn.dataset.searchView);
      el('globalSearchResults').style.display = 'none';
      el('globalSearch').value = '';
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); el('globalSearch').focus(); }
      if (e.key === 'Escape') { el('globalSearchResults').style.display = 'none'; el('notificationDrawer').classList.remove('show'); }
    });
    el('btnNotifications').addEventListener('click', () => { el('notificationDrawer').classList.toggle('show'); renderNotifications(); });
    el('btnCloseNotifications').addEventListener('click', () => el('notificationDrawer').classList.remove('show'));
    el('btnImportCenter').addEventListener('click', () => el('btnImport').click());
    el('btnDownloadTemplate').addEventListener('click', () => {
      const template = {
        projects: [{ code:'', name:'', manager:'', owner:'', department:'', startDate:'', endDate:'', totalBudget:0, status:'立项', description:'' }],
        budgetItems: [{ projectId:'', code:'', name:'', category:'工程支出', plannedAmount:0, plannedDate:'', owner:'', note:'' }],
        contracts: [{ projectId:'', contractNo:'', name:'', counterparty:'', owner:'', contractType:'采购合同', signDate:'', startDate:'', endDate:'', amount:0, progressPercent:0, status:'执行中', note:'' }],
        milestones: [{ projectId:'', contractId:'', name:'', baselineDate:'', forecastDate:'', actualDate:'', owner:'', deliverable:'', note:'' }],
        fundRecords: [{ projectId:'', contractId:'', direction:'out', recordType:'plan', date:'', amount:0, note:'' }],
        worklogs: [{ projectId:'', date:'', title:'', content:'', progress:0, issue:'', nextPlan:'', author:'' }],
        keyTasks: [{ projectId:'', title:'', description:'', owner:'', priority:'中', status:'进行中', progress:0, startDate:'', endDate:'', feedback:'' }],
        personnel: [{ employeeNo:'', name:'', position:'', education:'', major:'', school:'', note:'' }],
        contractPlans: [{ contractId:'', mode:'阶段验收', stages:[{ name:'', ratio:0, planAmount:0, dueDate:'', acceptanceDate:'', acceptanceStatus:'未验收', invoiceStatus:'未开票', paymentStatus:'未入账', paidAmount:0, note:'' }], note:'' }]
      };
      const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '项目管控导入模板.json';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    applyRole();
    renderNotifications();
  }

  global.PCM_WORKBENCH_UI = { renderView, bind, applyRole, renderNotifications, renderGlobalSearch };
})(typeof window !== 'undefined' ? window : globalThis);
