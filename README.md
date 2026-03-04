# 🕰️ 匿名秘密时光胶囊 - 部署说明

## 一、环境要求

- Node.js >= 14.0
- MySQL >= 5.7
- 微信开发者工具

## 二、数据库配置

```bash
# 1. 创建数据库
mysql -u root -p
CREATE DATABASE time_capsule DEFAULT CHARACTER SET utf8mb4;
exit;

# 2. 导入表结构
mysql -u root -p time_capsule < database/schema.sql
```

## 三、后端部署

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 配置环境变量

编辑 `backend/.env`：

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=time_capsule
ADMIN_TOKEN=你的管理员令牌
```

### 3. 启动服务

```bash
# 开发环境
npm run dev

# 生产环境
npm start

# 后台运行（推荐）
nohup node server.js > server.log 2>&1 &
```

### 4. 验证

访问：`http://localhost:3000/api/health`

返回：`{"status":"ok"}` 表示成功

## 四、小程序部署

### 1. 打开微信开发者工具

- 导入项目：选择 `miniprogram/` 目录
- 填写 AppID（测试可用测试号）

### 2. 配置服务器域名

登录微信公众平台：

1. 开发 → 开发管理 → 开发设置
2. 服务器域名 → request 合法域名
3. 添加：`https://your-domain.com`

### 3. 修改 API 地址

编辑 `miniprogram/app.js`：

```javascript
globalData: {
  apiBase: 'https://your-domain.com/api'
}
```

### 4. 编译预览

点击「编译」按钮预览效果

### 5. 上传发布

1. 点击右上角「上传」
2. 填写版本号和备注
3. 登录 mp.weixin.qq.com
4. 版本管理 → 提交审核
5. 审核通过后发布

## 五、HTTPS 配置（必须）

小程序要求 HTTPS，使用 Nginx 反向代理：

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location /api/ {
        proxy_pass http://localhost:3000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 六、定时任务验证

后端启动后自动运行：

- 每分钟检查自动公开
- 每分钟检查自动删除
- 每天 3 点清理旧数据

查看日志确认任务执行：

```bash
tail -f server.log
```

## 七、测试清单

- [ ] 发布秘密（立即公开）
- [ ] 发布秘密（定时公开）
- [ ] 查看我的秘密
- [ ] 修改公开时间
- [ ] 秘密广场列表
- [ ] 秘密详情
- [ ] 发布评论
- [ ] 转发分享
- [ ] 自动公开任务
- [ ] 自动删除任务

## 八、常见问题

### Q: 小程序请求失败？
A: 检查服务器域名是否配置，确保 HTTPS

### Q: 数据库连接失败？
A: 检查 .env 配置，确保 MySQL 服务运行

### Q: 定时任务不执行？
A: 检查 server.log 日志，确认 node-cron 正常

### Q: 敏感词过滤？
A: 在 `backend/routes/secrets.js` 和 `comments.js` 中添加敏感词

## 九、安全建议

1. **开启 HTTPS** - 必须配置
2. **限流保护** - 已配置 express-rate-limit
3. **敏感词过滤** - 根据需求补充词库
4. **定期备份** - 备份 MySQL 数据库
5. **日志监控** - 监控 server.log

## 十、上线检查

- [ ] 后端服务运行正常
- [ ] HTTPS 证书有效
- [ ] 小程序域名配置
- [ ] 数据库连接正常
- [ ] 定时任务运行
- [ ] 敏感词过滤生效
- [ ] 所有功能测试通过

---

**祝上线顺利！** 🎉
