(function (global) {
  'use strict';
  const A = global.PCM_APP;
  const PROCESS = global.PCM_PROCESS;
  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const pct = v => `${Math.max(0, Math.min(100, Math.round(v)))}%`;
  const state = () => A.state;

  const STATUS_META = {
    pending: { label: '未开始', cls: 'pending', color: '#e8edf5' },
    running: { label: '进行中', cls: 'running', color: '#1668ff' },
    risk: { label: '临期冲刺', cls: 'risk', color: '#f59f0b' },
    overdue: { label: '已逾期', cls: 'overdue', color: '#ef4444' },
    blocked: { label: '受阻', cls: 'overdue', color: '#b91c1c' },
    done: { label: '已完成', cls: 'done', color: '#10b981' },
    empty: { label: '无节点', cls: 'empty', color: '#f1f5f9' }
  };

  function kpi(label, value, foot, cls) {
    return `<div class="kpi ${cls || ''}"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="foot">${esc(foot || '')}</div></div>`;
  }

  function scopedData() {
    const s = state();
    if (!s.processProject) return s.data;
    const pid = s.processProject;
    return Object.assign({}, s.data, {
      projects: s.data.projects.filter(p => p.id === pid),
      milestones: s.data.milestones.filter(m => m.projectId === pid),
      processRecords: s.data.processRecords.filter(r => r.projectId === pid)
    });
  }

  function selectedProcessMetric() {
    const data = scopedData();
    const today = A.effectiveToday();
    return PROCESS.metrics(data, today);
  }

  function renderProcessKpis() {
    const m = selectedProcessMetric();
    const list = m.projectProcessMetrics;
    el('processKpis').innerHTML = [
      kpi('流程项目', `${m.processProjectTotal}`, `执行中 ${m.processRunning} / 完成 ${m.processCompleted}`),
      kpi('平均流程进度', pct(m.processAverageProgress), '按 16 个标准阶段折算', m.processAverageProgress >= 70 ? 'good' : 'warn'),
      kpi('逾期阶段', `${m.processOverdue}`, '按阶段计划日期自动识别', m.processOverdue ? 'bad' : 'good'),
      kpi('受阻阶段', `${m.processBlocked}`, '需要跨部门协调', m.processBlocked ? 'bad' : 'good')
    ].join('');
  }

  function renderProcessFlow() {
    const m = selectedProcessMetric();
    const expand = !!state().processExpand;
    const rows = [];
    m.projectProcessMetrics.forEach(pm => {
      const stages = pm.stages.filter(stage => {
        const status = el('processStatus') ? el('processStatus').value : '';
        return !status || stage.result.code === status;
      });
      if (!stages.length) return;
      rows.push(`<div class="process-project-row">
        <div class="process-project-head">
          <div>
            <strong>${esc(pm.projectName)}</strong>
            <small>项目经理：${esc(pm.manager || '-')} · 当前阶段：${esc(pm.currentStage)} · 综合进度 ${pct(pm.progress)}</small>
          </div>
          <div class="process-progress"><span style="width:${pm.progress}%"></span></div>
          <div class="process-tags">
            <span class="badge ${pm.overdue ? 'bad' : 'good'}">逾期 ${pm.overdue}</span>
            <span class="badge ${pm.blocked ? 'bad' : 'neutral'}">受阻 ${pm.blocked}</span>
            <span class="badge good">完成 ${pm.completed}/${pm.stages.length}</span>
          </div>
        </div>
        <div class="flow-lane ${expand ? 'expanded' : ''}">
          ${stages.map(stage => `
            <div class="flow-node ${STATUS_META[stage.result.code].cls}" data-stage="${esc(stage.code)}">
              <div class="flow-node-order">${stage.order}</div>
              <div class="flow-node-name" title="${esc(stage.name)}">${esc(stage.name)}</div>
              <div class="flow-node-phase">${esc(stage.phase)}</div>
              <div class="flow-node-owner">${esc(stage.owner)}</div>
              <div class="flow-node-progress"><span style="width:${stage.progress}%"></span></div>
              <div class="flow-node-meta">
                <span>${STATUS_META[stage.result.code].label}</span>
                <span>${stage.dueDate ? esc(stage.dueDate) : '日期未定'}</span>
              </div>
              <div class="flow-node-deliverable" title="${esc(stage.deliverable)}">${esc(stage.deliverable)}</div>
              ${stage.milestone ? '<div class="flow-milestone-mark">关键节点</div>' : ''}
            </div>
          `).join('<div class="flow-arrow">→</div>')}
        </div>
        ${expand ? `<div class="process-stage-list">${stages.map(stage => `
          <div class="process-stage-row ${STATUS_META[stage.result.code].cls}">
            <div class="stage-index">${stage.order}</div>
            <div><strong>${esc(stage.name)}</strong><small>${esc(stage.phase)} · ${esc(stage.owner)}</small></div>
            <div>${STATUS_META[stage.result.code].label}</div>
            <div>${pct(stage.progress)}</div>
            <div>${esc(stage.startDate || '-')}</div>
            <div>${esc(stage.dueDate || '-')}</div>
            <div>${esc(stage.actualDate || '-')}</div>
            <div title="${esc(stage.deliverable || '')}">${esc(stage.deliverable || '-')}</div>
            <button class="btn small" data-edit="processRecords:${esc('PR-' + pm.projectId + '-' + stage.code)}">维护</button>
          </div>
        `).join('')}</div>` : ''}
      </div>`);
    });
    el('processFlow').innerHTML = rows.join('') || '<div class="empty">当前筛选无流程数据</div>';
  }

  function renderProcessTable() {
    const data = scopedData();
    const today = A.effectiveToday();
    const q = (el('processSearch').value || '').toLowerCase();
    const records = (data.processRecords || []).filter(x => !q || `${x.stageCode} ${x.status} ${x.owner} ${x.note}`.toLowerCase().includes(q));
    const stageMap = new Map(PROCESS.PROCESS_STAGES.map(s => [s.code, s]));
    const rows = records.map(r => {
      const stage = stageMap.get(r.stageCode) || {};
      const st = PROCESS.statusOf(r, today);
      return `<tr>
        <td>${esc(A.projectName(r.projectId))}</td>
        <td><strong>${esc(stage.name || r.stageCode)}</strong></td>
        <td>${esc(stage.phase || '-')}</td>
        <td>${esc(r.owner || stage.owner || '-')}</td>
        <td><span class="badge ${st.code === 'done' ? 'good' : st.code === 'overdue' ? 'bad' : st.code === 'risk' ? 'warn' : 'neutral'}">${st.label}</span></td>
        <td>${pct(r.progress)}</td>
        <td>${esc(r.startDate || '-')}</td><td>${esc(r.dueDate || '-')}</td><td>${esc(r.actualDate || '-')}</td>
        <td title="${esc(r.note || '')}">${esc(r.note || '-')}</td>
        <td><button class="btn small" data-edit="processRecords:${esc(r.id)}">编辑</button></td>
      </tr>`;
    }).join('');
    el('processTable').innerHTML = rows ? `<table><thead><tr><th>项目</th><th>流程阶段</th><th>流程域</th><th>责任方</th><th>状态</th><th>进度</th><th>开始</th><th>计划</th><th>实际</th><th>备注</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无流程记录</div>';
  }

  function renderMilestoneOverview() {
    const data = state().data;
    const today = A.effectiveToday();
    const comparison = PROCESS.milestoneComparison(data, today);
    const sort = el('milestoneSort').value;
    const mode = el('milestoneMode').value;
    const rows = comparison.rows.slice().sort((a, b) => {
      if (sort === 'progress') return a.processProgress - b.processProgress;
      if (sort === 'name') return a.project.name.localeCompare(b.project.name, 'zh-CN');
      return b.maxDelay - a.maxDelay || a.processProgress - b.processProgress;
    });
    const totalOverdue = comparison.rows.reduce((sum, r) => sum + r.delayed, 0);
    const totalRisk = comparison.rows.reduce((sum, r) => sum + r.risk, 0);
    el('milestoneOverviewKpis').innerHTML = [
      kpi('对比项目', `${comparison.rows.length}`, `流程均值 ${pct(comparison.averageProgress)}`),
      kpi('逾期节点', `${totalOverdue}`, '跨项目汇总', totalOverdue ? 'bad' : 'good'),
      kpi('风险节点', `${totalRisk}`, '预测延期或临期', totalRisk ? 'warn' : 'good'),
      kpi('平均里程碑完成率', `${pct(Math.round(comparison.rows.reduce((sum, r) => sum + r.completion, 0) / (comparison.rows.length || 1)))}`, `节点总数 ${comparison.rows.reduce((sum, r) => sum + r.total, 0)}`)
    ].join('');

    const matrixRows = rows.map(row => `<div class="matrix-row">
      <div class="matrix-project">
        <strong>${esc(row.project.name)}</strong>
        <small>${esc(row.manager || '-')} · ${esc(row.currentStage)}</small>
      </div>
      ${row.cells.map(cell => {
        const value = mode === 'maxdelay' ? (cell.maxDelay ? `${cell.maxDelay}天` : '-') : (cell.items.length || '-');
        return `<div class="matrix-cell ${cell.status}" title="${esc(cell.items.map(m => m.name).join('、'))}">${value}</div>`;
      }).join('')}
      <div class="matrix-summary">
        <span class="badge ${row.progressGap < -10 ? 'bad' : row.progressGap >= 0 ? 'good' : 'warn'}">${row.processProgress}%</span>
        <small>${row.progressGap >= 0 ? '+' : ''}${row.progressGap}%</small>
      </div>
    </div>`).join('');
    el('milestoneMatrix').innerHTML = `<div class="matrix-header">
      <div class="matrix-project">项目 / 流程差异</div>
      ${comparison.phases.map(phase => `<div class="matrix-phase">${esc(phase)}</div>`).join('')}
      <div class="matrix-summary">流程进度</div>
    </div><div class="matrix-body">${matrixRows}</div>`;

    const width = 880, rowH = 38, height = Math.max(160, rows.length * rowH + 22);
    let svg = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">`;
    rows.forEach((row, i) => {
      const y = 10 + i * rowH, w = Math.max(2, 220 * row.processProgress / 100);
      const color = row.progressGap < -10 ? '#ef4444' : row.progressGap >= 0 ? '#10b981' : '#f59f0b';
      svg += `<text x="0" y="${y + 13}" font-size="11" fill="#475467">${esc(row.project.name.slice(0, 10))}</text>`;
      svg += `<rect x="118" y="${y}" width="220" height="15" rx="8" fill="#eef2f6" />`;
      svg += `<rect x="118" y="${y}" width="${w.toFixed(1)}" height="15" rx="8" fill="${color}"><title>${esc(row.project.name)} 流程进度 ${row.processProgress}%</title></rect>`;
      svg += `<line x1="${118 + 220 * comparison.averageProgress / 100}" y1="${y - 4}" x2="${118 + 220 * comparison.averageProgress / 100}" y2="${y + 19}" stroke="#64748b" stroke-dasharray="3 2" />`;
      svg += `<text x="348" y="${y + 13}" font-size="11" text-anchor="end" fill="#101828" font-weight="800">${row.processProgress}%</text>`;
    });
    svg += '</svg>';
    el('milestoneProgressChart').innerHTML = svg + '<div class="legend"><span><i style="background:#10b981"></i>达到均值</span><span><i style="background:#f59f0b"></i>轻度落后</span><span><i style="background:#ef4444"></i>显著落后</span><span><i style="background:#64748b"></i>均值参考线</span></div>';

    const details = [];
    comparison.rows.forEach(row => row.milestones.forEach(m => {
      if (m.statusInfo.code === 'overdue' || m.statusInfo.code === 'risk') details.push({ row, m });
    }));
    details.sort((a, b) => (b.m.statusInfo.delay || 0) - (a.m.statusInfo.delay || 0));
    el('milestoneDetailTable').innerHTML = details.length ? `<table><thead><tr><th>项目</th><th>流程域</th><th>关键节点</th><th>状态</th><th>基准</th><th>预测</th><th>实际</th><th>延误</th></tr></thead><tbody>${details.map(({ row, m }) => `<tr>
      <td>${esc(row.project.name)}</td><td>${esc(m.phase)}</td><td><strong>${esc(m.name)}</strong></td>
      <td><span class="badge ${m.statusInfo.code === 'overdue' ? 'bad' : 'warn'}">${m.statusInfo.label}</span></td>
      <td>${esc(m.baselineDate || '-')}</td><td>${esc(m.forecastDate || '-')}</td><td>${esc(m.actualDate || '-')}</td>
      <td>${m.statusInfo.delay ? `<span class="badge bad">${m.statusInfo.delay} 天</span>` : '-'}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">暂无逾期或风险节点</div>';
  }

  function renderView(view) {
    if (view === 'process') { renderProcessKpis(); renderProcessFlow(); renderProcessTable(); return true; }
    if (view === 'milestoneOverview') { renderMilestoneOverview(); return true; }
    return false;
  }

  function bind() {
    const s = state();
    el('processProject').addEventListener('change', e => { s.processProject = e.target.value; renderView('process'); });
    el('processStatus').addEventListener('change', renderProcessFlow);
    el('processSearch').addEventListener('input', renderProcessTable);
    el('btnProcessExpand').addEventListener('click', () => {
      s.processExpand = !s.processExpand;
      el('btnProcessExpand').textContent = s.processExpand ? '收起阶段明细' : '展开全部阶段';
      renderProcessFlow();
    });
    el('milestoneSort').addEventListener('change', renderMilestoneOverview);
    el('milestoneMode').addEventListener('change', renderMilestoneOverview);
    el('btnMilestoneDrill').addEventListener('click', () => {
      A.switchView('process');
      A.toast('已进入流程管控，可按项目查看阶段执行');
    });
  }

  global.PCM_PROCESS_UI = { renderView, bind };
  document.addEventListener('DOMContentLoaded', bind);
})(typeof window !== 'undefined' ? window : globalThis);
