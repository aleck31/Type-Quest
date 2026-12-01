# 部署指南（v3）

`npm run build` 生成纯静态站点到 `dist/`，可放到任何支持 HTTPS 的静态托管。正式环境使用 Amplify Gen 2：Amplify Hosting 从 GitHub `main` 构建，`amplify.yml` 先用 `ampx pipeline-deploy` 部署 `amplify/` 后端（进度同步与排行榜的 Amplify Data），再构建前端。登录用已有的 Cognito user pool，其 ID 与应用运行的网址通过 Amplify 应用环境变量 `TQ_REGION`、`TQ_USER_POOL_ID`、`TQ_USER_POOL_CLIENT_ID`、`TQ_OAUTH_DOMAIN`、`TQ_APP_ORIGINS`（逗号分隔，需与 client 的回调地址一致）提供；构建角色需要 `AmplifyBackendDeployFullAccess`。

本地开发时，在 shell 里设好同样的变量，用 `npx ampx sandbox` 部署个人后端并生成 `amplify_outputs.json`。

本地预览构建结果：

```bash
npm run build
npm run preview      # 仅本机访问
```

v2 的部署方式（Python + uvicorn）见 `v2` 分支上的本文件。

访客模式默认开启：不登录也能玩，进度存在本机，登录后并入账号。正式使用时在 Amplify 应用环境变量里设 `VITE_REQUIRE_SIGN_IN=1` 并重新部署，所有页面都会先要求登录，记录只保存在账号里。
