# error.shalr · 奇思妙想实验室事故档案

一座记录实验失误、绕过的弯路和意外发现的静态网站。主页用视频和画廊预览事故，浏览页提供完整记录。两页均由 HTML、CSS 和原生 JavaScript 构成，视频、图片和字体随项目提供。[访问线上站点](https://error.shalr.asia/)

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
- 现有 5 条记录，署名行右侧用 `YYYY.MM.DD` 显示收录日期。新增记录时，在浏览页的 `#records` 中添加带唯一 `id`、`data-category`、标题和日期的 `article`。左侧目录和分类计数会自动生成。需要在主页预览的记录，再加入首页的 `#incident-list`。[浏览页记录](browse/index.html) · [首页画廊](index.html#incident-list)

## 入场动效

打开页面或在主页与浏览页之间切换时，视口内的标题、按钮、目录项和图片各自出现横向矩形错位与青紫色边，约 0.48 秒后归位。从浏览器历史缓存返回时也会重播。开启系统「减少动态效果」会跳过入场、液滴和筛选折叠动画，并暂停首页视频自动播放。[入场脚本](assets/page-entry.js)

## 本地预览

在项目根目录执行 `open index.html` 即可用 macOS 默认浏览器查看。也可以用 Python 启动本地 HTTP 服务。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[本地首页](http://127.0.0.1:8000/)或[浏览页](http://127.0.0.1:8000/browse/)，按 `Ctrl+C` 停止服务。

## Cloudflare Pages 部署

Pages 已关联私有仓库 [yyshalr/web.error.shalr](https://github.com/yyshalr/web.error.shalr)。推送到生产分支 `master` 后会自动部署。默认地址为 [error-jlk.pages.dev](https://error-jlk.pages.dev/)，正式域名为 [error.shalr.asia](https://error.shalr.asia/)。

| 设置项 | 填写值 |
| --- | --- |
| 生产分支 | `master` |
| 框架预设 | 无 |
| 构建命令 | 使用下方整行命令 |
| 构建输出目录 | `dist` |
| 根目录（高级） | 留空，使用仓库根目录 |
| 环境变量 | 无 |

```sh
mkdir -p dist/Material && cp -R index.html browse assets dist/ && cp Material/error-shalr-V1-sfx.mp4 'Material/素枘生...草-矢量Logo.svg' dist/Material/
```

Pages 的构建命令需要包含 `browse/`，否则首屏「事故档案」的目标页面不会出现在发布目录中。更新带版本号的样式或脚本后，将引用它的每份 HTML 中的 `?v=` 更新为文件 SHA-256 的前 8 位。

## 验证

在已安装 Google Chrome、Node.js 和 Playwright 的环境中，从仓库根目录运行两页的回归测试。

```sh
node --test tests/home.test.cjs tests/browse.test.cjs
```

2026-11-19，使用本地 HTTP 服务加载按上述 Pages 命令生成的 `dist`，Chrome 的 16 项回归全部通过。覆盖首页视频与画廊、两页跳转、分类筛选、目录定位、逐元素入场及「减少动态效果」。桌面与窄屏布局由浏览器测试覆盖，手机真机尚未验收。
