const http = require('http');
const crypto = require('crypto');

console.log('🚀 启动企业管理系统（验证版）...');

let db = {
  users: [
    { id: 1, username: 'admin', name: '管理员', role: 'admin', status: 'active', password: 'admin123' },
    { id: 2, username: 'user1', name: '张三', role: 'user', status: 'active', password: 'password' }
  ],
  products: [
    { id: 1, name: '笔记本电脑', price: 5999, category: '电子产品', stock: 50 },
    { id: 2, name: '智能手机', price: 2999, category: '电子产品', stock: 100 }
  ],
  orders: [
    { id: 1, orderNo: 'ORD001', customer: '张三', product: '笔记本电脑', amount: 5999, status: 'completed' }
  ],
  purchases: [
    { id: 1, productName: '芯片组', category: '电子元器件', supplier: '中芯国际', quantity: 1000, unitPrice: 25.5, totalAmount: 25500, purchaser: '采购员A', status: '已完成', orderDate: '2026-04-20', remark: '' },
    { id: 2, productName: '包装材料', category: '包材', supplier: '包装厂', quantity: 5000, unitPrice: 1.2, totalAmount: 6000, purchaser: '采购员B', status: '待审批', orderDate: '2026-04-22', remark: '加急' }
  ],
  dicts: [
    { id: 1, type: 'product_category', key: 'electronics', value: '电子产品', sort: 1, status: 'active' },
    { id: 2, type: 'product_category', key: 'packaging', value: '包材', sort: 2, status: 'active' },
    { id: 3, type: 'product_category', key: 'components', value: '电子元器件', sort: 3, status: 'active' },
    { id: 4, type: 'order_status', key: 'pending', value: '待审批', sort: 1, status: 'active' },
    { id: 5, type: 'order_status', key: 'processing', value: '进行中', sort: 2, status: 'active' },
    { id: 6, type: 'order_status', key: 'completed', value: '已完成', sort: 3, status: 'active' },
    { id: 7, type: 'order_status', key: 'cancelled', value: '已取消', sort: 4, status: 'active' },
    { id: 8, type: 'purchase_status', key: 'pending', value: '待审批', sort: 1, status: 'active' },
    { id: 9, type: 'purchase_status', key: 'processing', value: '进行中', sort: 2, status: 'active' },
    { id: 10, type: 'purchase_status', key: 'completed', value: '已完成', sort: 3, status: 'active' },
    { id: 11, type: 'purchase_status', key: 'cancelled', value: '已取消', sort: 4, status: 'active' }
  ]
};

let nextUserId = 3, nextProductId = 3, nextOrderId = 2, nextPurchaseId = 3, nextDictId = 12;
let sessions = {};

function genSid() { return crypto.randomBytes(16).toString('hex'); }
function parseCookies(req) {
  const h = req.headers.cookie;
  if (!h) return {};
  const r = {};
  h.split(';').forEach(c => {
    const p = c.trim().split('=');
    if (p.length >= 2) r[p[0]] = p.slice(1).join('=');
  });
  return r;
}
function getUser(req) {
  const cookies = parseCookies(req);
  const sid = cookies.session_id;
  if (sid && sessions[sid] && Date.now() - sessions[sid].createdAt < 2*60*60*1000) {
    return db.users.find(u => u.id === sessions[sid].userId);
  }
  return null;
}
function requireAuth(req, res) {
  const user = getUser(req);
  if (!user) { res.writeHead(401, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ success: false, message: '未登录' })); return null; }
  return user;
}
function getBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => { try { resolve(JSON.parse(body)); } catch(e) { resolve({}); } });
  });
}
function json(res, code, data) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); }

// API 服务器
function startApiServer() {
  const s = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    const p = u.pathname, m = req.method;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (m === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    if (p === '/api/login' && m === 'POST') {
      const body = await getBody(req);
      const user = db.users.find(u => u.username === body.username && u.password === body.password);
      if (user) {
        const sid = genSid();
        sessions[sid] = { userId: user.id, createdAt: Date.now() };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': 'session_id=' + sid + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=7200' });
        json(res, 200, { success: true, data: { username: user.username, role: user.role, name: user.name } });
      } else json(res, 401, { success: false, message: '用户名或密码错误' });
      return;
    }
    if (p === '/api/logout' && m === 'POST') {
      const cookies = parseCookies(req);
      if (cookies.session_id) delete sessions[cookies.session_id];
      res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': 'session_id=; Path=/; HttpOnly; Max-Age=0' });
      json(res, 200, { success: true });
      return;
    }
    const user = requireAuth(req, res);
    if (!user) return;

    // Purchase CRUD
    if (p === '/api/purchases' && m === 'GET') { json(res, 200, { success: true, data: db.purchases }); return; }
    if (p === '/api/purchases' && m === 'POST') {
      const b = await getBody(req);
      b.id = nextPurchaseId++; b.totalAmount = Math.round((parseFloat(b.quantity)||0) * (parseFloat(b.unitPrice)||0) * 100) / 100;
      db.purchases.push(b);
      json(res, 201, { success: true, data: b, message: '采购记录创建成功' });
      return;
    }
    if (p.startsWith('/api/purchases/') && m === 'GET') { const id = parseInt(p.split('/')[3]); const x = db.purchases.find(x => x.id === id); if (x) json(res, 200, { success: true, data: x }); else json(res, 404, { success: false, message: '记录不存在' }); return; }
    if (p.startsWith('/api/purchases/') && m === 'PUT') {
      const id = parseInt(p.split('/')[3]);
      const b = await getBody(req);
      const idx = db.purchases.findIndex(x => x.id === id);
      if (idx !== -1) {
        b.totalAmount = Math.round((parseFloat(b.quantity)||0) * (parseFloat(b.unitPrice)||0) * 100) / 100;
        db.purchases[idx] = { ...db.purchases[idx], ...b };
        json(res, 200, { success: true, data: db.purchases[idx], message: '采购记录更新成功' });
      } else json(res, 404, { success: false, message: '记录不存在' });
      return;
    }
    if (p.startsWith('/api/purchases/') && m === 'DELETE') {
      const id = parseInt(p.split('/')[3]);
      const idx = db.purchases.findIndex(x => x.id === id);
      if (idx !== -1) { db.purchases.splice(idx, 1); json(res, 200, { success: true, message: '采购记录删除成功' }); }
      else json(res, 404, { success: false, message: '记录不存在' });
      return;
    }

    // Users CRUD
    if (p === '/api/users' && m === 'GET') { json(res, 200, { success: true, data: db.users.map(({password,...x})=>x) }); return; }
    if (p === '/api/users' && m === 'POST') {
      const b = await getBody(req); b.id = nextUserId++; db.users.push(b);
      json(res, 201, { success: true, data: b, message: '用户创建成功' }); return;
    }
    if (p.startsWith('/api/users/') && m === 'GET') { const id = parseInt(p.split('/')[3]); const x = db.users.find(x => x.id === id); if (x) { const {password,...u}=x; json(res, 200, { success: true, data: u }); } else json(res, 404, { success: false, message: '用户不存在' }); return; }
    if (p.startsWith('/api/users/') && m === 'PUT') {
      const id = parseInt(p.split('/')[3]), b = await getBody(req), idx = db.users.findIndex(x => x.id === id);
      if (idx !== -1) { db.users[idx] = { ...db.users[idx], ...b }; json(res, 200, { success: true, data: db.users[idx], message: '用户更新成功' }); }
      else json(res, 404, { success: false, message: '用户不存在' });
      return;
    }
    if (p.startsWith('/api/users/') && m === 'DELETE') {
      const id = parseInt(p.split('/')[3]), idx = db.users.findIndex(x => x.id === id);
      if (idx !== -1) { db.users.splice(idx, 1); json(res, 200, { success: true, message: '用户删除成功' }); }
      else json(res, 404, { success: false, message: '用户不存在' });
      return;
    }

    // Products CRUD
    if (p === '/api/products' && m === 'GET') { json(res, 200, { success: true, data: db.products }); return; }
    if (p === '/api/products' && m === 'POST') {
      const b = await getBody(req); b.id = nextProductId++; db.products.push(b);
      json(res, 201, { success: true, data: b, message: '产品创建成功' }); return;
    }
    if (p.startsWith('/api/products/') && m === 'GET') { const id = parseInt(p.split('/')[3]); const x = db.products.find(x => x.id === id); if (x) json(res, 200, { success: true, data: x }); else json(res, 404, { success: false, message: '产品不存在' }); return; }
    if (p.startsWith('/api/products/') && m === 'PUT') {
      const id = parseInt(p.split('/')[3]), b = await getBody(req), idx = db.products.findIndex(x => x.id === id);
      if (idx !== -1) { db.products[idx] = { ...db.products[idx], ...b }; json(res, 200, { success: true, data: db.products[idx], message: '产品更新成功' }); }
      else json(res, 404, { success: false, message: '产品不存在' });
      return;
    }
    if (p.startsWith('/api/products/') && m === 'DELETE') {
      const id = parseInt(p.split('/')[3]), idx = db.products.findIndex(x => x.id === id);
      if (idx !== -1) { db.products.splice(idx, 1); json(res, 200, { success: true, message: '产品删除成功' }); }
      else json(res, 404, { success: false, message: '产品不存在' });
      return;
    }

    // Orders CRUD
    if (p === '/api/orders' && m === 'GET') { json(res, 200, { success: true, data: db.orders }); return; }
    if (p === '/api/orders' && m === 'POST') {
      const b = await getBody(req); b.id = nextOrderId++; b.orderNo = 'ORD' + String(b.id).padStart(3, '0'); db.orders.push(b);
      json(res, 201, { success: true, data: b, message: '订单创建成功' }); return;
    }
    if (p.startsWith('/api/orders/') && m === 'GET') { const id = parseInt(p.split('/')[3]); const x = db.orders.find(x => x.id === id); if (x) json(res, 200, { success: true, data: x }); else json(res, 404, { success: false, message: '订单不存在' }); return; }
    if (p.startsWith('/api/orders/') && m === 'PUT') {
      const id = parseInt(p.split('/')[3]), b = await getBody(req), idx = db.orders.findIndex(x => x.id === id);
      if (idx !== -1) { db.orders[idx] = { ...db.orders[idx], ...b }; json(res, 200, { success: true, data: db.orders[idx], message: '订单更新成功' }); }
      else json(res, 404, { success: false, message: '订单不存在' });
      return;
    }
    if (p.startsWith('/api/orders/') && m === 'DELETE') {
      const id = parseInt(p.split('/')[3]), idx = db.orders.findIndex(x => x.id === id);
      if (idx !== -1) { db.orders.splice(idx, 1); json(res, 200, { success: true, message: '订单删除成功' }); }
      else json(res, 404, { success: false, message: '订单不存在' });
      return;
    }

    // Dicts CRUD
    if (p === '/api/dicts' && m === 'GET') { json(res, 200, { success: true, data: db.dicts }); return; }
    if (p === '/api/dicts' && m === 'POST') {
      const b = await getBody(req); b.id = nextDictId++; db.dicts.push(b);
      json(res, 201, { success: true, data: b, message: '字典创建成功' }); return;
    }
    if (p.startsWith('/api/dicts/') && m === 'GET') { const id = parseInt(p.split('/')[3]); const x = db.dicts.find(x => x.id === id); if (x) json(res, 200, { success: true, data: x }); else json(res, 404, { success: false, message: '字典不存在' }); return; }
    if (p.startsWith('/api/dicts/') && m === 'PUT') {
      const id = parseInt(p.split('/')[3]), b = await getBody(req), idx = db.dicts.findIndex(x => x.id === id);
      if (idx !== -1) { db.dicts[idx] = { ...db.dicts[idx], ...b }; json(res, 200, { success: true, data: db.dicts[idx], message: '字典更新成功' }); }
      else json(res, 404, { success: false, message: '字典不存在' });
      return;
    }
    if (p.startsWith('/api/dicts/') && m === 'DELETE') {
      const id = parseInt(p.split('/')[3]), idx = db.dicts.findIndex(x => x.id === id);
      if (idx !== -1) { db.dicts.splice(idx, 1); json(res, 200, { success: true, message: '字典删除成功' }); }
      else json(res, 404, { success: false, message: '字典不存在' });
      return;
    }

    // Dashboard
    if (p === '/api/dashboard') {
      json(res, 200, { success: true, data: {
        users: db.users.length, products: db.products.length, orders: db.orders.length,
        purchases: db.purchases.length, dicts: db.dicts.length,
        totalPurchaseAmount: db.purchases.reduce((s, x) => s + x.totalAmount, 0),
        totalRevenue: db.orders.reduce((s, x) => s + x.amount, 0)
      }});
      return;
    }
    if (p === '/api/health') { json(res, 200, { status: 'healthy', timestamp: new Date().toISOString() }); return; }
    json(res, 200, { message: '企业管理系统 API', version: '1.0.0' });
  });
  s.listen(3003, () => console.log('✅ API: http://localhost:3003'));
  return s;
}

function startAdminServer() {
  const loginHtml = require('./login-html.js');
  const adminHtml = require('./admin-html.js');
  const s = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost');
    const p = u.pathname;
    if (p.startsWith('/api/')) {
      const opts = { hostname: '127.0.0.1', port: 3003, path: req.url, method: req.method, headers: { ...req.headers, host: '127.0.0.1:3003' } };
      const pr = http.request(opts, prRes => { res.writeHead(prRes.statusCode, prRes.headers); prRes.pipe(res); });
      pr.on('error', () => { res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ success: false, message: 'API服务不可用' })); });
      req.pipe(pr);
      return;
    }
    if (p === '/login' && req.method === 'POST') {
      let body = '';
      req.on('data', c => body += c);
      req.on('end', () => {
        const params = new URLSearchParams(body);
        const user = db.users.find(u => u.username === params.get('username') && u.password === params.get('password'));
        if (user) {
          const sid = genSid();
          sessions[sid] = { userId: user.id, createdAt: Date.now() };
          res.writeHead(302, { 'Location': '/', 'Set-Cookie': 'session_id=' + sid + '; Path=/; HttpOnly; SameSite=Lax' });
          res.end();
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(loginHtml());
        }
      });
      return;
    }
    if (p === '/logout' && req.method === 'POST') {
      const cookies = parseCookies(req);
      if (cookies.session_id) delete sessions[cookies.session_id];
      res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': 'session_id=; Path=/; HttpOnly; Max-Age=0' });
      res.end(JSON.stringify({ success: true }));
      return;
    }
    if (p === '/' || p === '/index.html') {
      const user = getUser(req);
      if (!user) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(loginHtml()); return; }
      let adminPage = adminHtml(user);
      adminPage = adminPage.replace('"+n.charAt(0)+"', user.name.charAt(0));
      adminPage = adminPage.replace('"+n+"', user.name);
      adminPage = adminPage.replace('"+r+"', user.role === 'admin' ? '管理员' : '用户');
      adminPage = adminPage.replace('"+css+"', ":root{--p:#4f46e5;--pd:#3730a3;--sb:#1e1b4b;--sw:260px;--br:12px}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;background:#f0f2f5;color:#1f2937}.al{display:flex;min-height:100vh}.sb{width:var(--sw);background:var(--sb);color:#e0e7ff;display:flex;flex-direction:column;position:fixed;top:0;left:0;bottom:0;z-index:1000;transition:.3s}.sbd{padding:20px;border-bottom:1px solid rgba(255,255,255,.08)}.sbd h4{margin:0;font-weight:700;font-size:19px;color:#fff}.sbd small{color:#a5b4fc;font-size:11px}.sbu{padding:14px 20px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:10px}.sbu .av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--p),#a78bfa);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:13px;flex-shrink:0}.sbu .nm{font-size:14px;font-weight:600;color:#fff}.sbu .rl{font-size:11px;color:#a5b4fc}.snv{flex:1;padding:10px;overflow-y:auto}.snv .ni{display:flex;align-items:center;gap:12px;padding:10px 12px;margin:2px 0;border-radius:10px;color:#c7d2fe;text-decoration:none;font-size:14px;cursor:pointer;transition:all .2s}.snv .ni:hover{background:rgba(255,255,255,.08);color:#fff}.snv .ni.act{background:rgba(79,70,229,.5);color:#fff;font-weight:500}.snv .ni .ic{width:22px;text-align:center;font-size:16px}.sft{padding:10px 20px 18px;border-top:1px solid rgba(255,255,255,.08)}.lob{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;color:#fca5a5;font-size:13px;cursor:pointer;border:none;background:none;width:100%}.sbt{display:none;position:fixed;top:12px;left:12px;z-index:1100;background:var(--sb);border:none;color:#fff;width:40px;height:40px;border-radius:10px;cursor:pointer;font-size:18px;align-items:center;justify-content:center}.sbo{display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.3);z-index:999}.mc{flex:1;margin-left:var(--sw);padding:24px;min-height:100vh}.ph{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:12px}.ph h3{margin:0;font-size:22px;font-weight:700;color:#111827}.ph .sb2{display:inline-flex;align-items:center;gap:6px;background:#ecfdf5;color:#059669;padding:6px 14px;border-radius:20px;font-size:13px;font-weight:500}.sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;margin-bottom:24px}.sc{background:#fff;border-radius:var(--br);padding:20px;box-shadow:0 1px 3px rgba(0,0,0,.08);position:relative;overflow:hidden}.sc .si{position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px}.sc .si.b{background:#eff6ff;color:#3b82f6}.sc .si.g{background:#ecfdf5;color:#10b981}.sc .si.p{background:#f5f3ff;color:#8b5cf6}.sc .si.c{background:#ecfeff;color:#06b6d4}.sc .sn{font-size:26px;font-weight:800;color:#111827;margin-bottom:4px}.sc .sl{font-size:14px;color:#6b7280}.sg2{display:grid;gap:16px;grid-template-columns:1fr}.dc{background:#fff;border-radius:var(--br);box-shadow:0 1px 3px rgba(0,0,0,.08)}.dc .ch{padding:14px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #f3f4f6}.dc .ch h5{margin:0;font-size:15px;font-weight:600}.sr{display:flex;gap:6px;padding:8px 16px;align-items:center;border-bottom:1px solid #f3f4f6}.sr select{padding:5px 8px;border:1.5px solid #d1d5db;border-radius:6px;font-size:12px;background:#fff;color:#374151;min-width:80px}.sr input{flex:1;padding:5px 10px;border:1.5px solid #d1d5db;border-radius:6px;font-size:12px;background:#fff;color:#374151;min-width:60px}.sr input:focus,.sr select:focus{outline:none;border-color:var(--p);box-shadow:0 0 0 2px rgba(79,70,229,.1)}.sq{display:inline-flex;align-items:center;gap:4px;padding:5px 12px;background:var(--p);color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}.tb{width:100%;border-collapse:collapse;font-size:13px}.tb th{background:#f9fafb;padding:8px 10px;text-align:left;font-weight:600;color:#374151;font-size:11px;text-transform:uppercase;letter-spacing:.5px;border-bottom:1px solid #e5e7eb}.tb td{padding:8px 10px;border-bottom:1px solid #f3f4f6;vertical-align:middle}.ac{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ba{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;background:var(--p);color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}.be{padding:4px 10px;border:1px solid #d1d5db;background:#fff;color:#374151;border-radius:6px;font-size:11px;cursor:pointer}.bd{padding:4px 10px;border:1px solid #fecaca;background:#fff;color:#ef4444;border-radius:6px;font-size:11px;cursor:pointer}.bs{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:500}.bs.act,.bs.ok{background:#ecfdf5;color:#059669}.bs.ina,.bs.pen{background:#fef3c7;color:#d97706}.bs.can{background:#fef2f2;color:#ef4444}.br{display:inline-block;padding:2px 6px;border-radius:4px;font-size:11px}.br.ad{background:#f5f3ff;color:#7c3aed}.br.us{background:#f0f9ff;color:#0369a1}.mo{display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.4);z-index:2000;align-items:center;justify-content:center}.mo.sh{display:flex}.md{background:#fff;border-radius:var(--br);width:90%;max-width:500px;max-height:85vh;overflow-y:auto;box-shadow:0 25px 50px rgba(0,0,0,.2);animation:mi .2s ease}@keyframes mi{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)}}.mh{padding:18px 20px 0;display:flex;justify-content:space-between;align-items:center}.mh h5{margin:0;font-size:17px;font-weight:700}.mc2{width:30px;height:30px;border:none;background:#f3f4f6;border-radius:50%;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.mb2{padding:16px 20px}.mf{padding:0 20px 18px;display:flex;justify-content:flex-end;gap:8px}.fg{margin-bottom:14px}.fg label{display:block;margin-bottom:4px;font-size:12px;font-weight:600;color:#374151}.fc{width:100%;padding:9px 12px;border:1.5px solid #d1d5db;border-radius:8px;font-size:14px;background:#fff;color:#111827;box-sizing:border-box}.fc:focus{outline:none;border-color:var(--p);box-shadow:0 0 0 3px rgba(79,70,229,.1)}.fr{display:flex;gap:10px}.fr .fg{flex:1}.bn{padding:9px 18px;border-radius:8px;font-size:13px;font-weight:500;cursor:pointer;border:none}.bp{background:var(--p);color:#fff}.bs2{background:#f3f4f6;color:#374151}.bd2{background:#ef4444;color:#fff}.tc{display:none}.tc.act{display:block}@media(max-width:768px){.sb{transform:translateX(-100%)}.sb.op{transform:translateX(0)}.sbo.sh{display:block}.sbt{display:flex}.mc{margin-left:0;padding:16px;padding-top:64px}.sg{grid-template-columns:repeat(2,1fr)}.mo .md{width:94%;margin:3% auto}.ph h3{font-size:18px}.sc .sn{font-size:22px}.sr select{min-width:60px}}@media(max-width:420px){.sg{grid-template-columns:1fr}.ph h3{font-size:16px}.fr{flex-direction:column;gap:0}}");
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(adminPage);
      return;
    }
    res.writeHead(404); res.end('Not found');
  });
  s.listen(8889, () => console.log('✅ 管理后台: http://localhost:8889'));
  return s;
}

startApiServer();
startAdminServer();
console.log('\n🎉 系统启动完成！');
console.log('   管理后台: http://localhost:8889/');
console.log('   API服务: http://localhost:3003/');
