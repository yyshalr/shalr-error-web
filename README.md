# error.shalr · 奇思妙想实验室事故档案

一座记录实验失误、绕过的弯路和意外发现的静态网站。首页由 HTML、CSS 和原生 JavaScript 构成，视频、图片和字体均随项目提供。[访问线上站点](https://error.shalr.asia/)

## 首页结构

| 区域 | 内容与交互 |
| --- | --- |
| 视频封面 | V1 短片《一次成功的修复》铺满首屏，默认静音循环播放。中央是带字符扰动效果的「一切正常」，左下角可切换声音，右下角「事故档案」直接打开[浏览页](browse/index.html)。开启系统「减少动态效果」后，首页暂停自动播放并关闭文字扰动。 |
| 事故现场 | 手风琴画廊支持鼠标悬停、键盘方向键和触屏点按。每次加载时打乱记录顺序，翻页时保持稳定。每页最多 5 条，下方每个圆点代表一页，当前页显示为胶囊。现有 5 条；添加第 6 条后，可用圆点或右上角「点击查看更多」翻页。分类按钮筛选当前画廊，并使用与浏览页相同的液滴过渡。筛选后按该分类的记录数分页。 |
| 关于本系统 | 植物线稿配实验室介绍与署名。早期「连锁反应」时间线封存在 Git 标签 `archive/chain-reaction`，供详情页开发时查阅。 |

页面结构与记录内容在 [index.html](index.html)，排版在 [assets/home.css](assets/home.css)，画廊和声音控件在 [assets/home.js](assets/home.js)。原始委托在 [markdown/](markdown/)，六页面参考图、Logo 和 V1 原片在 [Material/](Material/)。

浏览页右侧可按类别筛选。左侧目录列出当前可见的事故记录，点击标题可跳至相应记录。刻度与指针动效改编自 [React Bits Line Sidebar](https://reactbits.dev/components/line-sidebar)，使用项目内的原生 JavaScript。顶部「主页」返回原有静态首页。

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

首次发布浏览页前，将 Pages 控制台的构建命令更新为上方版本，以便将 `browse/` 一同复制到发布目录。更新首页样式或脚本后，在引用该文件的 HTML 中同步更新 `?v=` 值。版本号取文件 SHA-256 的前 8 位，便于 Safari 在部署后加载新版。

## 版本状态

下表记录 2026-11-19 的首页功能版本。

| 位置 | 功能提交 | 状态 |
| --- | --- | --- |
| GitHub `master` 与线上站点 | `6bfd87d` | 视频背景右键显示普通页面菜单。已在正式域名用 Safari 27.3 验证，Chrome 回归测试通过。 |
| 本地 `master` | `1d3ef8e` | 将同样的右键处理扩展到首屏 Logo 和「事故档案」入口，保留点击与键盘跳转。按本轮约定，仅本地提交，未实测、未部署。 |
