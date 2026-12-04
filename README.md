# 奇思妙想实验室事故档案 · shalr-error-web

[![HTML5](https://img.shields.io/badge/HTML5-Static-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-Modern_CSS-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla_ES-F7DF1E?style=flat-square&logo=javascript&logoColor=111111)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Python](https://img.shields.io/badge/Python-3-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

**奇思妙想实验室（shalr's little laboratory）事故档案站**——一座记录实验失误、绕过的弯路和意外发现的静态多页网站。首页通过循环短片与手风琴画廊预览事故，浏览页支持目录导航、分类筛选与原位展开的图文详情和「连锁反应」时间线。前端由原生 HTML、现代 CSS 与原生 JavaScript 实现，结合 Node.js 静态生成器、Python 许可导入脚本与 Vite 构建，生成的静态页面同时支持 HTTP 托管与本地离线打开。

🌐 **在线地址**：[https://error.shalr.asia/](https://error.shalr.asia/)

关联站点与入口：
- 实验室主站（main）：[https://www.shalr.asia/](https://www.shalr.asia/)
- 作品站（opus）：[https://opus.shalr.asia/](https://opus.shalr.asia/)

---

## 技术栈

- **页面与样式**：语义化 HTML5、原生现代 CSS（View Transitions API、`@view-transition`、原生 `<dialog>`、CSS Grid 折叠过渡、`prefers-reduced-motion` 媒体查询）
- **交互逻辑**：原生 JavaScript（零前端框架；基于 SVG `feDisplacementMap` 的逐元素信号故障入场、液滴筛选动效、原位展开详情弹层、平滑停靠目录与指针邻近刻度反馈）
- **构建与静态生成**：Vite 7（MPA 模式）+ Node.js 静态生成器（`scripts/generate-incidents.mjs`），从 JSON 记录同步更新首页画廊、浏览页列表与独立详情页
- **内容导入工具**：Python 3 脚本（`scripts/import-post.py`），解析 `.docx` / `.pages` 帖子上传许可并自动提取内联主图与时间线配图（图片格式与尺寸校验调用 macOS `sips`）
- **字体与视觉资产**：本地打包思源黑体（Source Han Sans SC）WOFF2 字体子集（Regular / Medium / Bold），无外部字体 CDN 请求；视频、图片、SVG Logo 与作者头像全部随仓本地提供
- **第三方交互组件与库**：
  - [Morphicons](https://github.com/guillermohdez/morphicons)（`assets/vendor/morphicons-dom.min.js`）：首页视频声音切换图标形变
  - [React Bits](https://reactbits.dev/) 改编组件：手风琴画廊（Accordion Gallery）、封面文字扰动（Scrambled Text）、分类液滴过渡（Gooey Nav）、左侧刻度目录（Line Sidebar）
- **自动化测试**：Node.js 内置测试运行器（`node:test`）、Python `unittest`，以及基于 Playwright + Google Chrome 的端到端页面回归测试（可选）

---

## 功能特性

- **首页三段式结构（`index.html`）**

| 区域 | 内容与交互 |
| --- | --- |
| 视频封面 | V1 短片《一次成功的修复》默认静音循环播放；鼠标靠近「一切正常」等状态文案时触发局部字符扰动并还原；左下角切换声音（Morphicons 图标形变），右下角「事故档案」直达浏览页。 |
| 事故现场 | 加载时随机打乱记录顺序，每个分类最多预览 5 条；支持悬停、聚焦或方向键切换展开面板，点击卡片原位展开详情；「点击查看更多」进入完整浏览页。 |
| 关于本系统 | 植物线稿插画配实验室介绍与署名。当前「连锁反应」时间线随各条事故详情展示，早期首页时间线保留在 Git 标签 `archive/chain-reaction`。 |

- **浏览页（`browse/index.html`）**
  - 桌面端从左到右依次为贴边记录目录、纵向帖子流与分类筛选栏；窄屏将目录与筛选置顶排列，顶栏「主页」返回视频封面。
  - **左侧刻度目录**（`assets/line-sidebar.js`）：使用思源黑体 Medium 单行截断显示标题，支持指针邻近位移反馈；点击条目时页面加速滑向对应帖子并减速停靠，滚动时自动高亮离顶栏最近的记录。
  - **六分类共用筛选**（`assets/browse.js`、`assets/category-motion.js`）：首页与浏览页共用「全部、小Linux、Live2D、网站/前端、硬件拆解、其他」六个分类，悬停显现跟随胶囊背景，切换时播放液滴过渡动画；浏览页会将不匹配的帖子与目录项向中线折叠收起，下方内容顺滑上移，各分类帖子保持等宽。
- **事故详情与原位弹层（`assets/incident-dialog.js`、`browse/incidents/<id>/index.html`）**
  - 点击首页或浏览页的记录卡片，通过原生 `<dialog>`、`<iframe>` 与 `document.startViewTransition` 从来源卡片原位展开详情（桌面居中弹层，窄屏贴底弹出）。
  - 详情页主图下方展示带日期与配图的「连锁反应」时间线；点击关闭按钮、遮罩或按 `Esc` 键平滑收回至原卡片，焦点返回触发链接且鼠标操作后不残留多余焦点框。
  - 每条记录同时生成完整静态页面，支持新标签页直达与无 JavaScript 环境完整阅读。
- **入场动效与无障碍支持**
  - 打开页面、主页与浏览页互切或从浏览器历史缓存返回时，视口内的标题、按钮、目录项与图片分别触发约 0.48 秒的横向错位信号故障入场并归位（`assets/page-entry.js`）。
  - 全面响应系统「减少动态效果」（`prefers-reduced-motion: reduce`）：自动跳过入场故障、文字扰动、液滴过渡、筛选折叠与详情变形动画，并暂停首页视频自动播放。
  - 提供「跳至事故现场 / 跳至事故记录」快捷链接、语义化 `aria-pressed` / `aria-current` 状态及无脚本回退能力。

---

## 页面架构与数据引用关系

网站采用**单一数据源驱动三处视图**的静态生成架构：每条事故 JSON 与其图片资源经 `scripts/generate-incidents.mjs` 编译，同步写入首页画廊、浏览页帖子流与独立详情页。

```mermaid
flowchart TB
  subgraph import_flow["内容与导入字段（Material/incidents/*.json）"]
    direction TB
    permit["帖子上传许可 (.docx / .pages)<br/>scripts/import-post.py"]
    gen(["静态生成与 Vite 构建<br/>generate-incidents.mjs"])
    f_title["标题 title"]
    f_summary["简介 summary"]
    f_image["主图与时间线配图 image / timeline"]
    f_author["始作俑者 author<br/>shalr / 小肥龙 / 小t"]
    f_tag["分类 tag"]
    f_date["发布日期 date"]
    permit --> gen
    gen --> f_title & f_summary & f_image & f_author & f_tag & f_date
  end

  subgraph home_page["主页（index.html）"]
    direction TB
    h_hero["视频封面 · V1 短片"]
    h_archive["事故档案入口"]
    h_filter["分类筛选"]
    h_cards["手风琴画廊（每类最多 5 张）"]
    h_more["点击查看更多"]
    h_about["关于本系统"]
  end

  subgraph browse_page["浏览页（browse/index.html）"]
    direction TB
    b_sidebar["左侧刻度目录"]
    b_filter["分类筛选与计数"]
    b_list["帖子流（头像 / 署名 / 日期 / 标题 / 简介 / 标签 / 主图）"]
  end

  subgraph detail_page["详情页（browse/incidents/<id>/index.html）"]
    direction TB
    d_modal["原位展开弹层 / 独立静态页"]
    d_meta["标题 / 始作俑者与头像 / 日期 / 分类标签"]
    d_body["正文与主图"]
    d_timeline["连锁反应时间线（日期 / 文字 / 配图）"]
    d_modal --> d_meta & d_body & d_timeline
  end

  f_title --> h_cards & b_sidebar & b_list & d_meta
  f_summary --> h_cards & b_list & d_body
  f_image --> h_cards & b_list & d_body & d_timeline
  f_author --> b_list & d_meta
  f_tag --> h_filter & b_filter & b_list & d_meta
  f_date --> h_cards & b_list & d_meta & d_timeline

  h_archive --> browse_page
  h_more --> browse_page
  h_cards --> d_modal
  b_list --> d_modal
```

> [!NOTE]
> 上图依据仓库根目录保留的原始架构图绘制；完整原始 Mermaid 源码与高清导出预览见 [`引用逻辑源文件`](./引用逻辑源文件) 与 [`引用逻辑.png`](./引用逻辑.png)。

---

## 目录结构

```text
shalr-error-web/
├── index.html                        # 首页入口（视频封面、事故现场画廊、关于本系统、详情 dialog）
├── browse/
│   ├── index.html                    # 浏览页入口（左侧目录、帖子流、分类筛选、详情 dialog）
│   └── incidents/                    # 生成的 10 个独立事故详情静态页（<slug>/index.html）
├── assets/
│   ├── home.css / home.js            # 首页样式、手风琴画廊与视频声音控制
│   ├── browse.css / browse.js        # 浏览页响应式布局、目录构建与分类折叠筛选
│   ├── incident.css                  # 独立详情页与时间线样式
│   ├── incident-dialog.css / .js     # 原位展开/收回详情弹层（View Transition + dialog）
│   ├── category-motion.js            # 首页与浏览页共用的胶囊悬停与液滴切换动效
│   ├── line-sidebar.js               # 浏览页左侧目录指针邻近反馈与加速停靠滚动
│   ├── page-entry.js                 # 逐元素 SVG 信号故障入场动效
│   ├── scrambled-text.js             # 封面文字指针扰动效果
│   ├── avatars/                      # 始作俑者头像（shalr.webp、小肥龙.webp、小t.webp）
│   ├── fonts/                        # 思源黑体 WOFF2 子集（regular / medium / bold）与 OFL.txt
│   ├── images/                       # 站点插画、视频封面帧及 10 篇事故档案的主图与时间线配图
│   ├── licenses/                     # 第三方组件授权原文（morphicons.txt、react-bits.txt）
│   └── vendor/
│       └── morphicons-dom.min.js     # Morphicons 运行时脚本
├── Material/
│   ├── incidents/                    # 10 份事故档案 JSON 数据源（*.json）
│   ├── error-shalr-V1-sfx.mp4        # 首页 V1 循环短片《一次成功的修复》（含音效）
│   ├── error.shalr-六页面预览.png      # 原始六页面视觉设计稿预览
│   └── 素枘生...草-矢量Logo.svg        # 实验室原创矢量 Logo
├── templates/
│   └── incident/index.html           # 事故详情页 HTML 模板
├── scripts/
│   ├── generate-incidents.mjs        # 事故静态页面与列表片段生成器
│   └── import-post.py                # 帖子上传许可（.docx / .pages）导入脚本
├── tests/
│   ├── generate.test.mjs             # 静态生成器与数据校验单元测试
│   ├── import-post.test.py           # 帖子上传许可解析与回滚单元测试
│   ├── home.test.cjs                 # 首页封面、画廊、筛选与响应式回归测试（Playwright）
│   ├── browse.test.cjs               # 浏览页入场、筛选折叠、目录滚动回归测试（Playwright）
│   └── incident.test.cjs             # 详情弹层展开收回、焦点管理与无 JS 回归测试（Playwright）
├── vite.config.mjs                   # Vite 7 MPA 配置（开发期热生成 + 构建期静态资源复制）
├── package.json / package-lock.json  # 项目元信息与 Vite 开发依赖
├── 帖子上传许可.docx                   # 事故帖子投稿与导入标准模板
├── 引用逻辑源文件                      # 页面与数据引用关系原始 Mermaid 源码
├── 引用逻辑.png                        # 页面与数据引用关系高清导出图
├── .gitignore                        # 忽略 .DS_Store、dist/、node_modules/ 等本地产物
├── LICENSE                           # MIT 开源许可证
└── README.md                         # 项目说明文档
```

### 代码职责速览

- `index.html` / `assets/home.css` / `assets/home.js`：首页三区块结构、V1 封面静音播放与声音形变按钮、按分类最多预览 5 条的随机手风琴画廊。
- `browse/index.html` / `assets/browse.css` / `assets/browse.js` / `assets/line-sidebar.js`：浏览页三栏布局、左侧目录同步高亮与平滑滚停、不匹配项折叠隐藏。
- `assets/incident-dialog.css` / `assets/incident-dialog.js` / `assets/incident.css`：首页与浏览页共用的 `<dialog>` 原位变形弹层及独立详情页排版。
- `assets/category-motion.js` / `assets/page-entry.js` / `assets/scrambled-text.js`：胶囊与液滴筛选动效、SVG 信号故障入场和封面文字扰动。
- `scripts/generate-incidents.mjs` / `scripts/import-post.py` / `vite.config.mjs`：许可解析入库、静态 HTML 片段重写、旧生成页清理与 Vite 多页构建。

---

## 原始设计资源说明

仓库随源码公开以下原创视觉与架构设计资产，供查阅设计规范或二次学习参考：

- **六页面视觉预览稿**：[`Material/error.shalr-六页面预览.png`](./Material/error.shalr-六页面预览.png) — 站点整体配色、版式与浏览页布局的原始视觉对照稿。
- **原创矢量图形**：[`Material/素枘生...草-矢量Logo.svg`](./Material/素枘生...草-矢量Logo.svg)（顶栏与标签页图标）、[`assets/images/about-botanical.svg`](./assets/images/about-botanical.svg)（「关于本系统」植物线稿插画）。
- **首页封面短片**：[`Material/error-shalr-V1-sfx.mp4`](./Material/error-shalr-V1-sfx.mp4) 与封面预览帧 [`assets/images/hero-poster.webp`](./assets/images/hero-poster.webp)。
- **架构引用逻辑源文件**：[`引用逻辑源文件`](./引用逻辑源文件)（原始 Mermaid 源码）及导出大图 [`引用逻辑.png`](./引用逻辑.png)。

---

## 事故档案数据结构与内容导入

### 1. JSON 数据结构

每篇事故记录存放在 `Material/incidents/<slug>.json`（当前已收录 10 篇正式事故档案），文件名 `<slug>` 即永久 URL 标识（仅允许小写英文、数字及连字符）：

```json
{
  "title": "事故标题",
  "author": "shalr",
  "tag": "网站/前端",
  "date": "2026-12-05",
  "summary": "事故简介（同时用于首页预览、浏览页摘要与详情首段）",
  "image": {
    "file": "example-cover.png",
    "width": 1200,
    "height": 660,
    "alt": "主图替代文本"
  },
  "timeline": [
    {
      "label": "2026-12-05",
      "text": "节点说明文字",
      "image": "example-timeline-1.png"
    }
  ]
}
```

- **可选扩展字段**：生成器亦支持 `body`（补充正文段落数组）、`tags`（附加标签数组）、`order`（手动升序权重，缺省时按 `date` 降序再按 `slug` 升序排列），以及共享时间线 `chain` / `stage`。
- **许可字段与页面引用对应**：

| 字段 | 合法取值与页面引用 |
| --- | --- |
| `title` / `summary` / `image` / `date` | 首页画廊、浏览页帖子流与详情页共用；日期支持 `YYYY.MM.DD` 或 `YYYY-MM-DD`，页面统一展示为 `YYYY.MM.DD`。 |
| `tag` | 须为 `小Linux`、`Live2D`、`网站/前端`、`硬件拆解`、`其他` 之一（导入时自动将「其它」归一化为「其他」、将带空格的「小 Linux」归一化为「小Linux」）。 |
| `author` | 须为 `shalr`、`小肥龙`、`小t` 之一，对应 [`assets/avatars/`](./assets/avatars/) 下的同名 `.webp` 头像。 |
| `timeline` | 在详情页主图下方按顺序展示「连锁反应」节点的日期、文字与配图。 |

### 2. 从上传许可导入新帖子

复制根目录的 [`帖子上传许可.docx`](./帖子上传许可.docx)，按模板填写标题、简介、年份（`YYYY.MM.DD`）、一个 `tag` 和一位「始作俑者」，并以内联方式嵌入主图与可选的时间线配图（脚本亦支持直接传入 macOS Pages 文档 `.pages`）：

```bash
npm run import:post -- "/填写后的许可路径/帖子.docx" my-post
npm run generate
```

执行后会在 `Material/incidents/my-post.json` 写入记录、将提取的图片存入 `assets/images/`，并自动更新 `index.html`、`browse/index.html` 及生成 `browse/incidents/my-post/index.html`。

> [!NOTE]
> 修改带 `?v=` 查询参数的 CSS 或 JS 文件后，请将 `index.html`、`browse/index.html` 或 `templates/incident/index.html` 中对应引用的 `?v=` 更新为该文件 SHA-256 的前 8 位。

---

## 本地预览、构建、测试与部署

### 1. 本地预览

需要 Node.js 20+ 环境。在仓库根目录安装依赖并启动 Vite 开发服务器：

```bash
npm ci
npm run dev
```

开发模式会自动监听 `Material/incidents/*.json` 与 `templates/incident/index.html` 的变更并重新生成静态页。已提交的静态页面也可直接离线打开（例如在 macOS 执行 `open index.html` 或 `open browse/index.html`）。

### 2. 生产构建

```bash
npm run build
npm run preview
```

`npm run build` 会先执行事故静态页生成，再由 Vite 将首页、浏览页、全部事故详情页与 `assets/`、`Material/` 所需本地资源输出至 `dist/`。

### 3. 自动化测试

- **生成器与许可导入单元测试**（无额外浏览器依赖）：

```bash
node --test tests/generate.test.mjs
python3 tests/import-post.test.py
```

- **端到端页面回归测试**（可选，需本机已安装 Playwright 与 Google Chrome）：

```bash
node --test tests/home.test.cjs tests/browse.test.cjs tests/incident.test.cjs
```

### 4. 线上部署

- **Cloudflare Pages（正式站采用）**：
  - GitHub 仓库：`yyshalr/shalr-error-web`
  - 生产分支：`main`
  - 框架预设：无
  - 构建命令（Build command）：`npm run build`
  - 构建输出目录（Build output directory）：`dist`
  - 根目录（Root directory）：留空
  - 正式域名：`error.shalr.asia`
- **Vercel / Netlify / 其他静态托管**：
  - 关联仓库并选择 `main` 分支，构建命令填 `npm run build`，输出目录填 `dist` 即可。
- **自托管服务器（Nginx / Caddy 等）**：
  - 执行 `npm run build` 后，将 `dist/` 目录内容直接作为静态站点根目录提供服务。

---

## 许可证

本项目原创源码及设计资源（含 HTML / CSS / JavaScript 原创代码、Node.js 与 Python 工具脚本、原始视觉预览稿、原创矢量 Logo 与插画、封面短片及架构源文件）统一采用 [MIT License](./LICENSE) 授权。仓库的 MIT 标识仅覆盖上述原创部分，不覆盖具有独立许可条件的第三方资源。

项目中引用、随仓分发或改编的第三方组件库、字体及其他素材遵循其各自的原始许可证：

- **React Bits 组件改编**（手风琴画廊 `Accordion Gallery`、文字扰动 `Scrambled Text`、分类液滴导航 `Gooey Nav`、左侧刻度目录 `Line Sidebar`，Copyright © 2026 David Haz）：遵循 **MIT + Commons Clause License Condition v1.0**，完整许可原文见 [`assets/licenses/react-bits.txt`](./assets/licenses/react-bits.txt)。根据 Commons Clause 条款，可将相关代码作为网站、应用或产品的一部分自由使用与分发，但不得将组件本身单独或打包出售、再许可或转售。
- **Morphicons**（`assets/vendor/morphicons-dom.min.js`，Copyright © 2026 Guillermo）：遵循 **MIT License**，完整许可原文见 [`assets/licenses/morphicons.txt`](./assets/licenses/morphicons.txt)。
- **思源黑体（Source Han Sans SC）字体子集**（`assets/fonts/regular.woff2`、`assets/fonts/medium.woff2`、`assets/fonts/bold.woff2`，Copyright 2014-2025 Adobe）：遵循 **SIL Open Font License Version 1.1**，完整许可原文见 [`assets/fonts/OFL.txt`](./assets/fonts/OFL.txt)。
