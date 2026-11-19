# error.shalr · 奇思妙想实验室事故档案

一座记录实验失误、绕过的弯路和意外发现的静态网站。主页用视频和画廊预览事故，浏览页点开记录即可阅读图文详情和相关时间线。网站用 HTML、CSS 和原生 JavaScript 展示内容，由 Vite 构建。视频、图片和字体随项目提供。[访问线上站点](https://error.shalr.asia/)

## 首页结构

| 区域 | 内容与交互 |
| --- | --- |
| 视频封面 | V1 短片《一次成功的修复》默认静音循环播放。鼠标靠近「一切正常」时，文字短暂扰动。左下角切换声音，右下角「事故档案」直达浏览页。 |
| 事故现场 | 加载时打乱记录顺序，每个分类最多预览 5 条。悬停或用方向键可切换预览，点击卡片打开详情。「点击查看更多」进入完整浏览页。 |
| 关于本系统 | 植物线稿配实验室介绍与署名。当前「连锁反应」时间线随事故详情展示，早期首页时间线保存在 Git 标签 `archive/chain-reaction`。 |

首页卡片取自[事故记录](Material/incidents/)。[首页样式](assets/home.css)和[交互脚本](assets/home.js)负责展示。原始首页委托和设计素材分别见 [markdown/](markdown/) 和 [Material/](Material/)。

## 浏览页

桌面从左到右依次是贴边的记录目录、帖子和分类筛选。窄屏把目录和筛选放在帖子上方。顶部「主页」返回视频封面。[浏览页源码](browse/index.html) · [响应式布局](assets/browse.css)

- 左侧目录用思源黑体 Medium 显示单行标题，超长时显示省略号。点选标题后，页面加速滑向对应帖子，再减速停靠。开启「减少动态效果」时直接定位。滚动时刻度高亮离顶栏最近的记录。[目录交互](assets/line-sidebar.js) · [Line Sidebar 原组件](https://reactbits.dev/components/line-sidebar)
- 两页共用「全部、小Linux、Live2D、网站/前端、硬件拆解、其他」六个筛选项。悬停出现胶囊背景，点选时播放液滴过渡。浏览页会把不匹配的帖子和目录项从上下向中线收起，下方内容随之上移，各分类的帖子保持等宽。[浏览页筛选](assets/browse.js) · [共用按钮动效](assets/category-motion.js)
- 点选记录后，详情从来源卡片原位展开。桌面在居中弹层阅读，窄屏弹层贴在视窗底部。记录附有时间线时，它出现在主图下方，有当前阶段的记录会高亮对应节点。点击关闭、遮罩或按 Esc，详情收回至原卡片，焦点返回触发链接。标题链接也能在新标签页打开完整的静态详情。[详情交互](assets/incident-dialog.js)

## 从上传许可添加帖子

复制[帖子上传许可.pages](帖子上传许可.pages)，填写标题、简介、发布日期（`YYYY.MM.DD`）、一个 `tag` 和一位「始作俑者」，在图片栏嵌入主图。需要时间线时，为每个节点填写日期、文字并嵌入对应图片。

```sh
npm run import:post -- "/填写后的许可路径/帖子.pages" my-post
npm run generate
```

最后一个参数是帖子的永久标识，只用小写英文、数字及分隔用的连字符。示例会生成 `Material/incidents/my-post.json`，详情地址为 `/browse/incidents/my-post/`。导入工具在 macOS 上运行，读取 `.pages` 时使用本机 Pages，也可直接传入 Pages 导出的 `.docx`。图片在文档中使用内联布局，时间线配图放在对应节点所在行或紧接的空行。许可原件保存在发布目录之外。

| 许可字段 | 页面引用 |
| --- | --- |
| 标题、简介、主图、年份 | 首页预览、浏览页帖子与详情共用；年份按许可中的完整日期展示。 |
| tag | 作为首页和浏览页的筛选分类，并显示在帖子和详情中。许可的「其它」在网站统一显示为「其他」。 |
| 始作俑者 | 决定浏览页帖子与详情的署名和头像。[头像目录](assets/avatars/)按姓名保存 `小肥龙.webp`、`shalr.webp`、`小t.webp`。 |
| 时间线 | 在详情主图下方按填写顺序展示日期、文字和图片。已有分镜记录也可共用[归档时间线](Material/incidents/chains/)。 |

[生成器](scripts/generate-incidents.mjs)读取事故记录和[详情模板](templates/incident/index.html)，更新首页画廊、浏览页列表，并为每条记录生成 `browse/incidents/<id>/index.html`。运行 `npm run dev` 会监听记录和模板变化，`npm run build` 会重新生成并构建发布目录。首页和 `browse/` 的生成结果随数据一起提交，可直接离线打开。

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

若「事故档案」打开后显示无样式首页，先检查发布产物是否包含 `dist/browse/index.html`，再核对线上返回的 HTML。首次上线时就遇到了这个问题，修复步骤与两次验收结果见[开发与上线记录](markdown/2026-11-19-开发与上线记录.md)。

## 验证

在本机从仓库根目录运行页面、生成器与许可导入测试。页面回归使用 Google Chrome 和 Playwright。

```sh
node --test tests/*.test.cjs tests/*.test.mjs
python3 tests/import-post.test.py
```

2026-11-19，功能版本 `6dd482b` 的 25 项页面及生成器测试、4 项许可导入测试全部通过。此前还验证过本地 Vite 构建，并在临时站点用填写并嵌图的 Pages 许可核对了三处页面引用、作者头像、时间线图序和日期。手机真机尚未验收。
