# 部署指南（v3）

`npm run build` 生成纯静态站点到 `dist/`，可放到任何支持 HTTPS 的静态托管。正式环境计划使用 Amplify Gen 2：Amplify Hosting 从 GitHub `main` 构建前端，登录与进度同步由同一仓库的 `amplify/` 后端提供（尚未接入）。

本地预览构建结果：

```bash
npm run build
npm run preview      # 仅本机访问
```

v2 的部署方式（Python + uvicorn）见 `v2` 分支上的本文件。
