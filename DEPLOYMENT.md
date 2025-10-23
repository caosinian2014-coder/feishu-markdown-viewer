# 部署指南 / Deployment Guide

## 发布前检查清单

### 1. 环境配置
- [ ] 在飞书开放平台创建正式应用
- [ ] 获取正式的 App ID 和 App Secret
- [ ] 更新 `.env` 文件中的配置

```bash
# 更新 .env 文件
VITE_FEISHU_APP_ID=your_production_app_id
VITE_FEISHU_APP_SECRET=your_production_app_secret
```

### 2. 代码质量检查
```bash
# 运行 lint 检查
pnpm lint

# 应该只有预期的 v-html 警告，无错误
```

### 3. 构建生产版本
```bash
# 清理旧的构建产物（如果存在）
rm -rf dist/

# 构建生产版本
pnpm build

# 验证构建产物
ls -lh dist/
```

### 4. 测试构建产物
```bash
# 预览生产版本
pnpm preview

# 在浏览器中访问 http://localhost:4173 测试功能
```

## 发布步骤

### 第一步：准备构建产物
确保 `dist/` 目录包含以下文件：
```
dist/
├── index.html
├── favicon.ico
└── assets/
    ├── index-*.css
    ├── index-*.js
    └── RenderMarkDown-*.js
```

### 第二步：上传到飞书开放平台

1. 登录飞书开放平台: https://open.feishu.cn/
2. 进入你的应用管理页面
3. 找到「多维表格插件」或「Bitable Plugin」配置
4. 上传 `dist/` 目录下的所有文件

**上传方式：**
- **方式一（推荐）**：将 `dist/` 目录打包为 ZIP 文件，通过平台界面上传
- **方式二**：使用飞书提供的 CLI 工具上传
- **方式三**：部署到 CDN，在平台配置 CDN 地址

### 第三步：配置插件信息

在飞书开放平台配置以下信息：

#### 基本信息
- **插件名称（中文）**: Markdown代码查看器
- **插件名称（英文）**: Markdown Code Viewer
- **插件描述（中文）**: 从多维表格单元格读取并显示Markdown格式的代码内容，支持语法高亮和主题切换
- **插件描述（英文）**: Read and display Markdown-formatted code content from Bitable cells with syntax highlighting and theme support

#### 权限申请
需要申请以下权限：
- 读取多维表格内容
- 访问表格元数据
- 读取单元格数据

#### 图标和截图
准备以下素材：
- 插件图标（建议尺寸：512x512px）
- 功能截图（至少 3 张）
- 使用演示 GIF（可选）

### 第四步：提交审核

1. 确认所有配置信息正确
2. 提交审核申请
3. 等待飞书团队审核（通常 1-3 个工作日）

### 第五步：发布后测试

审核通过后：
1. 在飞书多维表格中搜索你的插件
2. 安装并测试所有功能
3. 确认在不同主题下显示正常
4. 测试中英文语言切换

## 更新插件

### 修改代码后更新
```bash
# 1. 更新版本号（在 package.json 中）
# 2. 运行测试
pnpm lint

# 3. 重新构建
pnpm build

# 4. 上传新版本到飞书开放平台
# 5. 提交更新审核
```

## 常见问题

### Q: 构建产物太大怎么办？
A: 考虑以下优化：
- 使用动态导入拆分代码
- 配置 `build.rollupOptions.output.manualChunks`
- 移除不必要的依赖

### Q: 插件在飞书中无法加载？
A: 检查：
1. App ID 和 App Secret 是否正确
2. 是否申请了必要的权限
3. 构建产物是否完整
4. 控制台是否有错误信息

### Q: 主题切换不生效？
A: 确认：
1. `bitable.bridge.getTheme()` API 调用正常
2. Naive UI 主题配置正确
3. 没有 CSS 样式冲突

### Q: 国际化不生效？
A: 检查：
1. `bitable.bridge.getLanguage()` 返回值
2. `locales/` 目录下的翻译文件
3. `vue-i18n` 配置是否正确

## 版本管理建议

### 版本号规范（语义化版本）
- **主版本号（Major）**: 不兼容的 API 变更
- **次版本号（Minor）**: 向下兼容的功能新增
- **修订号（Patch）**: 向下兼容的问题修复

示例：
- `0.1.0` - 初始版本
- `0.2.0` - 添加新功能
- `0.2.1` - 修复 bug
- `1.0.0` - 正式发布

### Git Tag 管理
```bash
# 创建标签
git tag -a v0.1.0 -m "Initial release"

# 推送标签
git push origin v0.1.0
```

## 监控和维护

### 日志监控
在生产环境中，注意监控：
- 控制台错误日志
- API 调用失败率
- 用户反馈

### 定期维护
- 及时更新依赖包
- 关注飞书 SDK 版本更新
- 修复用户反馈的问题

## 技术支持

- 飞书开放平台文档: https://open.feishu.cn/document/
- 多维表格插件开发文档: https://bytedance.feishu.cn/docx/VxhudDXbyo1V7jxAcTbctJQ5nvc
- SDK 文档: https://www.npmjs.com/package/@lark-base-open/js-sdk
