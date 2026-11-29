# TypeQuest · 打字大冒险

给孩子的网页打字练习游戏：四种玩法练速度和准确率，成绩进排行榜。

## 玩法

- 📝 **经典模式**：打完一段短文，看速度（WPM）和准确率
- 📚 **单词模式**：限时内打尽量多的单词
- 🏎️ **赛车追逐**：打字驱动赛车，和三辆 AI 车比谁先冲线
- 🌱 **植物防御**：打出僵尸身上的单词，让植物炮手击退它们

每局结束有结算面板；右上角 🏆 打开排行榜，按模式查看前 10 名。五套主题（复古街机、星际探险、海底世界、漫画超英、糖果），带音效和背景音乐。手机和平板可以用软键盘打字。

## 快速开始

需要 Python 3.11+ 和 [uv](https://docs.astral.sh/uv/)。

```bash
git clone https://github.com/aleck31/keyboard-game
cd keyboard-game
./run.sh
```

打开 http://localhost:8000 。服务器默认只允许本机访问；要让同一局域网的手机或平板来玩，用 `HOST=0.0.0.0 ./run.sh` 启动，再用电脑的局域网 IP 访问。

## 开发

```bash
uv run uvicorn main:app --reload     # 开发服务器（http://localhost:8000，API 文档在 /docs）
uv run tests/test_api.py             # 后端 API 测试
uv run tests/test_frontend.py        # 浏览器冒烟测试（需要 Chrome）
```

前端是 Vue 3（CDN 引入）加原生 JavaScript，无需构建；后端是 FastAPI，配置和练习内容在 `data/`，成绩写入 `userdata/`。部署见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)，版本记录见 [docs/CHANGELOG.md](docs/CHANGELOG.md)。

## 许可证

MIT License
