<div align="center">

# 奇思妙想实验室事故站 · error.shalr

**记录实验室的每一次失误、绕过的弯路与意外发现**

基于统一 JSON 数据源与 Vite 7 多页构建的静态事故档案站——一份数据同时生成首页手风琴画廊、全量档案浏览页与独立图文详情页，支持原生详情弹层与本地投稿导入。

<p>
  <a href="./LICENSE"><img src="https://assets.shalr.asia/badges/mit.svg" alt="License: MIT" height="44"></a>
  <img src="https://assets.shalr.asia/badges/badge.svg?label=STATUS&value=Live&color=coral" alt="Status: Live" height="44">
  <img src="https://assets.shalr.asia/badges/javascript.svg" alt="Language: JavaScript" height="44">
  <img src="https://assets.shalr.asia/badges/badge.svg?label=BUILD&value=Vite%207&color=lilac" alt="Build: Vite 7" height="44">
</p>

<p>
  简体中文 · <a href="./README.en.md">English</a>
</p>

<p>
  <a href="#效果展示">效果展示</a> ·
  <a href="#核心特性">核心特性</a> ·
  <a href="#页面结构">页面结构</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#兼容性与已知限制">兼容性与已知限制</a> ·
  <a href="#开源许可证">许可证</a>
</p>

<p>
  在线访问：<a href="https://error.shalr.asia">https://error.shalr.asia</a>
</p>

</div>

---

## 效果展示

<p align="center">
  <img src="./assets/images/hero-poster.webp" alt="error.shalr 首页封面短片《一次成功的修复》预览帧" width="100%">
</p>

> 上图为当前首页封面短片《一次成功的修复》的实际海报帧；早期六页面视觉设计稿（含部分未上线设想）可查看 [`Material/error.shalr-六页面预览.png`](./Material/error.shalr-六页面预览.png)，页面与数据引用关系图见 [`引用逻辑.png`](./引用逻辑.png)。

---

## 核心特性

- **单一 JSON 数据源驱动三处视图**：当前收录 10 篇正式事故记录，通过 [`scripts/generate-incidents.mjs`](./scripts/generate-incidents.mjs) 由同一批 JSON 同步生成首页画廊、全量浏览列表与独立详情页（共 12 个静态 HTML 页面），并自动维护静态资源 `?v=` 哈希。
- **短片封面与手风琴画廊**：首页循环播放默认静音（支持声音切换与 Morphicons 图标形变）的封面短片，下方以随机排列的手风琴画廊展示事故记录（每个筛选视图最多展示 5 条）。
- **分类筛选与刻度目录**：浏览页支持「全部」与五个内容分类（网站/前端、小Linux、其他、Live2D、硬件拆解）计数筛选，侧边配备刻度目录，支持锚点跳转、滚动高亮与加减速停靠。
- **详情弹层与独立直链并存**：在首页或浏览页点击卡片可通过原生 `<dialog>` 弹层阅读，同时每条事故均保留独立的 `/browse/incidents/<slug>/` 静态页面，兼顾分享与无脚本访问。
- **本地文档导入工具**：内置 Python 3 脚本，可将 `.docx`（以及 macOS 下的 `.pages`）投稿文档自动转为规范 JSON 与压缩配图。

---

## 页面结构

| 路径 | 页面说明 |
| --- | --- |
| `/` | 首页：封面短片《一次成功的修复》、随机手风琴事故画廊与「关于本系统」 |
| `/browse/` | 事故档案浏览页：全量帖子流、分类计数筛选与侧边刻度目录 |
| `/browse/incidents/<slug>/` | 独立事故详情页：作者、日期、分类、配图与「连锁反应」时间线 |

---

## 快速开始

### 环境要求

- **Node.js**：`^20.19.0 || >=22.12.0`（Vite 7 构建要求）
- **Python 3 + macOS `sips`**（可选）：仅在使用本地投稿导入脚本或运行 Python 导入测试时需要（直接导入 `.pages` 另需 Apple Pages）

### 安装、开发与构建

```bash
# 安装锁定依赖
npm ci

# 启动开发服务（自动生成页面并监听 JSON 与模板变化）
npm run dev

# 生产构建（更新静态页并输出完整站点至 dist/）
npm run build

# 预览 dist/ 生产构建产物
npm run preview
```

### 内容导入与页面重新生成

```bash
# 将投稿文档导入为 JSON 与图片资源
npm run import:post -- "/path/to/post.docx" my-post

# 根据最新事故数据重新生成首页、浏览页与详情页
npm run generate
```

> 若使用空白投稿表格，请参考仓内模板（切勿将含真实个人信息的许可文件提交至公开仓库）。

### 自动化测试

```bash
# 页面生成单元测试
node --test tests/generate.test.mjs

# 投稿导入测试（需 macOS 环境 sips）
python3 tests/import-post.test.py

# 可选浏览器回归测试（需外部安装 playwright 与本机 Google Chrome）
node --test tests/home.test.cjs tests/browse.test.cjs tests/incident.test.cjs
```

### 静态部署（Cloudflare Pages）

| 配置项 | 值 |
| --- | --- |
| **Production branch** | `main` |
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Custom domain** | `error.shalr.asia` |

---

## 兼容性与已知限制

- **离线与无脚本降级**：禁用 JavaScript 时，仍可通过「点击查看更多」访问 `/browse/` 及各条事故的独立详情页；封面「事故档案」按钮、分类筛选、刻度目录与详情弹层依赖 JavaScript。
- **浏览器渐进降级**：在不支持 View Transitions API 或开启「减少动态效果」的环境中，详情直接以弹层打开；缺少原生 `showModal()` 时自动回退为独立页面跳转；桌面浏览器测试目前面向 Chrome，Safari、Firefox 与移动真机尚未形成完整测试矩阵。
- **待实现功能与路由**：全文搜索、手动排序、评论功能及顶层自定义 `404.html` 尚未实现；Live2D 与硬件拆解分类目前暂无已发布记录。

---

## 开源许可证

- **原创源码与设计资源**：本项目原创代码及仓内声明的原创设计资源采用 [MIT License](./LICENSE) 开源（`Copyright (c) 2026 shalr_jrsh`）。
- **第三方组件、字体与事故素材**：
  - Morphicons 遵循 **MIT License**。
  - 思源黑体（本地 WOFF2 子集）遵循 **SIL OFL 1.1**（见 [`assets/fonts/OFL.txt`](./assets/fonts/OFL.txt)）。
  - React Bits 改编部分遵循 **MIT + Commons Clause License Condition v1.0**（原文见 [`assets/licenses/`](./assets/licenses/)），限制对组件本身的出售、再许可与单独再分发。
  - 事故图文若含第三方素材，其授权范围以对应素材说明为准。

---

## 关于奇思妙想实验室

本项目为 **奇思妙想实验室（shalr's little laboratory）** 事故档案站：

- 实验室主站：[https://www.shalr.asia](https://www.shalr.asia)
- 作品站（opus）：[https://opus.shalr.asia](https://opus.shalr.asia)
- 事故站（error）：[https://error.shalr.asia](https://error.shalr.asia)
- 猫猫徽章服务：[https://assets.shalr.asia](https://assets.shalr.asia)
