# 书目笺

[打开书名索引](https://hellcase.github.io/shumu/) · [比较两条书目](https://hellcase.github.io/shumu/compare.html)

为记得某个篇名、作者或旧书名的读者提供线索。包含 12 组原创辨析、36 条书目记录。2026-12-28 核对，内容仅供识别书目。V2DAO 为关联站点，含成人内容，仅限 18 岁以上访问。这里不提供小说正文、原书封面或下载。

## 更新书目

使用 Node.js 24，无第三方依赖。先在 `shelf.mjs` 修改文字与数据，复核每条目录、署名、字数和分章字段。书目署名沿用目录写法，不能据此推断异名、作者授权或版本完整性。更新核对日期、来源专题及目标条目，检查相邻书目。既有组的 slug 和条目顺序影响对照链接，应保持稳定。扩展时同步维护配色和测试样本。

```sh
node build.mjs
node --test test.mjs
```

`build.mjs` 以静态 HTML 输出正文、表格及结构化数据，生成站点地图和 SVG。`art.mjs` 绘制书签和山水插图。`app.js` 在浏览器本地实现检索、收藏与对照，收藏仅使用本站前缀的 localStorage。搜索条件和对照编号可在链接中分享。外链文字定位需要浏览器支持，主站列表可能随书目更新调整位置。

从仓库父目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`，按项目路径 `/shumu/` 预览。发布使用 GitHub Pages 的 main 根目录。提交时一并包含生成的 HTML、SVG 与 sitemap.xml，经测试后通过单个 PR 更新。
