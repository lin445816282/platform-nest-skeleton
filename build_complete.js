var fs = require('fs');
var f = require('./_forms_data.json');
var cv = require('./_css_val.json');
var j = JSON.stringify;

var css = cv.css;

var out = 'module.exports = function(user) {\n';
out += '  var n = user.name;\n';
out += '  var r = user.role === "admin" ? "管理员" : "用户";\n';

// All data variables are embedded this way
var dataVars = {css:css, fu:f.fu, fp:f.fp, fo:f.fo, fpu:f.fpu, fd:f.fd};
for (var k in dataVars) {
  out += '  var ' + k + ' = ' + j(dataVars[k]) + ';\n';
}

// Now build HTML as one big array of string parts
// Variable references are embedded inline using "+var+" pattern
var p = [];

p.push('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no"><title>企业管理系统</title><style>');
p.push('"+css+"');
p.push('</style></head><body>');
p.push('<button class="sbt" id="sbt" onclick="ts()">☰</button><div class="sbo" id="sbo" onclick="ts()"></div>');
p.push('<div class="al"><aside class="sb" id="sb">');
p.push('<div class="sbd"><h4>🏢 管理系统</h4><small>Enterprise Dashboard</small></div>');
p.push('<div class="sbu"><div class="av" id="sba">');
p.push('"+n.charAt(0)+"');
p.push('</div><div><div class="nm" id="sbn">');
p.push('"+n+"');
p.push('</div><div class="rl" id="sbr">');
p.push('"+r+"');
p.push('</div></div></div>');
p.push('<nav class="snv">');
p.push('<a class="ni act" onclick="st(\'dashboard\')"><span class="ic">📊</span>仪表盘</a>');
p.push('<a class="ni" onclick="st(\'users\')"><span class="ic">👥</span>用户管理</a>');
p.push('<a class="ni" onclick="st(\'products\')"><span class="ic">📦</span>产品管理</a>');
p.push('<a class="ni" onclick="st(\'orders\')"><span class="ic">🛒</span>订单管理</a>');
p.push('<a class="ni" onclick="st(\'purchases\')"><span class="ic">📋</span>采购记录</a>');
p.push('<a class="ni" onclick="st(\'dicts\')"><span class="ic">📖</span>字典管理</a>');
p.push('</nav><div class="sft"><form action="/logout" method="POST"><button type="submit" class="lob">🚪 退出登录</button></form></div></aside>');
p.push('<main class="mc">');
p.push('<div class="ph"><h3 id="pgTitle">仪表盘</h3><div class="sb2">系统运行正常</div></div>');

// Dashboard cards
p.push('<div id="t-dashboard" class="tc act"><div class="sg">');
p.push('<div class="sc"><div class="si b">👤</div><div class="sn" id="tu">0</div><div class="sl">用户总数</div></div>');
p.push('<div class="sc"><div class="si g">📦</div><div class="sn" id="tp">0</div><div class="sl">产品总数</div></div>');
p.push('<div class="sc"><div class="si p">🛒</div><div class="sn" id="to">0</div><div class="sl">订单总数</div></div>');
p.push('<div class="sc"><div class="si c">📋</div><div class="sn" id="tpur">0</div><div class="sl">采购记录</div></div>');
p.push('<div class="sc"><div class="si b">📖</div><div class="sn" id="tdi">0</div><div class="sl">字典条目</div></div>');
p.push('</div></div>');

// User management
p.push('<div id="t-users" class="tc"><div class="sg2"><div class="dc"><div class="ch"><h5>👥 用户管理</h5><button class="ba" onclick="sam(\'user\')">+ 新增</button></div><div class="sr"><select id="sf-user"><option value="username">用户名</option><option value="name">姓名</option></select><input id="ss-user" placeholder="输入关键词"><button class="sq" onclick="sf(\'user\')">🔍 查询</button></div><table class="tb"><thead><tr><th>ID</th><th>用户名</th><th>姓名</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody id="tb-user"></tbody></table></div></div></div>');

// Product management
p.push('<div id="t-products" class="tc"><div class="sg2"><div class="dc"><div class="ch"><h5>📦 产品管理</h5><button class="ba" onclick="sam(\'product\')">+ 新增</button></div><div class="sr"><select id="sf-product"><option value="name">产品名称</option><option value="category">分类</option></select><input id="ss-product" placeholder="输入关键词"><button class="sq" onclick="sf(\'product\')">🔍 查询</button></div><table class="tb"><thead><tr><th>ID</th><th>产品名称</th><th>价格</th><th>分类</th><th>库存</th><th>操作</th></tr></thead><tbody id="tb-product"></tbody></table></div></div></div>');

// Order management
p.push('<div id="t-orders" class="tc"><div class="sg2"><div class="dc"><div class="ch"><h5>🛒 订单管理</h5><button class="ba" onclick="sam(\'order\')">+ 新增</button></div><div class="sr"><select id="sf-order"><option value="orderNo">订单号</option><option value="customer">客户</option><option value="product">产品</option></select><input id="ss-order" placeholder="输入关键词"><button class="sq" onclick="sf(\'order\')">🔍 查询</button></div><table class="tb"><thead><tr><th>ID</th><th>订单号</th><th>客户</th><th>产品</th><th>金额</th><th>状态</th><th>操作</th></tr></thead><tbody id="tb-order"></tbody></table></div></div></div>');

// Purchase management
p.push('<div id="t-purchases" class="tc"><div class="sg2"><div class="dc"><div class="ch"><h5>📋 采购记录</h5><button class="ba" onclick="sam(\'purchase\')">+ 新增</button></div><div class="sr"><select id="sf-purchase"><option value="productName">产品名称</option><option value="purchaser">采购人</option></select><input id="ss-purchase" placeholder="输入关键词"><button class="sq" onclick="sf(\'purchase\')">🔍 查询</button></div><table class="tb"><thead><tr><th>ID</th><th>产品名称</th><th>总金额</th><th>状态</th><th>操作</th></tr></thead><tbody id="tb-purchase"></tbody></table></div></div></div>');

// Dict management
p.push('<div id="t-dicts" class="tc"><div class="sg2"><div class="dc"><div class="ch"><h5>📖 字典管理</h5><button class="ba" onclick="sam(\'dict\')">+ 新增</button></div><div class="sr"><select id="sf-dict"><option value="type">字典类型</option><option value="value">字典值</option></select><input id="ss-dict" placeholder="输入关键词"><button class="sq" onclick="sf(\'dict\')">🔍 查询</button></div><table class="tb"><thead><tr><th>ID</th><th>字典类型</th><th>值</th><th>操作</th></tr></thead><tbody id="tb-dict"></tbody></table></div></div></div>');

p.push('</main></div>');

// Modals
p.push('<div class="mo" id="dm"><div class="md"><div class="mh"><h5 id="mt">新增</h5><button class="mc2" onclick="cm(\'dm\')">×</button></div><div class="mb2" id="mb"></div><div class="mf"><button class="bn bs2" onclick="cm(\'dm\')">取消</button><button class="bn bp" onclick="sv()">保存</button></div></div></div>');
p.push('<div class="mo" id="cfm"><div class="md"><div class="mh"><h5>确认删除</h5><button class="mc2" onclick="cm(\'cfm\')">×</button></div><div class="mb2"><p id="cmsg" style="font-size:15px;color:#374151">确定要删除吗？</p></div><div class="mf"><button class="bn bs2" onclick="cm(\'cfm\')">取消</button><button class="bn bd2" onclick="cdel()">删除</button></div></div></div>');

// JavaScript - also needs to be in the string concatenation
p.push('<script>');
p.push('var A="/api";var _t="dashboard",_ty="",_id=0,_dt="",_di=0,_ed=false;');
p.push('var _D={user:[],product:[],order:[],purchase:[],dict:[]};');
p.push('var _SM={user:{username:"username",name:"name"},product:{name:"name",category:"category"},order:{orderNo:"orderNo",customer:"customer",product:"product"},purchase:{productName:"productName",purchaser:"purchaser"},dict:{type:"type",value:"value"}};');
p.push('var U={dashboard:"仪表盘",users:"用户管理",products:"产品管理",orders:"订单管理",purchases:"采购记录",dicts:"字典管理"};');
p.push('var _=function(x){return document.getElementById(x);};');
p.push('var F=' + j(f.F) + ';');
p.push('var LF={user:"users",product:"products",order:"orders",purchase:"purchases",dict:"dicts"};');

// Tab switch
p.push('function st(n){_t=n;var el=event&&event.target;document.querySelectorAll(".ni").forEach(function(e){e.classList.remove("act")});if(el)el.classList.add("act");_("pgTitle").textContent=U[n]||n;document.querySelectorAll(".tc").forEach(function(e){e.classList.remove("act")});_("t-"+n).classList.add("act");var fmap={dashboard:ld,users:lu,products:lp,orders:lo,purchases:lpur,dicts:ldi};if(fmap[n])fmap[n]();}');
p.push('function ts(){_("sb").classList.toggle("op");_("sbo").classList.toggle("sh");}');
p.push('function sm(id){var o=_(id);if(!o)return;o.classList.add("sh");o.addEventListener("click",function h(e){if(e.target===o){o.classList.remove("sh");o.removeEventListener("click",h,true);}},true);}');
p.push('function cm(id){var o=_(id);if(o)o.classList.remove("sh");}');
p.push('function sf(t){var fld=_("sf-"+t).value;var kw=_("ss-"+t).value.toLowerCase().trim();var key=_SM[t][fld];var arr=_D[t];if(!kw){render(t,arr);return;}var r=[];for(var i=0;i<arr.length;i++){var v=(arr[i][key]||"").toString().toLowerCase();if(v.indexOf(kw)>=0)r.push(arr[i]);}render(t,r);}');

// Render - embedded in JS that will go through string concat at runtime
p.push('function render(t,d){var h="";var r;if(t==="user"){for(var i=0;i<d.length;i++){r=d[i];h+="<tr><td>"+r.id+"</td><td>"+r.username+"</td><td>"+r.name+"</td><td><span class=\\"br "+r.role+"\\">"+r.role+"</span></td><td><span class=\\"bs "+(r.active?"act":"ina")+"\\">"+(r.active?"启用":"禁用")+"</span></td><td class=\\"ac\\"><button class=\\"be\\" onclick=\\"ed(\'user\',"+r.id+")\\">编辑</button><button class=\\"bd\\" onclick=\\"dd(\'user\',"+r.id+")\\">删除</button></td></tr>";}}else if(t==="product"){for(var i=0;i<d.length;i++){r=d[i];h+="<tr><td>"+r.id+"</td><td>"+r.name+"</td><td>"+r.price+"</td><td>"+(r.category||"-")+"</td><td>"+r.stock+"</td><td class=\\"ac\\"><button class=\\"be\\" onclick=\\"ed(\'product\',"+r.id+")\\">编辑</button><button class=\\"bd\\" onclick=\\"dd(\'product\',"+r.id+")\\">删除</button></td></tr>";}}else if(t==="order"){for(var i=0;i<d.length;i++){r=d[i];h+="<tr><td>"+r.id+"</td><td>"+r.orderNo+"</td><td>"+r.customer+"</td><td>"+r.product+"</td><td>"+r.amount+"</td><td><span class=\\"bs "+(r.status==="已完成"?"ok":(r.status==="已取消"?"can":"pen"))+"\\">"+(r.status||"待审批")+"</span></td><td class=\\"ac\\"><button class=\\"be\\" onclick=\\"ed(\'order\',"+r.id+")\\">编辑</button><button class=\\"bd\\" onclick=\\"dd(\'order\',"+r.id+")\\">删除</button></td></tr>";}}else if(t==="purchase"){for(var i=0;i<d.length;i++){r=d[i];h+="<tr><td>"+r.id+"</td><td>"+r.productName+"</td><td>"+r.totalAmount+"</td><td><span class=\\"bs "+(r.status===\'已完成\'?\'ok\':(r.status===\'已取消\'?\'can\':\'pen\'))+"\\">"+(r.status||"待审批")+"</span></td><td class=\\"ac\\"><button class=\\"be\\" onclick=\\"ed(\'purchase\',"+r.id+")\\">编辑</button><button class=\\"bd\\" onclick=\\"dd(\'purchase\',"+r.id+")\\">删除</button></td></tr>";}}else if(t==="dict"){for(var i=0;i<d.length;i++){r=d[i];h+="<tr><td>"+r.id+"</td><td>"+r.type+"</td><td>"+r.value+"</td><td class=\"ac\"><button class=\"be\" onclick=\"ed('dict',"+r.id+")\">编辑</button><button class=\"bd\" onclick=\"dd('dict',"+r.id+")\">删除</button></td></tr>";_("tb-"+t).innerHTML=h;}');

// Fill form
p.push('var _ff=function(t,d){if(t==="user"){_("f_user").value=d.username||"";_("f_name").value=d.name||"";_("f_pwd").value="";_("f_role").value=d.role||"user"}else if(t==="product"){_("f_name").value=d.name||"";_("f_price").value=d.price||"";_("f_stock").value=d.stock||0;_("f_cat").value=d.category||""}else if(t==="order"){_("f_ono").value=d.orderNo||"";_("f_cust").value=d.customer||"";_("f_prod").value=d.product||"";_("f_amt").value=d.amount||""}else if(t==="purchase"){_("f_pn").value=d.productName||"";_("f_qty").value=d.quantity||0;_("f_up").value=d.unitPrice||0;_("f_pur").value=d.purchaser||""}else if(t==="dict"){_("f_dt").value=d.type||"";_("f_dv").value=d.value||""}};');

// Add
p.push('function sam(t){_ty=t;_id=0;_ed=false;_("mt").textContent="新增"+{user:"用户",product:"产品",order:"订单",purchase:"采购",dict:"字典"}[t];_("mb").innerHTML=decodeURIComponent(F[t]);sm("dm");}');

// Save
p.push('function sv(){var u,A="",d={};if(_ty==="user"){u="/api/users";A="/api/users/"+_id;d={username:_("f_user").value,name:_("f_name").value,password:_("f_pwd").value||"123456",role:_("f_role").value}}else if(_ty==="product"){u="/api/products";A="/api/products/"+_id;d={name:_("f_name").value,price:parseFloat(_("f_price").value)||0,stock:parseInt(_("f_stock").value)||0,category:_("f_cat").value}}else if(_ty==="order"){u="/api/orders";A="/api/orders/"+_id;d={orderNo:_("f_ono").value,customer:_("f_cust").value,product:_("f_prod").value,amount:parseFloat(_("f_amt").value)||0}}else if(_ty==="purchase"){u="/api/purchases";A="/api/purchases/"+_id;d={productName:_("f_pn").value,quantity:parseInt(_("f_qty").value)||0,unitPrice:parseFloat(_("f_up").value)||0,purchaser:_("f_pur").value}}else if(_ty==="dict"){u="/api/dicts";A="/api/dicts/"+_id;d={type:_("f_dt").value,value:_("f_dv").value}}var url=_ed?A:u;var method=_ed?"PUT":"POST";fetch(url,{method:method,headers:{"Content-Type":"application/json"},body:JSON.stringify(d),credentials:"include"}).then(function(r){return r.json()}).then(function(dres){if(dres.success){alert("成功");cm("dm");var fmap={dashboard:ld,users:lu,products:lp,orders:lo,purchases:lpur,dicts:ldi};if(fmap[_t])fmap[_t]();}else alert("失败:"+(dres.error||"未知"));}).catch(function(e){alert("请求失败:"+e.message);});}');

// Edit
p.push('function ed(t,id){sam(t);_id=id;_ed=true;_("mt").textContent="编辑"+{user:"用户",product:"产品",order:"订单",purchase:"采购",dict:"字典"}[t];fetch(A+"/"+LF[t]+"/"+id,{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(d.success&&d.data){_ff(t,d.data);}else{alert("获取数据失败");}});}');

// Delete
p.push('function dd(t,id){_dt=t;_di=id;_("cmsg").textContent="确定要删除吗？";sm("cfm");}');
p.push('function cdel(){var u="";if(_dt==="user")u="/api/users/"+_di;else if(_dt==="product")u="/api/products/"+_di;else if(_dt==="order")u="/api/orders/"+_di;else if(_dt==="purchase")u="/api/purchases/"+_di;else if(_dt==="dict")u="/api/dicts/"+_di;fetch(u,{method:"DELETE",credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(d.success){cm("cfm");var fmap={dashboard:ld,users:lu,products:lp,orders:lo,purchases:lpur,dicts:ldi};if(fmap[_t])fmap[_t]();}else alert("失败");});}');

// Loaders
p.push('function ld(){fetch(A+"/dashboard",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(d.success){_("tu").textContent=d.data.users;_("tp").textContent=d.data.products;_("to").textContent=d.data.orders;_("tpur").textContent=d.data.purchases;_("tdi").textContent=d.data.dicts;}});}');
p.push('function lu(){fetch(A+"/users",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(!d.success||!d.data)return;_D.user=d.data;render("user",d.data);});}');
p.push('function lp(){fetch(A+"/products",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(!d.success||!d.data)return;_D.product=d.data;render("product",d.data);});}');
p.push('function lo(){fetch(A+"/orders",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(!d.success||!d.data)return;_D.order=d.data;render("order",d.data);});}');
p.push('function lpur(){fetch(A+"/purchases",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(!d.success||!d.data)return;_D.purchase=d.data;render("purchase",d.data);});}');
p.push('function ldi(){fetch(A+"/dicts",{credentials:"include"}).then(function(r){return r.json()}).then(function(d){if(!d.success||!d.data)return;_D.dict=d.data;render("dict",d.data);});}');

p.push('</script></body></html>');

// Generate the array - every element will be JSON-encoded as a string literal
// The variable references are already embedded inline as "+var+" patterns
out += '  var h = [\n';
for (var i = 0; i < p.length; i++) {
  out += '    ' + j(p[i]) + ',\n';
}
out += '  ];\n';
out += '  return h.join("");\n';
out += '};\n';

fs.writeFileSync('admin-html.js', out, 'utf8');
console.log('Wrote admin-html.js, size:', out.length);
