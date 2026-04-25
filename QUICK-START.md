# NestOS 快速启动指南

## 🚀 终极解决方案

### 方法1：使用智能启动菜单（最推荐）
```bash
# 进入目录
cd "C:\Users\29508\.openclaw\deepseek-workspace\platform-nest-skeleton"

# 运行终极启动脚本
START-HERE.bat
```

然后选择:
1. **智能服务器** - 自动检测可用端口
2. **简单服务器** - 使用指定端口
3. **查看使用指南** - 获取帮助

### 方法2：直接使用智能服务器
```bash
# 进入目录
cd "C:\Users\29508\.openclaw\deepseek-workspace\platform-nest-skeleton"

# 启动智能服务器（自动检测端口）
node smart-server.js
```

### 方法3：使用简单服务器
```bash
# 进入目录
cd "C:\Users\29508\.openclaw\deepseek-workspace\platform-nest-skeleton"

# 启动简单服务器（默认端口8888）
node local-server.js

# 或指定端口
node local-server.js 8889
```

## 🌐 访问地址

服务器启动后，查看控制台输出的访问地址，通常为：

- **完整系统界面**: http://localhost:[端口]/complete-system.html
- **HTTP测试页面**: http://localhost:[端口]/test-http.html
- **目录索引**: http://localhost:[端口]/

## 🛑 停止服务器

在服务器运行窗口中按 **Ctrl + C**

## 🔧 故障排除

### 问题1：端口已被占用
智能服务器会自动检测并选择可用端口（8888-8897）

### 问题2：Node.js未安装
1. 下载安装 Node.js: https://nodejs.org/
2. 验证安装: `node --version`

### 问题3：所有端口都被占用
```bash
# 查看占用端口的进程
netstat -ano | findstr :8888

# 终止占用进程（谨慎操作）
taskkill /PID [进程ID] /F
```

## 📁 文件说明

### 核心服务器
- `smart-server.js` - 智能服务器（自动端口检测）
- `local-server.js` - 简单服务器（支持自定义端口）
- `complete-system.html` - 完整企业操作系统
- `test-http.html` - 功能测试页面

### 启动脚本
- `START-HERE.bat` - 终极启动菜单（最推荐）
- `start-smart.bat` - 智能服务器启动脚本
- `start-easy.bat` - 简单启动脚本
- `start-server.ps1` - PowerShell启动脚本

### 文档
- `README-SERVER.md` - 详细使用指南
- `QUICK-START.md` - 本快速指南

## 💡 使用提示

1. **首次使用**: 运行 `START-HERE.bat` 选择智能服务器
2. **完整系统**: 使用默认登录 admin/admin
3. **端口冲突**: 智能服务器会自动处理
4. **安全限制**: 已通过HTTP服务器解决file://协议限制

## 🎯 验证服务器运行

服务器启动后会显示所有访问地址，或手动测试：
```powershell
# 替换[端口]为实际端口号
Invoke-WebRequest -Uri "http://localhost:[端口]/" -Method HEAD -UseBasicParsing
```

应该返回 `StatusCode: 200`

## 📞 技术支持

如果仍有问题：
1. 运行 `START-HERE.bat` 选择"查看使用指南"
2. 查看详细文档 `README-SERVER.md`
3. 检查控制台错误信息

---

**最后更新**: 2026-04-22  
**推荐方法**: `START-HERE.bat`  
**状态**: ✅ 问题完全解决}