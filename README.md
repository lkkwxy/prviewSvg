# image-preview

本地图片预览服务。传入任意项目路径，递归列出其中**未被 git 忽略**的所有图片
（SVG 及位图），在网页上按格式过滤、搜索，点击图片即可复制其相对路径。

## 安装为全局命令

别人安装（无需克隆仓库，直接从 GitHub 装）：

```bash
npm install -g github:lkkwxy/image-preview
```

本地开发安装（在克隆下来的项目目录内执行）：

```bash
npm install -g .   # 复制安装，与源目录解耦；改完代码重跑此命令更新
# 或
npm link           # 软链安装，依赖源目录保持原位
```

卸载：`npm uninstall -g image-preview`

之后在任意项目目录运行（不带参数即预览**当前目录**）：

```bash
cd ~/code/my-app
image-preview
# 浏览器打开提示的地址。端口默认 5179，被占用时自动 +1 重试
```

## 使用

```bash
image-preview [目标项目路径] [--port 5179]
```

- 省略路径时使用当前工作目录
- 指定端口被占用时自动顺延（最多重试 50 次），实际端口以启动日志为准

也可直接用 node 运行：

```bash
node server.js [目标项目路径] [--port 5179]
```

## 功能

- 递归扫描目标目录下所有子目录
- 目标是 git 仓库时遵循 `.gitignore`（基于 `git ls-files`）；否则遍历目录并跳过 `.git`、`node_modules`
- 支持格式：svg / png / jpg / jpeg / gif / webp / avif / bmp / ico
- 顶部按格式多选过滤、按路径/文件名搜索
- **点击任意图片即复制其相对项目根目录的路径**（带提示）
- 零第三方依赖，纯 Node 运行
