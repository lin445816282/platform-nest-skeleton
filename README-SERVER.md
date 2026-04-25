# NestOS 本地服务器使用指南

## 问题描述
当直接通过 `file://` 协议打开 `complete-system.html` 时，浏览器会显示安全错误：
```
Unsafe attempt to load URL file:///... from frame with URL file:///...
'file:' URLs are treated as unique security origins.
```

这是因为浏览器将 `file://` URL 视为独立的安全源，限制了跨域请求和某些安全敏感操作。

## 解决方案

### 🚀 方法1：使用本地HTTP服务器（推荐）

#### 步骤1：启动服务器
```bash
# 进入目录
cd "C:\Users\29508\.openclaw\deepseek-workspace\platform-nest-skeleton"

# 方法A：使用启动脚本（最简单）
start-server.bat

# 方法B：直接运行Node.js
node local-server.js
```

#### 步骤2：访问页面
在浏览器中打开：
- **测试页面**: http://localhost:8080/test-http.html
- **完整系统**: http://localhost:8080/complete-system.html
- **其他文件**: http://localhost:8080/[文件名]

#### 步骤3：停止服务器
在服务器窗口按 `Ctrl + C`

### 💻 方法2：使用VS Code Live Server

1. **安装扩展**: 在VS Code中安装 "Live Server" 扩展
2. **打开文件**: 在VS Code中打开 `complete-system.html`
3. **启动服务器**: 右键点击文件 → "Open with Live Server"
4. **访问**: 浏览器会自动打开 http://localhost:5500

### ⚠️ 方法3：修改浏览器设置（仅测试用）

#### Chrome浏览器：
1. **关闭所有Chrome窗口**
2. **右键点击Chrome快捷方式** → 属性
3. **在"目标"字段末尾添加**：
   ```
   --allow-file-access-from-files --disable-web-security --user-data-dir="C:/TempChrome"
   ```
4. **完整示例**：
   ```
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --allow-file-access-from-files --disable-web-security --user-data-dir="C:/TempChrome"
   ```
5. **使用这个快捷方式启动Chrome**

#### ⚠️ 警告：
- 这会**禁用浏览器的安全功能**
- 仅建议在**测试环境**中使用
- 不要用这个配置浏览普通网站

## 文件说明

### 服务器相关文件
- `local-server.js` - Node.js HTTP服务器
- `start-server.bat` - Windows启动脚本
- `test-http.html` - HTTP服务器测试页面

### 系统页面
- `complete-system.html` - 完整的企业操作系统界面
- `test-page.html` - 功能测试页面（在上级目录）

### 文档
- `README-SERVER.md` - 本使用指南
- `../page-function-test-report.md` - 功能测试报告

## 技术细节

### 为什么需要HTTP服务器？
1. **安全限制**: 浏览器限制 `file://` 协议的跨域请求
2. **功能完整**: 某些Web API在 `file://` 协议下不可用
3. **开发标准**: 实际开发中总是使用HTTP服务器
4. **测试环境**: 更接近生产环境的测试

### 本地服务器功能
- **端口**: 8080
- **支持的文件类型**: HTML, JS, CSS, 图片等
- **CORS支持**: 允许跨域请求
- **自动索引**: 访问 `/` 显示目录
- **错误处理**: 404和500错误页面

## 快速测试

### 测试HTTP服务器
1. 运行服务器：`node local-server.js`
2. 打开浏览器访问：http://localhost:8080/test-http.html
3. 点击"运行测试"按钮验证功能

### 测试完整系统
1. 确保服务器运行中
2. 访问：http://localhost:8080/complete-system.html
3. 使用默认登录（用户名: admin, 密码: admin）
4. 测试各个功能模块

## 故障排除

### 常见问题

#### Q1: 端口8080已被占用
```bash
# 修改local-server.js中的端口号
const PORT = 8081;  # 改为其他端口
```

#### Q2: Node.js未安装
- 下载安装：https://nodejs.org/
- 验证安装：`node --version`

#### Q3: 服务器启动但无法访问
1. 检查防火墙设置
2. 确认使用 http:// 而不是 https://
3. 检查浏览器代理设置

#### Q4: 页面功能不正常
1. 按F12打开开发者工具
2. 查看Console标签页的错误信息
3. 确保使用HTTP协议访问

### 错误信息处理

#### "Unsafe attempt to load URL"
- **原因**: 使用 `file://` 协议
- **解决**: 改用HTTP服务器

#### "Cross-origin request blocked"
- **原因**: 跨域请求被阻止
- **解决**: 服务器已配置CORS，确保使用HTTP访问

#### "Failed to load resource"
- **原因**: 文件路径错误或服务器未运行
- **解决**: 检查文件路径，确保服务器运行

## 开发建议

### 最佳实践
1. **始终使用HTTP服务器**进行开发和测试
2. **不要禁用浏览器安全功能**用于日常浏览
3. **使用版本控制**管理代码
4. **定期备份**重要文件

### 扩展功能
如需更多功能，可以考虑：
1. **Express.js** - 更强大的Node.js框架
2. **Webpack Dev Server** - 前端开发服务器
3. **Docker** - 容器化部署
4. **Nginx** - 生产环境Web服务器

## 联系支持
如有问题，请参考：
- 错误日志：查看服务器控制台输出
- 浏览器开发者工具：F12 → Console/Network
- 系统文档：查看相关README文件

---

**最后更新**: 2026-04-22  
**服务器状态**: ✅ 就绪  
**建议访问**: http://localhost:8080/complete-system.html