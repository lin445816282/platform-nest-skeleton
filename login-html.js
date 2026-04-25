module.exports = function() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>企业管理系统 - 登录</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
<style>
body{background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:'Microsoft YaHei',sans-serif}
.login-card{background:white;border-radius:15px;padding:40px;box-shadow:0 10px 40px rgba(0,0,0,0.2);width:100%;max-width:420px}
.login-card h2{text-align:center;margin-bottom:30px;color:#333}
.login-card .form-control{border-radius:8px;padding:12px;border:1px solid #ddd}
.login-card .btn-primary{border-radius:8px;padding:12px;font-size:16px;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);border:none;width:100%;color:#fff}
.login-card .btn-primary:hover{opacity:0.9;transform:translateY(-1px)}
.login-card .logo{text-align:center;font-size:48px;margin-bottom:10px}
.alert{border-radius:8px}
.hint-box{background:#f8f9fa;border-radius:8px;padding:12px 16px;margin-top:20px;font-size:13px;color:#666}
</style>
</head>
<body>
<div class="login-card">
<div class="logo">🏢</div>
<h2>企业管理系统</h2>
<form action="/login" method="POST">
<div class="mb-3"><label class="form-label">用户名</label><input type="text" class="form-control" name="username" placeholder="请输入用户名"></div>
<div class="mb-3"><label class="form-label">密码</label><input type="password" class="form-control" name="password" placeholder="请输入密码"></div>
<button type="submit" class="btn btn-primary">登录</button>
</form>
<div class="hint-box"><strong>测试账号:</strong><br>管理员 admin / admin123<br>普通用户 user1 / password</div>
</div>
</body>
</html>`;
};
