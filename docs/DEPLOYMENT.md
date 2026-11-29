# 部署指南

## 启动

三种方式等价，默认都只监听 `127.0.0.1:8000`：

```bash
./run.sh                                   # 安装依赖并以 --reload 启动
uv run uvicorn main:app --reload           # 手动启动
uv run python main.py                      # 直接运行入口文件
```

- 游戏：http://localhost:8000
- API 文档：http://localhost:8000/docs

局域网内的手机、平板要访问时，用 `HOST=0.0.0.0 ./run.sh` 启动。这样同一网络的任何设备都能打开游戏并提交成绩；用完换回默认启动。

## 项目结构

```
keyboard-game/
├── main.py              # FastAPI 后端：API 与页面文件
├── index.html           # 游戏页面
├── css/                 # 样式与主题
├── js/                  # 前端逻辑
│   ├── components/      # Vue 组件（各模式界面、排行榜等）
│   ├── stores/          # GameStore 状态管理
│   └── utils/           # 日志、错误处理、性能监控
├── assets/images/       # 图标与插画
├── data/
│   ├── config/          # general / racing / defense 配置
│   └── content/         # 练习文本、单词、防御单词
├── userdata/            # 成绩记录（运行时生成，不入库）
├── tests/               # API 测试与浏览器冒烟测试
└── docs/                # 部署说明与更新日志
```

服务器只对外提供 `index.html`、`css/`、`js/`、`assets/` 和网站图标；源代码、配置和成绩文件不能通过网页访问。

## 配置

- `data/config/general.json`：默认模式、默认主题、音效开关
- `data/config/racing.json`：赛车难度、时限、AI 车速度、计分
- `data/config/defense.json`：植物防御难度、波数、僵尸类型

修改配置后刷新页面即可生效。

## 长期运行

API 没有身份验证，能访问到服务器的人都可以提交成绩。家用或局域网使用时保持默认的本机监听，需要外部访问时在前面加反向代理并按需限制来源。

### Systemd

```ini
[Unit]
Description=TypeQuest
After=network.target

[Service]
Type=simple
WorkingDirectory=/path/to/keyboard-game
ExecStart=/usr/local/bin/uv run --no-dev uvicorn main:app --host 127.0.0.1 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```
