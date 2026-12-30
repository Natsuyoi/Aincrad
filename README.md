# Aincrad 2.0 · 社区版

[English](README.en.md) · [Windows x64 安装包](https://github.com/Natsuyoi/Aincrad/releases/tag/v2.0.0) · [演示](docs/demo.md) · [从源码构建](docs/build.md)

在一个桌面工作台里打开项目、切换对话、分配审查任务并回看执行过程。按 **Ctrl+K** 就能查找命令、项目和会话。

![社区版空白工作台，左侧为任务、团队、模型和项目入口](docs/screenshots/workspace.png)

## 从一个小项目开始

1. 按[安装说明](docs/windows.md)核对 SHA-256，运行安装包，打开安装目录中的 `Start-Aincrad.cmd`。
2. 在「偏好设置 → 模型与路由」里选择已运行的本机 Ollama 模型，或用自己的 API 地址和凭据添加服务。安装包不含模型、账号或额度。
3. 打开一个可丢弃的项目副本。先让模型提出测试计划，再检查要发送的文件和授权请求。通过「任务」查看执行记录。

## 版本边界

2.0 接替本仓库的 1.x。旧版提交与标签保留。社区版使用独立目录，不会导入旧版资料。语音助手 Asuna 可通过环境变量 `AINCRAD_LOCAL_MODEL` 指定本机 Ollama 的完整模型名，重启后生效。

公开包不含私人角色素材、私人音色、模型权重、个人配置或账号桥接。涉及专用 CLI、原生 PTY、外部审查服务的入口需要另外集成，不能直接复现个人版全链路。使用云服务前请阅读[隐私说明](docs/privacy.md)。

## 开发与许可

Windows x64 · Node 24 · Python 3.11+。应用界面目前为简体中文。复用了 [Orca](https://github.com/stablyai/orca) 的工作台组件及本项目 1.x 的模型与工具代码。见 [MIT](LICENSE)、[xterm](src/packages/xterm/LICENSE) 和 [第三方声明](notices)。

### 与 Asuna 语音对话

打开「团队」，选择 Asuna，点击语音对话并确认开启麦克风。需 Windows 中文识别和语音合成组件及本机 Ollama。未指定模型时使用检测到的首个本机对话模型。播放时仍可插话；空识别会恢复播报，连续静音 60 秒自动结束；失焦、手动结束、8 轮或 5 分钟即停止。社区版不含个人音色。

左下角 Asuna → 偏好设置可更换本机头像、对话麦克风和人设。仅导入有权使用的图片。社区版不附带个人版素材或私人提示词。真人插话验收尚未通过。
