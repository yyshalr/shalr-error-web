# error.shalr · 奇思妙想实验室事故档案

一座记录实验失误、绕过的弯路和意外发现的静态网站。主页用视频和画廊预览事故，浏览页点开记录即可阅读图文详情和相关时间线。网站用 HTML、CSS 和原生 JavaScript 展示内容，由 Vite 构建。视频、图片和字体随项目提供。[访问线上站点](https://error.shalr.asia/)

## 首页结构

| 区域 | 内容与交互 |
| --- | --- |
| 视频封面 | V1 短片《一次成功的修复》默认静音循环播放。鼠标靠近「一切正常」时，文字短暂扰动。左下角切换声音，右下角「事故档案」直达浏览页。 |
| 事故现场 | 手风琴画廊支持悬停、方向键和触屏点按。加载时打乱记录顺序，再按所选分类分页，每页最多 5 条。有多页时可点页码或「点击查看更多」翻页。 |
| 关于本系统 | 植物线稿配实验室介绍与署名。早期「连锁反应」时间线封存在 Git 标签 `archive/chain-reaction`，供详情页开发时查阅。 |

首页的卡片内容、排版和交互分别见 [index.html](index.html)、[home.css](assets/home.css) 和 [home.js](assets/home.js)。原始首页委托和设计素材分别见 [markdown/](markdown/) 和 [Material/](Material/)。

## 浏览页

桌面从左到右依次是贴边的记录目录、帖子和分类筛选。窄屏把目录和筛选放在帖子上方。顶部「主页」返回视频封面。[浏览页源码](browse/index.html) · [响应式布局](assets/browse.css)

- 左侧目录用思源黑体 Medium 显示单行标题，超长时显示省略号。点击可跳到对应帖子，滚动时刻度高亮离顶栏最近的记录。[目录交互](assets/line-sidebar.js) · [Line Sidebar 原组件](https://reactbits.dev/components/line-sidebar)
- 两页共用「全部、小Linux、Live2D、网站/前端、硬件拆解、其他」六个筛选项。悬停出现胶囊背景，点选时播放液滴过渡。浏览页会把不匹配的帖子和目录项从上下向中线收起，下方内容随之上移，各分类的帖子保持等宽。[浏览页筛选](assets/browse.js) · [共用按钮动效](assets/category-motion.js)
- 点击帖子会在原页弹出详情，主图下接该实验的「连锁反应」时间线，着色节点对应当前记录。点击关闭、遮罩或按 Esc 回到原位置。标题链接也能在新标签页打开完整的静态详情。

## 维护事故详情

每条事故在 [Material/incidents/](Material/incidents/) 下有一个 JSON，文件名决定详情地址，例如 `k17.json` 对应 `/browse/incidents/k17/`。参照 [K17 记录](Material/incidents/k17.json) 填写标题、分类、署名、日期、排序、标签、摘要、正文段落和主图。图片来自 `assets/images/`。

同一实验的记录可共用一份[时间线](Material/incidents/chains/)。`chain` 填时间线文件名（省略扩展名），`stage` 填当前节点的 `label`。单条记录可省略这两个字段。排版统一在[详情模板](templates/incident/index.html)和[详情样式](assets/incident.css)中维护。

运行 `npm run dev` 或 `npm run build` 会从 JSON 生成浏览页列表和每条记录的详情 HTML，更新目录及分类计数。运行 `npm run generate` 可单独刷新静态文件，生成后的 `browse/` 随内容一起提交，支持离线打开。首页画廊仍由 [首页精选](index.html#incident-list)管理。

## 入场动效

打开页面或在主页与浏览页之间切换时，视口内的标题、按钮、目录项和图片各自出现横向矩形错位与青紫色边，约 0.48 秒后归位。从浏览器历史缓存返回时也会重播。开启系统「减少动态效果」会跳过入场、液滴和筛选折叠动画，并暂停首页视频自动播放。[入场脚本](assets/page-entry.js)

## 本地预览

开发时在项目根目录安装依赖并启动 Vite。编辑记录或详情模板后，静态文件会随之更新。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，访问 `/browse/` 即可测试弹层。离线查看已生成的版本可直接执行 `open browse/index.html`。

## Cloudflare Pages 部署

Pages 已关联私有仓库 [yyshalr/web.error.shalr](https://github.com/yyshalr/web.error.shalr)。推送到生产分支 `master` 后会自动部署。默认地址为 [error-jlk.pages.dev](https://error-jlk.pages.dev/)，正式域名为 [error.shalr.asia](https://error.shalr.asia/)。

| 设置项 | 填写值 |
| --- | --- |
| 生产分支 | `master` |
| 框架预设 | 无 |
| 建议构建命令 | `npm run build` |
| 构建输出目录 | `dist` |
| 根目录（高级） | 留空，使用仓库根目录 |
| 环境变量 | 无 |

Vite 把首页、浏览页、各条详情与所需本地资源写入 `dist/`。此前的 Pages 复制命令也可发布已提交的 `browse/` 静态文件。更新带版本号的样式或脚本后，将引用它的源码或模板中的 `?v=` 更新为文件 SHA-256 的前 8 位。

## 验证

在已安装 Google Chrome、Node.js 和 Playwright 的环境中，从仓库根目录运行页面回归和生成器测试。

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

2026-11-19，本地 Vite 构建及 20 项测试通过。覆盖首页与浏览页原有交互、详情弹层、关闭后恢复焦点、窄屏连续阅读、关闭 JavaScript 后直接打开详情，以及从 JSON 生成和更新记录。手机真机尚未验收。
