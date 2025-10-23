# 服务器部署文档 / Server Deployment Guide

## 🔐 服务器信息

**⚠️ 重要安全提示**：此文件包含敏感信息，请妥善保管，不要提交到版本控制！

### 服务器配置
- 服务器地址: 8.136.4.213
- SSH 端口: 22
- 用户名: root
- 密码: 已通过环境变量注入（不在命令中明文使用）
- 操作系统: Ubuntu 24.04.2 LTS (noble)
- 内核: Linux 6.8.0-64-generic x86_64
- CPU/内存: 2 vCPU / 1.6GiB RAM
- 磁盘: 40G（已用 5.7G）
- 防火墙: UFW 已启用（允许 22/80/443/8080 等）
- Web 服务器: Nginx 1.24.0 (Ubuntu)
- 已监听端口: 22, 80（已有站点）, 8080（本插件）, 443（可用）

### 建议的安全改进
```bash
# 1. 创建非 root 用户
adduser deploy
usermod -aG sudo deploy

# 2. 配置 SSH 密钥登录（推荐）
ssh-copy-id deploy@8.136.4.213

# 3. 禁用密码登录（可选，配置密钥后）
# 编辑 /etc/ssh/sshd_config
# PasswordAuthentication no
```

---

## 📦 部署目标

### 应用信息
- 应用名称: 飞书多维表格 Markdown 查看器
- 部署路径: /var/www/feishu-bitable-markdown-plugin
- Nginx 站点: /etc/nginx/sites-available/feishu-plugin → sites-enabled/feishu-plugin
- 监听端口: 8080（避免与现有 80 冲突）
- 访问地址: http://8.136.4.213:8080
- 访问域名: 可后续绑定（建议启用 HTTPS）
- SSL 证书: 待配置（使用 scripts/enable_ssl.sh）

---

## 🚀 快速部署步骤

### 方式一：手动部署（推荐首次使用）

#### 1. 连接到服务器
```bash
ssh root@8.136.4.213
# 输入密码: Ceshi12345
```

#### 2. 检查服务器环境
```bash
# 检查操作系统
cat /etc/os-release

# 检查是否已安装 Nginx
nginx -v

# 检查是否已安装 Node.js（可选，用于本地构建）
node -v
```

#### 3. 安装 Nginx（如未安装）
```bash
# Ubuntu/Debian
apt update
apt install -y nginx

# CentOS/RHEL
yum install -y nginx

# 启动 Nginx
systemctl start nginx
systemctl enable nginx

# 检查状态
systemctl status nginx
```

#### 4. 创建部署目录
```bash
# 创建网站目录
mkdir -p /var/www/feishu-bitable-markdown-plugin

# 设置权限
chown -R www-data:www-data /var/www/feishu-bitable-markdown-plugin
chmod -R 755 /var/www/feishu-bitable-markdown-plugin
```

#### 5. 配置 Nginx
```bash
# 创建配置文件
nano /etc/nginx/sites-available/feishu-plugin

# 复制以下配置（见下方"Nginx 配置"）

# 启用站点
ln -s /etc/nginx/sites-available/feishu-plugin /etc/nginx/sites-enabled/

# 测试配置
nginx -t

# 重载 Nginx
systemctl reload nginx
```

#### 6. 上传构建产物
在**本地**执行：
```bash
# 确保已构建最新版本
pnpm build

# 使用 SCP 上传（方式一：完整目录）
scp -r dist/* root@8.136.4.213:/var/www/feishu-bitable-markdown-plugin/

# 或使用 rsync（方式二：推荐，支持增量）
rsync -avz --delete dist/ root@8.136.4.213:/var/www/feishu-bitable-markdown-plugin/
```

#### 7. 设置文件权限（服务器上）
```bash
ssh root@8.136.4.213
chown -R www-data:www-data /var/www/feishu-bitable-markdown-plugin
chmod -R 755 /var/www/feishu-bitable-markdown-plugin
```

#### 8. 测试访问
```bash
# 通过 IP 访问
http://8.136.4.213

# 如果配置了域名
http://your-domain.com
```

---

### 方式二：使用部署脚本（自动化）

参考项目中的 `deploy.sh` 脚本（见下方）

---

## 📝 Nginx 配置文件

### HTTP 配置（临时测试用）

```nginx
# /etc/nginx/sites-available/feishu-plugin

server {
    listen 80;
    server_name 8.136.4.213;  # 或你的域名
    
    root /var/www/feishu-bitable-markdown-plugin;
    index index.html;
    
    # 日志
    access_log /var/log/nginx/feishu-plugin-access.log;
    error_log /var/log/nginx/feishu-plugin-error.log;
    
    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 静态资源缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/json
        application/xml+rss;
}
```

### HTTPS 配置（正式部署必需）

```nginx
# /etc/nginx/sites-available/feishu-plugin-ssl

server {
    listen 80;
    server_name your-domain.com;
    
    # 强制跳转 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    # SSL 证书（使用 Let's Encrypt 免费证书）
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # SSL 配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    root /var/www/feishu-bitable-markdown-plugin;
    index index.html;
    
    # 日志
    access_log /var/log/nginx/feishu-plugin-ssl-access.log;
    error_log /var/log/nginx/feishu-plugin-ssl-error.log;
    
    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 静态资源缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/json
        application/xml+rss;
}
```

---

## 🔒 配置 SSL 证书（Let's Encrypt）

### 使用 Certbot 获取免费 SSL 证书

```bash
# 1. 安装 Certbot
# Ubuntu/Debian
apt install -y certbot python3-certbot-nginx

# CentOS/RHEL
yum install -y certbot python3-certbot-nginx

# 2. 获取证书（自动配置 Nginx）
certbot --nginx -d your-domain.com

# 3. 测试自动续期
certbot renew --dry-run

# 4. 设置自动续期（已自动配置）
# Certbot 会自动创建 cron 任务
```

### 前提条件
- 需要有一个域名
- 域名的 A 记录已指向服务器 IP（8.136.4.213）
- 服务器 80 和 443 端口可访问

---

## 🔍 服务器检查清单

### 连接后执行检查
```bash
# 连接到服务器
ssh root@8.136.4.213

# ===== 系统信息 =====
echo "=== 系统信息 ==="
cat /etc/os-release
uname -a

# ===== 内存和磁盘 =====
echo -e "\n=== 内存信息 ==="
free -h

echo -e "\n=== 磁盘信息 ==="
df -h

# ===== 网络 =====
echo -e "\n=== 网络信息 ==="
ip addr show
ss -tuln | grep -E ':(80|443|22) '

# ===== 已安装软件 =====
echo -e "\n=== Web 服务器 ==="
which nginx && nginx -v
which apache2 && apache2 -v

echo -e "\n=== 防火墙状态 ==="
if command -v ufw &> /dev/null; then
    ufw status
elif command -v firewall-cmd &> /dev/null; then
    firewall-cmd --list-all
fi

# ===== 运行中的服务 =====
echo -e "\n=== 运行中的 Web 服务 ==="
systemctl status nginx 2>/dev/null || echo "Nginx 未运行"
systemctl status apache2 2>/dev/null || echo "Apache 未运行"
```

---

## 🛡️ 防火墙配置

### UFW (Ubuntu/Debian)
```bash
# 允许 SSH
ufw allow 22/tcp

# 允许 HTTP/HTTPS
ufw allow 80/tcp
ufw allow 443/tcp

# 启用防火墙
ufw enable

# 查看状态
ufw status
```

### Firewalld (CentOS/RHEL)
```bash
# 允许 HTTP/HTTPS
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https

# 重载配置
firewall-cmd --reload

# 查看状态
firewall-cmd --list-all
```

---

## 🔄 更新部署

### 快速更新流程
```bash
# 本地：重新构建
pnpm build

# 本地：上传到服务器
rsync -avz --delete dist/ root@8.136.4.213:/var/www/feishu-bitable-markdown-plugin/

# 服务器：设置权限（如需要）
ssh root@8.136.4.213 "chown -R www-data:www-data /var/www/feishu-bitable-markdown-plugin"

# 服务器：清除 Nginx 缓存（如有）
ssh root@8.136.4.213 "nginx -s reload"
```

---

## 📊 监控和日志

### 查看访问日志
```bash
ssh root@8.136.4.213
tail -f /var/log/nginx/feishu-plugin-access.log
```

### 查看错误日志
```bash
ssh root@8.136.4.213
tail -f /var/log/nginx/feishu-plugin-error.log
```

### 查看 Nginx 状态
```bash
ssh root@8.136.4.213
systemctl status nginx
```

---

## ⚠️ 常见问题排查

### 1. 无法访问网站
```bash
# 检查 Nginx 是否运行
systemctl status nginx

# 检查端口是否监听
ss -tuln | grep -E ':(80|443)'

# 检查防火墙
ufw status
# 或
firewall-cmd --list-all

# 检查 Nginx 配置
nginx -t
```

### 2. 权限错误
```bash
# 重新设置权限
chown -R www-data:www-data /var/www/feishu-bitable-markdown-plugin
chmod -R 755 /var/www/feishu-bitable-markdown-plugin

# 检查 SELinux（CentOS/RHEL）
sestatus
# 如果是 enforcing，可能需要调整策略
```

### 3. 上传失败
```bash
# 检查 SSH 连接
ssh root@8.136.4.213 "echo 'Connection OK'"

# 检查目标目录权限
ssh root@8.136.4.213 "ls -la /var/www/"
```

---

## 🎯 部署后验证

### 检查清单
- [ ] 能通过 IP 或域名访问网站
- [ ] 页面正常加载，无 404 错误
- [ ] 静态资源（JS/CSS）正常加载
- [ ] 在飞书中测试插件加载
- [ ] 测试所有功能正常
- [ ] HTTPS 证书有效（如已配置）
- [ ] 日志正常记录

### 性能测试
```bash
# 测试响应时间
curl -o /dev/null -s -w 'Total: %{time_total}s\n' http://8.136.4.213

# 测试 Gzip 压缩
curl -H "Accept-Encoding: gzip" -I http://8.136.4.213
```

---

## 📝 后续维护

### 定期任务
- [ ] 每月检查 SSL 证书有效期
- [ ] 定期查看访问日志和错误日志
- [ ] 监控服务器资源使用情况
- [ ] 定期更新系统软件包

### 备份建议
```bash
# 备份部署文件
tar -czf feishu-plugin-backup-$(date +%Y%m%d).tar.gz /var/www/feishu-bitable-markdown-plugin

# 备份 Nginx 配置
cp /etc/nginx/sites-available/feishu-plugin /root/nginx-config-backup/
```

---

## 🔐 安全建议

1. **更换默认密码**：服务器 root 密码应该更复杂
2. **配置 SSH 密钥**：禁用密码登录，使用密钥认证
3. **定期更新系统**：`apt update && apt upgrade` 或 `yum update`
4. **配置防火墙**：只开放必要端口
5. **安装 fail2ban**：防止暴力破解
6. **配置 HTTPS**：飞书插件必需
7. **监控日志**：定期检查异常访问

---

## 📞 技术支持

如遇到问题，请检查：
1. 服务器日志：`/var/log/nginx/feishu-plugin-error.log`
2. Nginx 配置：`nginx -t`
3. 防火墙状态：`ufw status` 或 `firewall-cmd --list-all`
4. 本文档的"常见问题排查"部分
