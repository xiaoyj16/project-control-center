(function (global) {
  'use strict';
  global.PCM_SAMPLE_DATA = {
    settings: {
      orgName: '示范建设集团',
      currency: '元',
      displayUnit: 'wan',
      alertHorizonDays: 30
    },
    rules: null,
    projects: [
      { id: 'P001', code: 'PRJ-2026-001', name: '智能制造产线升级项目', owner: '张明', manager: '王强', department: '制造事业部', startDate: '2026-03-01', endDate: '2026-12-31', totalBudget: 12000000, status: '在建', description: '老产线自动化改造、设备采购与控制系统集成。' },
      { id: 'P002', code: 'PRJ-2026-002', name: '园区数字孪生平台项目', owner: '陈华', manager: '李敏', department: '数字化中心', startDate: '2026-06-01', endDate: '2027-05-31', totalBudget: 8500000, status: '在建', description: '园区BIM模型、物联平台和数据看板建设。' },
      { id: 'P003', code: 'PRJ-2026-003', name: '供应链协同系统项目', owner: '周涛', manager: '赵磊', department: '供应链部', startDate: '2026-09-01', endDate: '2027-03-31', totalBudget: 5200000, status: '执行中', description: '供应商门户、寻源比价与合同履约协同。' }
    ],
    budgetItems: [
      { id: 'B001', projectId: 'P001', code: 'B1.1', name: '设备采购', category: '资本性支出', plannedAmount: 6500000, plannedDate: '2026-05-31', owner: '采购部', note: '含进口关税与运输' },
      { id: 'B002', projectId: 'P001', code: 'B1.2', name: '安装施工', category: '工程支出', plannedAmount: 2800000, plannedDate: '2026-09-30', owner: '工程部', note: '分包与现场措施' },
      { id: 'B003', projectId: 'P001', code: 'B1.3', name: '控制系统集成', category: '服务支出', plannedAmount: 1800000, plannedDate: '2026-11-30', owner: '技术部', note: 'MES/PLC联调' },
      { id: 'B004', projectId: 'P001', code: 'B1.4', name: '培训与验收', category: '其他支出', plannedAmount: 400000, plannedDate: '2026-12-20', owner: '制造事业部', note: '操作培训和量产验收' },
      { id: 'B005', projectId: 'P002', code: 'B2.1', name: '平台软件许可', category: '无形资产', plannedAmount: 3200000, plannedDate: '2026-08-31', owner: '数字化中心', note: '平台底座许可' },
      { id: 'B006', projectId: 'P002', code: 'B2.2', name: '模型实施服务', category: '服务支出', plannedAmount: 2600000, plannedDate: '2027-01-31', owner: '数字化中心', note: 'BIM建模实施' },
      { id: 'B007', projectId: 'P002', code: 'B2.3', name: '物联接入设备', category: '资本性支出', plannedAmount: 2100000, plannedDate: '2027-03-31', owner: '工程部', note: '传感与网关' },
      { id: 'B008', projectId: 'P003', code: 'B3.1', name: '软件定制开发', category: '服务支出', plannedAmount: 3000000, plannedDate: '2027-01-31', owner: '供应链部', note: '核心模块定制' },
      { id: 'B009', projectId: 'P003', code: 'B3.2', name: '实施与推广', category: '服务支出', plannedAmount: 1200000, plannedDate: '2027-03-15', owner: '供应链部', note: '试点供应商推广' },
      { id: 'B010', projectId: 'P003', code: 'B3.3', name: '云资源与运维', category: '运营支出', plannedAmount: 700000, plannedDate: '2027-03-31', owner: 'IT部', note: '一年云资源' }
    ],
    contracts: [
      { id: 'C001', projectId: 'P001', contractNo: 'HT-2026-001', name: '高精度数控设备采购合同', counterparty: '华越装备有限公司', owner: '刘洋', contractType: '采购合同', signDate: '2026-03-18', startDate: '2026-04-01', endDate: '2026-12-20', amount: 6800000, progressPercent: 68, status: '执行中', note: '含两次到货与终验收' },
      { id: 'C002', projectId: 'P001', contractNo: 'HT-2026-002', name: '产线安装工程施工合同', counterparty: '宏基建工集团', owner: '孙倩', contractType: '施工合同', signDate: '2026-05-10', startDate: '2026-06-01', endDate: '2026-12-31', amount: 2750000, progressPercent: 55, status: '执行中', note: '按月计量支付' },
      { id: 'C003', projectId: 'P001', contractNo: 'HT-2026-003', name: '控制系统集成服务合同', counterparty: '智控科技有限公司', owner: '马骏', contractType: '服务合同', signDate: '2026-07-05', startDate: '2026-08-01', endDate: '2027-01-31', amount: 1950000, progressPercent: 35, status: '执行中', note: '按阶段交付源码和联调报告' },
      { id: 'C004', projectId: 'P002', contractNo: 'HT-2026-004', name: '数字孪生平台许可合同', counterparty: '云图软件股份公司', owner: '李敏', contractType: '采购合同', signDate: '2026-07-20', startDate: '2026-08-01', endDate: '2026-12-31', amount: 3180000, progressPercent: 72, status: '执行中', note: '许可+实施包' },
      { id: 'C005', projectId: 'P002', contractNo: 'HT-2026-005', name: 'BIM实施服务合同', counterparty: '数维工程咨询公司', owner: '赵雪', contractType: '服务合同', signDate: '2026-10-12', startDate: '2026-11-01', endDate: '2027-04-30', amount: 2450000, progressPercent: 25, status: '执行中', note: '分三阶段验收' },
      { id: 'C006', projectId: 'P003', contractNo: 'HT-2026-006', name: '供应链系统定制开发合同', counterparty: '联通软件技术有限公司', owner: '赵磊', contractType: '开发合同', signDate: '2026-09-08', startDate: '2026-10-01', endDate: '2027-02-28', amount: 3300000, progressPercent: 30, status: '执行中', note: '里程碑付款' }
    ],
    milestones: [
      { id: 'M001', projectId: 'P001', contractId: 'C001', name: '设备第一批到货', baselineDate: '2026-07-15', forecastDate: '2026-07-18', actualDate: '2026-07-20', owner: '采购部', deliverable: '到货验收单', note: '因清关延误' },
      { id: 'M002', projectId: 'P001', contractId: 'C002', name: '基础施工完成', baselineDate: '2026-09-30', forecastDate: '2026-10-18', actualDate: '2026-10-20', owner: '工程部', deliverable: '施工验收记录', note: '现场交叉作业影响' },
      { id: 'M003', projectId: 'P001', contractId: 'C003', name: '控制系统联调开始', baselineDate: '2026-11-20', forecastDate: '2026-12-28', actualDate: null, owner: '技术部', deliverable: '联调方案', note: '等待设备终验收' },
      { id: 'M004', projectId: 'P001', contractId: null, name: '量产验收', baselineDate: '2026-12-25', forecastDate: '2027-01-10', actualDate: null, owner: '制造事业部', deliverable: '验收报告', note: '关键交付节点' },
      { id: 'M005', projectId: 'P002', contractId: 'C004', name: '平台环境交付', baselineDate: '2026-10-31', forecastDate: '2026-11-02', actualDate: '2026-11-01', owner: '数字化中心', deliverable: '环境验收单', note: '' },
      { id: 'M006', projectId: 'P002', contractId: 'C005', name: '标准层模型试点', baselineDate: '2026-12-20', forecastDate: '2026-12-18', actualDate: null, owner: '数字化中心', deliverable: '模型评审记录', note: '' },
      { id: 'M007', projectId: 'P002', contractId: 'C005', name: '全园区模型完成', baselineDate: '2027-03-31', forecastDate: '2027-04-15', actualDate: null, owner: '数字化中心', deliverable: '模型交付包', note: '' },
      { id: 'M008', projectId: 'P003', contractId: 'C006', name: '需求规格确认', baselineDate: '2026-11-30', forecastDate: '2026-12-01', actualDate: '2026-11-28', owner: '供应链部', deliverable: '需求规格说明书', note: '' },
      { id: 'M009', projectId: 'P003', contractId: 'C006', name: '寻源模块上线试运行', baselineDate: '2026-12-30', forecastDate: '2027-01-08', actualDate: null, owner: '供应链部', deliverable: '试运行报告', note: '' }
    ],
    fundRecords: [
      { id: 'F001', projectId: 'P001', contractId: 'C001', direction: 'in', recordType: 'plan', date: '2026-04-10', amount: 3000000, note: '业主预付款计划' },
      { id: 'F002', projectId: 'P001', contractId: 'C001', direction: 'in', recordType: 'actual', date: '2026-04-12', amount: 3000000, note: '业主预付款到账' },
      { id: 'F003', projectId: 'P001', contractId: 'C001', direction: 'out', recordType: 'plan', date: '2026-05-30', amount: 2000000, note: '设备预付款' },
      { id: 'F004', projectId: 'P001', contractId: 'C001', direction: 'out', recordType: 'actual', date: '2026-06-02', amount: 2150000, note: '设备预付款' },
      { id: 'F005', projectId: 'P001', contractId: 'C001', direction: 'in', recordType: 'plan', date: '2026-09-20', amount: 3500000, note: '进度款计划' },
      { id: 'F006', projectId: 'P001', contractId: 'C001', direction: 'in', recordType: 'actual', date: '2026-10-10', amount: 2800000, note: '进度款实际到账' },
      { id: 'F007', projectId: 'P001', contractId: 'C002', direction: 'out', recordType: 'plan', date: '2026-08-31', amount: 900000, note: '施工进度款' },
      { id: 'F008', projectId: 'P001', contractId: 'C002', direction: 'out', recordType: 'actual', date: '2026-09-05', amount: 950000, note: '施工进度款' },
      { id: 'F009', projectId: 'P001', contractId: 'C003', direction: 'out', recordType: 'plan', date: '2026-11-30', amount: 700000, note: '集成服务阶段款' },
      { id: 'F010', projectId: 'P001', contractId: 'C003', direction: 'out', recordType: 'actual', date: '2026-12-05', amount: 760000, note: '集成服务阶段款' },
      { id: 'F011', projectId: 'P002', contractId: 'C004', direction: 'out', recordType: 'plan', date: '2026-08-31', amount: 1600000, note: '许可款' },
      { id: 'F012', projectId: 'P002', contractId: 'C004', direction: 'out', recordType: 'actual', date: '2026-09-02', amount: 1600000, note: '许可款支付' },
      { id: 'F013', projectId: 'P002', contractId: null, direction: 'in', recordType: 'plan', date: '2026-07-15', amount: 2000000, note: '集团拨款' },
      { id: 'F014', projectId: 'P002', contractId: null, direction: 'in', recordType: 'actual', date: '2026-07-18', amount: 2000000, note: '集团拨款到账' },
      { id: 'F015', projectId: 'P002', contractId: 'C005', direction: 'out', recordType: 'plan', date: '2026-12-15', amount: 735000, note: '服务首期款' },
      { id: 'F016', projectId: 'P003', contractId: 'C006', direction: 'out', recordType: 'plan', date: '2026-11-30', amount: 990000, note: '开发首期款' },
      { id: 'F017', projectId: 'P003', contractId: 'C006', direction: 'out', recordType: 'actual', date: '2026-12-08', amount: 990000, note: '开发首期款支付' },
      { id: 'F018', projectId: 'P003', contractId: null, direction: 'in', recordType: 'plan', date: '2026-12-20', amount: 1500000, note: '预算拨款计划' },
      { id: 'F019', projectId: null, contractId: null, direction: 'out', recordType: 'actual', date: '2026-12-10', amount: 120000, note: '临时采购，待关联项目' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

const globalScope = typeof window !== 'undefined' ? window : globalThis;
const workbench = globalScope.PCM_WORKBENCH || require('./workbench.js');
Object.assign(globalScope.PCM_SAMPLE_DATA, workbench.sample());





const processModule = globalScope.PCM_PROCESS || require('./process.js');
Object.assign(globalScope.PCM_SAMPLE_DATA, processModule.sample());
