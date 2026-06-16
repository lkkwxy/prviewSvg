# prviewSvg — 本地图片预览服务

## 目标
启动一个本地服务，传入任意项目路径，递归列出该项目下所有「未被 git 忽略」的图片
（SVG 及位图），在网页上按格式过滤、搜索、点击复制相对路径。

## 运行
```bash
node server.js <目标项目路径> [--port 5179]
```

## 结构约定
- `server.js`     —— 纯 Node http 服务，无第三方依赖
- `public/index.html` —— 单文件前端（内联 CSS/JS）
- 不引入框架与构建步骤；保持零依赖、可直接 `node` 运行

## 取图规则
- 目标是 git 仓库：用 `git ls-files --cached --others --exclude-standard` 取未忽略文件
- 非 git 仓库：递归遍历，跳过 `.git`、`node_modules`
- 仅保留扩展名属于 IMAGE_EXTS 的文件

## 安全
- `/file/*` 路由必须做路径越界校验，解析后的绝对路径必须仍在目标根目录内
