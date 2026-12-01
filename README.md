# TypeQuest · 打字大冒险

面向 10–15 岁的网页打字游戏：教学板块系统练指法，冒险板块在植物、魔法、赛车三个世界里闯关，自由练习随时任选玩法。

> 当前版本 v3.0.0，更新记录见 `docs/CHANGELOG.md`。v2（`v2.4.1`，Python + 原生 JS）保留在 `v2` 分支。

## 界面

冒险首页：三个世界与当前关卡

![冒险首页](docs/images/adventure.png)

植物防御：打出僵尸头顶的单词击退它们

![植物防御](docs/images/defense.png)

教学课：目标键、屏幕键盘与手指提示

![教学课](docs/images/lesson.png)

## 开发

需要 Node.js 24+，推荐 26 LTS。前端读取 `amplify_outputs.json` 里的登录与数据接口配置：首次开发先按 `docs/DEPLOYMENT.md` 设好环境变量，用 `npx ampx sandbox` 部署个人后端并生成这个文件。

```bash
npm install
npm run dev          # 开发服务器（仅本机访问）
npm test             # 单元测试（Vitest）
npm run test:e2e     # 端到端测试（Playwright，使用本机 Chrome）
npm run typecheck    # 类型检查（vue-tsc）
npm run build        # 构建到 dist/
```

技术栈：Vite + Vue 3 + TypeScript，后端是 Amplify Gen 2（`amplify/`）。课程、关卡、词库和短文在 `src/content/`，各玩法的规则在 `src/game/modes/`。

## 许可证

MIT License。Archivo Black 字体采用 SIL Open Font License 1.1，见 `src/assets/fonts/ArchivoBlack-OFL.txt`。
