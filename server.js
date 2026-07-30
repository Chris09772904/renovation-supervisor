/**
 * 装修进度监督系统 - 后端服务器
 * 管理员通过 /admin 定制项目，客户通过 /c/:projectId 查看进度
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'projects.json');

// 中间件
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ==================== 数据存储 ====================
function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return { projects: {} };
  }
}

function saveData(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function generateId() {
  return crypto.randomBytes(6).toString('hex');
}

// ==================== 施工任务图标库 ====================
const ICON_LIBRARY = [
  { icon: 'hammer', name: '拆除/锤击', category: '拆除' },
  { icon: 'fence', name: '围挡/栅栏', category: '围挡' },
  { icon: 'boom-gate', name: '围挡拆除', category: '围挡' },
  { icon: 'wall', name: '砌墙/墙体', category: '墙体' },
  { icon: 'brick-wall', name: '砖墙', category: '墙体' },
  { icon: 'flash', name: '水电/电工', category: '水电' },
  { icon: 'power-plug-outline', name: '机电/插座', category: '水电' },
  { icon: 'lightbulb', name: '灯具/照明', category: '水电' },
  { icon: 'switch', name: '开关', category: '水电' },
  { icon: 'pipe', name: '管道', category: '水电' },
  { icon: 'water-pump', name: '水泵/给水', category: '水电' },
  { icon: 'water-opacity', name: '防水工程', category: '防水' },
  { icon: 'ceiling-light', name: '吊顶/天花', category: '吊顶' },
  { icon: 'window-shutter', name: '吊顶封板', category: '吊顶' },
  { icon: 'grid', name: '贴砖/网格', category: '瓦工' },
  { icon: 'format-color-fill', name: '美缝/填缝', category: '瓦工' },
  { icon: 'format-paint', name: '油漆/滚涂', category: '油漆' },
  { icon: 'brush', name: '刷漆/涂刷', category: '油漆' },
  { icon: 'spray-bottle', name: '喷涂', category: '油漆' },
  { icon: 'fire-extinguisher', name: '消防', category: '消防' },
  { icon: 'door', name: '门/门窗', category: '安装' },
  { icon: 'window-open', name: '窗户', category: '安装' },
  { icon: 'sign-direction', name: '招牌/标识', category: '安装' },
  { icon: 'thermostat', name: '空调/温控', category: '安装' },
  { icon: 'air-conditioner', name: '空调安装', category: '安装' },
  { icon: 'trash-can-outline', name: '垃圾清运', category: '收尾' },
  { icon: 'broom', name: '保洁/清扫', category: '收尾' },
  { icon: 'vacuum', name: '吸尘/保洁', category: '收尾' },
  { icon: 'recycle', name: '回收/环保', category: '收尾' },
  { icon: 'wrench', name: '维修/工具', category: '其他' },
  { icon: 'saw-blade', name: '切割/锯', category: '其他' },
  { icon: 'ruler-square', name: '测量/放线', category: '其他' },
  { icon: 'tape-measure', name: '卷尺/量尺', category: '其他' },
  { icon: 'hard-hat', name: '安全/施工', category: '其他' },
  { icon: 'ladder', name: '梯子/登高', category: '其他' },
  { icon: 'bucket', name: '桶/容器', category: '其他' },
  { icon: 'lock', name: '门锁/安防', category: '其他' },
  { icon: 'key', name: '钥匙/交接', category: '其他' },
  { icon: 'leaf', name: '绿化/植物', category: '其他' }
];

// ==================== API 路由 ====================

// 获取图标库
app.get('/api/icons', (req, res) => {
  res.json(ICON_LIBRARY);
});

// 获取所有项目列表
app.get('/api/projects', (req, res) => {
  const data = loadData();
  const list = Object.values(data.projects).map(p => ({
    id: p.id,
    name: p.name,
    startDate: p.startDate,
    finishDate: p.finishDate,
    taskCount: (p.tasks || []).length,
    doneCount: (p.tasks || []).filter(t => t.done).length,
    updatedAt: p.updatedAt
  }));
  res.json(list);
});

// 获取单个项目
app.get('/api/project/:id', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  res.json(project);
});

// 创建项目
app.post('/api/project', (req, res) => {
  const data = loadData();
  const id = generateId();
  const project = {
    id,
    name: req.body.name || '新建项目',
    startDate: req.body.startDate || new Date().toISOString().slice(0, 10),
    finishDate: req.body.finishDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    pin: req.body.pin || '8888',
    tasks: req.body.tasks || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  data.projects[id] = project;
  saveData(data);
  res.json(project);
});

// 更新项目基本信息
app.put('/api/project/:id', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  if (req.body.name !== undefined) project.name = req.body.name;
  if (req.body.startDate !== undefined) project.startDate = req.body.startDate;
  if (req.body.finishDate !== undefined) project.finishDate = req.body.finishDate;
  if (req.body.pin !== undefined) project.pin = req.body.pin;
  if (req.body.tasks !== undefined) project.tasks = req.body.tasks;
  
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json(project);
});

// 删除项目
app.delete('/api/project/:id', (req, res) => {
  const data = loadData();
  if (!data.projects[req.params.id]) return res.status(404).json({ error: '项目不存在' });
  delete data.projects[req.params.id];
  saveData(data);
  res.json({ success: true });
});

// 添加任务
app.post('/api/project/:id/task', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  const task = {
    id: generateId(),
    name: req.body.name || '新任务',
    icon: req.body.icon || 'wrench',
    start: req.body.start || 1,
    dur: req.body.dur || 1,
    labor: req.body.labor || '1人',
    done: false,
    note: req.body.note || ''
  };
  project.tasks.push(task);
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json(task);
});

// 更新任务
app.put('/api/project/:id/task/:taskId', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  const task = project.tasks.find(t => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: '任务不存在' });
  
  if (req.body.name !== undefined) task.name = req.body.name;
  if (req.body.icon !== undefined) task.icon = req.body.icon;
  if (req.body.start !== undefined) task.start = req.body.start;
  if (req.body.dur !== undefined) task.dur = req.body.dur;
  if (req.body.labor !== undefined) task.labor = req.body.labor;
  if (req.body.done !== undefined) task.done = req.body.done;
  if (req.body.note !== undefined) task.note = req.body.note;
  
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json(task);
});

// 切换任务完成状态
app.post('/api/project/:id/task/:taskId/toggle', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  const task = project.tasks.find(t => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: '任务不存在' });
  
  task.done = !task.done;
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json(task);
});

// 删除任务
app.delete('/api/project/:id/task/:taskId', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  project.tasks = project.tasks.filter(t => t.id !== req.params.taskId);
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json({ success: true });
});

// 重新排序任务
app.put('/api/project/:id/reorder', (req, res) => {
  const data = loadData();
  const project = data.projects[req.params.id];
  if (!project) return res.status(404).json({ error: '项目不存在' });
  
  const taskMap = {};
  project.tasks.forEach(t => { taskMap[t.id] = t; });
  
  const newOrder = req.body.taskIds || [];
  project.tasks = newOrder.map(id => taskMap[id]).filter(Boolean);
  project.updatedAt = new Date().toISOString();
  saveData(data);
  res.json(project);
});

// ==================== 页面路由 ====================

// 管理后台
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// 客户监督页
app.get('/c/:projectId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'customer.html'));
});

// 根路径跳转到管理后台
app.get('/', (req, res) => {
  res.redirect('/admin');
});

// ==================== 启动 ====================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ╔══════════════════════════════════════╗`);
  console.log(`  ║   装修进度监督系统已启动              ║`);
  console.log(`  ╠══════════════════════════════════════╣`);
  console.log(`  ║   管理后台: http://localhost:${PORT}/admin`);
  console.log(`  ║   数据接口: http://localhost:${PORT}/api`);
  console.log(`  ╚══════════════════════════════════════╝\n`);
});
