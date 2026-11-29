# TypeQuest · 打字大冒险

面向 10–15 岁的网页打字游戏：教学板块系统练指法，冒险板块在植物、魔法、赛车三个世界里闯关，自由练习随时任选玩法。

> v3 正在 `main` 上开发，尚未发布；最后的 v2 版本是 `v2.4.1`（Python + 原生 JS），保留在 `v2` 分支。

## 开发

需要 Node.js 24+，推荐 26 LTS。

```bash
npm install
npm run dev          # 开发服务器（仅本机访问）
npm test             # 单元测试（Vitest）
npm run typecheck    # 类型检查（vue-tsc）
npm run build        # 构建到 dist/
```

技术栈：Vite + Vue 3 + TypeScript。练习内容和玩法配置在 `src/content/`。

## 许可证

MIT License。Archivo Black 字体采用 SIL Open Font License 1.1，见 `src/assets/fonts/ArchivoBlack-OFL.txt`。
