# prviewSvg

本地图片预览服务。传入任意项目路径，递归列出其中**未被 git 忽略**的所有图片
（SVG 及位图），在网页上按格式过滤、搜索，点击图片即可复制其相对路径。

## 使用

```bash
node server.js <目标项目路径> [--port 5179]
```

例如：

```bash
node server.js ~/code/my-app
# 然后浏览器打开 http://localhost:5179
```

## 功能

- 递归扫描目标目录下所有子目录
- 目标是 git 仓库时遵循 `.gitignore`（基于 `git ls-files`）；否则遍历目录并跳过 `.git`、`node_modules`
- 支持格式：svg / png / jpg / jpeg / gif / webp / avif / bmp / ico
- 顶部按格式多选过滤、按路径/文件名搜索
- **点击任意图片即复制其相对项目根目录的路径**（带提示）
- 零第三方依赖，纯 Node 运行
