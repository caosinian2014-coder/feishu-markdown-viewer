# 用户指南 / User Guide

## 中文版

### 📖 简介

Markdown代码查看器是一个飞书多维表格插件，帮助你在表格中优雅地查看和展示Markdown格式的代码内容。

### ✨ 主要功能

- **Markdown渲染**：完美支持Markdown语法，包括代码块、标题、列表、引用等
- **语法高亮**：支持190+种编程语言的代码高亮显示
- **主题自动切换**：自动跟随飞书的深色/浅色主题
- **中英双语**：根据飞书语言设置自动切换中英文界面
- **代码复制**：一键复制单元格中的代码内容
- **原始/预览切换**：随时查看原始Markdown内容或渲染效果

### 🚀 快速开始

#### 第一步：安装插件
1. 打开飞书多维表格
2. 点击右上角「扩展」→「插件中心」
3. 搜索「Markdown代码查看器」
4. 点击「安装」按钮

#### 第二步：打开插件
1. 在多维表格中点击「扩展」→「Markdown代码查看器」
2. 插件面板将在右侧打开

#### 第三步：选择数据
1. **选择表格**：从下拉框中选择要查看的表格
2. **选择字段**：选择包含Markdown内容的字段（仅显示文本类型字段）
3. **选择记录**：选择要查看的具体记录

### 📝 支持的字段类型

插件支持以下字段类型的内容读取：
- 文本（Text）
- 多行文本（Multiline Text）
- URL

### 💡 使用技巧

#### 在单元格中编写Markdown

在多维表格的文本字段中，你可以直接编写Markdown内容，例如：

```markdown
# 标题

这是一段文字说明。

## 代码示例

\`\`\`javascript
function hello() {
  console.log('Hello, World!');
}
\`\`\`

## 列表

- 项目1
- 项目2
- 项目3
```

然后在插件中查看渲染效果。

#### 支持的Markdown语法

| 语法 | 示例 | 效果 |
|------|------|------|
| 标题 | `# H1` | 一级标题 |
| 粗体 | `**bold**` | **粗体** |
| 斜体 | `*italic*` | *斜体* |
| 代码 | `` `code` `` | `code` |
| 代码块 | `` ```lang `` | 语法高亮的代码块 |
| 链接 | `[text](url)` | 可点击的链接 |
| 列表 | `- item` | 无序列表 |
| 引用 | `> quote` | 引用块 |
| 表格 | `\| col \|` | 表格 |

#### 代码高亮支持的语言

插件使用highlight.js，支持190+种编程语言，包括但不限于：

- JavaScript / TypeScript
- Python
- Java / Kotlin
- Go / Rust
- C / C++ / C#
- PHP / Ruby
- HTML / CSS
- SQL
- Shell / Bash
- JSON / YAML / XML
- Markdown
- 等等...

### 🎨 界面功能说明

#### 控制按钮

- **刷新**：重新加载当前单元格的内容
- **复制代码**：将原始Markdown内容复制到剪贴板
- **原始内容/预览**：在原始Markdown和渲染效果之间切换

#### 主题切换

插件会自动检测飞书的主题设置：
- 浅色主题：白色背景，适合日间使用
- 深色主题：深色背景，适合夜间使用

无需手动切换，插件会实时响应飞书主题的变化。

### ⚠️ 注意事项

1. **字段类型限制**：插件只显示文本类型的字段，数字、日期等字段不会出现在选择列表中
2. **记录数量限制**：为保证性能，插件最多显示前100条记录
3. **内容安全**：插件使用`v-html`渲染Markdown，请确保内容来源可信
4. **浏览器兼容性**：建议使用最新版本的Chrome、Edge或Safari浏览器

### 🐛 常见问题

#### Q: 为什么看不到我的字段？
A: 插件只显示文本类型的字段（文本、多行文本、URL）。如果你的字段是数字、日期等其他类型，将不会显示。

#### Q: 代码高亮不正确怎么办？
A: 确保在代码块中指定了正确的语言标识符，例如：
```markdown
\`\`\`javascript
// 你的代码
\`\`\`
```

#### Q: 可以编辑单元格内容吗？
A: 当前版本仅支持查看，不支持编辑。如需编辑，请直接在表格中修改，然后点击插件中的「刷新」按钮。

#### Q: 为什么复制按钮不工作？
A: 请确保浏览器允许访问剪贴板。某些浏览器可能需要用户授权。

### 📧 反馈与支持

如果你遇到问题或有功能建议，欢迎通过以下方式联系我们：
- GitHub Issues
- 飞书群组
- 邮件反馈

---

## English Version

### 📖 Introduction

Markdown Code Viewer is a Feishu Bitable plugin that helps you elegantly view and display Markdown-formatted code content in your tables.

### ✨ Key Features

- **Markdown Rendering**: Perfect support for Markdown syntax including code blocks, headers, lists, quotes, etc.
- **Syntax Highlighting**: Support for 190+ programming languages with code highlighting
- **Auto Theme Switching**: Automatically follows Feishu's light/dark theme
- **Bilingual Support**: Auto-switch between Chinese and English based on Feishu language settings
- **Code Copy**: One-click copy of cell code content
- **Raw/Preview Toggle**: Switch between raw Markdown content and rendered view

### 🚀 Quick Start

#### Step 1: Install the Plugin
1. Open Feishu Bitable
2. Click "Extensions" → "Plugin Center" in the top right
3. Search for "Markdown Code Viewer"
4. Click "Install"

#### Step 2: Open the Plugin
1. In Bitable, click "Extensions" → "Markdown Code Viewer"
2. The plugin panel will open on the right side

#### Step 3: Select Data
1. **Select Table**: Choose the table you want to view from the dropdown
2. **Select Field**: Choose the field containing Markdown content (only text-type fields shown)
3. **Select Record**: Choose the specific record to view

### 📝 Supported Field Types

The plugin supports reading content from:
- Text
- Multiline Text
- URL

### 💡 Usage Tips

#### Writing Markdown in Cells

In a text field in Bitable, you can directly write Markdown content, for example:

```markdown
# Title

This is some text description.

## Code Example

\`\`\`javascript
function hello() {
  console.log('Hello, World!');
}
\`\`\`

## List

- Item 1
- Item 2
- Item 3
```

Then view the rendered result in the plugin.

#### Supported Markdown Syntax

| Syntax | Example | Effect |
|--------|---------|--------|
| Heading | `# H1` | First level heading |
| Bold | `**bold**` | **bold** |
| Italic | `*italic*` | *italic* |
| Code | `` `code` `` | `code` |
| Code Block | `` ```lang `` | Syntax-highlighted code block |
| Link | `[text](url)` | Clickable link |
| List | `- item` | Unordered list |
| Quote | `> quote` | Quote block |
| Table | `\| col \|` | Table |

#### Supported Languages for Code Highlighting

The plugin uses highlight.js and supports 190+ programming languages, including but not limited to:

- JavaScript / TypeScript
- Python
- Java / Kotlin
- Go / Rust
- C / C++ / C#
- PHP / Ruby
- HTML / CSS
- SQL
- Shell / Bash
- JSON / YAML / XML
- Markdown
- And more...

### 🎨 Interface Features

#### Control Buttons

- **Refresh**: Reload the current cell content
- **Copy Code**: Copy the raw Markdown content to clipboard
- **Raw Content/Preview**: Toggle between raw Markdown and rendered view

#### Theme Switching

The plugin automatically detects Feishu's theme settings:
- Light theme: White background, suitable for daytime use
- Dark theme: Dark background, suitable for nighttime use

No manual switching needed - the plugin responds to Feishu theme changes in real-time.

### ⚠️ Notes

1. **Field Type Restriction**: Plugin only shows text-type fields; numbers, dates, etc. won't appear in the selection list
2. **Record Limit**: For performance, the plugin shows a maximum of 100 records
3. **Content Security**: Plugin uses `v-html` to render Markdown; ensure content sources are trusted
4. **Browser Compatibility**: Recommended to use latest versions of Chrome, Edge, or Safari

### 🐛 FAQ

#### Q: Why can't I see my field?
A: The plugin only displays text-type fields (Text, Multiline Text, URL). If your field is a number, date, or other type, it won't be shown.

#### Q: What if code highlighting is incorrect?
A: Make sure you specify the correct language identifier in the code block, for example:
```markdown
\`\`\`javascript
// your code
\`\`\`
```

#### Q: Can I edit cell content?
A: The current version only supports viewing, not editing. To edit, modify directly in the table, then click the "Refresh" button in the plugin.

#### Q: Why doesn't the copy button work?
A: Please ensure your browser allows clipboard access. Some browsers may require user authorization.

### 📧 Feedback & Support

If you encounter issues or have feature suggestions, please contact us via:
- GitHub Issues
- Feishu Groups
- Email Feedback
