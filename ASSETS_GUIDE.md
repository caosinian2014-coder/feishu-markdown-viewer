# 发布素材准备指南 / Assets Guide for Publishing

## 📦 需要准备的素材清单

### 1. 插件图标 (Plugin Icon)

#### 要求规格
- **尺寸**: 512x512 像素
- **格式**: PNG（带透明背景）
- **文件大小**: 建议小于100KB
- **设计要求**:
  - 简洁明了，能体现插件功能
  - 支持深色和浅色背景显示
  - 避免过多细节，在小尺寸下仍清晰可见

#### 设计建议

图标应该体现以下元素之一或组合：
- Markdown符号（# 或 M↓）
- 代码符号（</>）
- 文档图标
- 飞书表格元素

#### 颜色方案建议
- 主色：#4C88FF（飞书品牌蓝）
- 辅色：#36CFC9（青色，代表代码）
- 背景：透明或白色

#### 在线设计工具推荐
- Figma (https://figma.com)
- Canva (https://canva.com)
- Pixlr (https://pixlr.com)
- Photopea (https://photopea.com) - 免费的在线Photoshop替代品

#### 图标文件命名
```
icon-512.png          # 主图标
icon-256.png          # 备用尺寸
icon-128.png          # 备用尺寸
```

### 2. 功能截图 (Screenshots)

#### 要求规格
- **数量**: 至少3张，建议5-8张
- **尺寸**: 建议 1920x1080 或 1280x720
- **格式**: PNG 或 JPG
- **说明**: 每张截图应展示插件的关键功能

#### 推荐截图内容

1. **主界面截图**
   - 展示插件的整体布局
   - 包含表格/字段/记录选择区域
   - 显示Markdown渲染效果

2. **代码高亮展示**
   - 展示多种编程语言的代码高亮
   - 可以包含JavaScript、Python、Go等常用语言

3. **主题切换对比**
   - 左右或上下对比浅色/深色主题
   - 展示主题适配效果

4. **功能操作演示**
   - 展示选择不同表格/字段的过程
   - 展示复制、刷新等功能按钮

5. **富文本渲染效果**
   - 展示标题、列表、表格等Markdown元素
   - 展示完整的文档渲染效果

#### 截图技巧
- 使用真实的、有意义的示例数据
- 确保界面整洁，没有干扰元素
- 在截图上添加简短的说明文字（可选）
- 保持一致的尺寸和风格

#### 截图工具推荐
- macOS: Command + Shift + 4 (系统自带)
- Windows: Snipping Tool / Snip & Sketch
- 浏览器扩展: Awesome Screenshot
- 专业工具: Snagit

### 3. 演示视频 (Optional Demo Video)

#### 规格建议
- **时长**: 30秒 - 2分钟
- **分辨率**: 1920x1080
- **格式**: MP4 (H.264)
- **文件大小**: 建议小于50MB

#### 内容建议
- 快速展示插件安装和打开过程
- 演示核心功能使用流程
- 展示渲染效果和主题切换
- 添加背景音乐（可选）

### 4. 插件描述文案

#### 简短描述 (Short Description)
```
中文：优雅地查看和展示多维表格中的Markdown代码，支持语法高亮和主题切换

English: Elegantly view and display Markdown code in Bitable with syntax highlighting and theme support
```

#### 详细描述 (Detailed Description)

**中文版本**:
```
Markdown代码查看器是专为飞书多维表格设计的插件，帮助你在表格中优雅地查看和展示Markdown格式的代码内容。

核心功能：
✨ 完美支持Markdown语法，包括代码块、标题、列表、引用等
✨ 支持190+种编程语言的代码语法高亮
✨ 自动跟随飞书的深色/浅色主题
✨ 中英文界面自动切换
✨ 一键复制代码到剪贴板
✨ 原始内容和预览效果自由切换

适用场景：
• 技术文档管理
• 代码片段收集
• API接口文档
• 学习笔记整理
• 开发规范记录

支持的字段类型：
• 文本
• 多行文本
• URL

无论你是开发者、技术写作者，还是团队协作者，这个插件都能帮你更好地在飞书多维表格中管理和展示代码内容。
```

**English Version**:
```
Markdown Code Viewer is a plugin designed for Feishu Bitable that helps you elegantly view and display Markdown-formatted code content in your tables.

Core Features:
✨ Perfect support for Markdown syntax including code blocks, headers, lists, quotes, etc.
✨ Syntax highlighting for 190+ programming languages
✨ Auto-follow Feishu's light/dark theme
✨ Automatic Chinese/English interface switching
✨ One-click code copy to clipboard
✨ Toggle between raw content and preview

Use Cases:
• Technical documentation management
• Code snippet collection
• API documentation
• Learning notes organization
• Development standards recording

Supported Field Types:
• Text
• Multiline Text
• URL

Whether you're a developer, technical writer, or team collaborator, this plugin helps you better manage and display code content in Feishu Bitable.
```

### 5. 关键词 (Keywords)

```
中文: Markdown, 代码, 语法高亮, 代码查看器, 技术文档, 代码片段, 开发工具
English: Markdown, Code, Syntax Highlighting, Code Viewer, Technical Documentation, Code Snippet, Developer Tools
```

### 6. 分类标签 (Categories)

建议选择的分类：
- 开发工具 (Developer Tools)
- 效率工具 (Productivity)
- 文档管理 (Documentation)

## 📋 发布前检查清单

- [ ] 图标已准备（512x512 PNG）
- [ ] 至少3张功能截图已准备
- [ ] 中英文描述文案已撰写
- [ ] 关键词已确定
- [ ] 分类标签已选择
- [ ] 演示视频已录制（可选）
- [ ] 所有素材文件已命名规范
- [ ] 素材质量检查通过

## 📁 文件组织建议

```
assets/
├── icons/
│   ├── icon-512.png       # 主图标
│   ├── icon-256.png       # 中等尺寸
│   └── icon-128.png       # 小尺寸
├── screenshots/
│   ├── 01-main-interface.png
│   ├── 02-code-highlight.png
│   ├── 03-theme-switch.png
│   ├── 04-features.png
│   └── 05-rendering.png
├── videos/
│   └── demo.mp4           # 演示视频（可选）
└── descriptions/
    ├── zh-CN.txt          # 中文描述
    └── en-US.txt          # 英文描述
```

## 🎨 设计参考

### 配色参考
- 主色（Primary）: #4C88FF
- 成功（Success）: #52C41A  
- 警告（Warning）: #FAAD14
- 错误（Error）: #F5222D
- 文本（Text）: #262626
- 背景（Background）: #FFFFFF / #1A1A1A

### 字体推荐
- 界面截图: -apple-system, "Segoe UI", Roboto
- 代码字体: Monaco, Menlo, Consolas

## 💡 提示

1. **保持一致性**: 所有素材应保持统一的视觉风格
2. **真实场景**: 使用真实、有意义的示例数据
3. **高质量**: 确保所有图片清晰、无模糊
4. **多语言**: 准备中英文两套描述文案
5. **版权**: 确保所有素材无版权问题

## 📧 需要帮助？

如果你需要设计帮助或有疑问，可以：
- 参考飞书插件中心的其他优秀插件
- 寻求设计师朋友的帮助
- 使用AI工具生成初稿（如Midjourney, DALL-E）
- 在开发者社区寻求建议
