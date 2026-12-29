<div align="center">

**简体中文**　·　[English](README.en.md)

# Aincrad · AI 协作工作台

**一句需求，一个工作群，从分工到交付。**

<p>
  <img src="docs/team/dragon-build.gif" width="16%" alt="GPT 龙娘 · 制作模型">
  <img src="docs/team/claude-work.gif" width="16%" alt="Claude 修女 · 工作中">
  <img src="docs/team/asuna-wait.gif" width="18%" alt="Asuna · 等待成员回传">
  <img src="docs/team/whale-done.gif" width="16%" alt="DeepSeek 鲸鱼 · 庆祝完成">
  <img src="docs/team/gemini-connect.gif" width="16%" alt="Gemini · 连接中挥手">
</p>

[![最新版本](https://img.shields.io/github/v/release/Natsuyoi/Aincrad?label=Release&color=7357D9&style=flat-square)](https://github.com/Natsuyoi/Aincrad/releases/latest)
![Windows x64](https://img.shields.io/badge/Windows-x64-52649B?style=flat-square)
![模型接入](https://img.shields.io/badge/API%20%C2%B7%20CLI-Ollama-287E79?style=flat-square)

[**下载 Windows 版**](https://github.com/Natsuyoi/Aincrad/releases/latest)　·　[安装指南](INSTALL.md)　·　[上手体验](#start)　·　[技术架构](docs/architecture.md)

</div>

Aincrad 是一款 Windows 多智能体工作台。把 API、命令行助手和本地模型接入同一个工作群，**让一个成员动手，另一个成员找漏洞，Asuna 跟进修订并交付**。你可以只看结论，也可以展开协作记录，核对每次修改和测试。

[看开发实录](#case)　·　[了解协作流程](#workflow)　·　[配置模型](#models)　·　[阅读工程设计](#engineering)

<a id="case"></a>

## 16 秒看懂跨模型协作 · Pulse 任务调度器

**原有 3 项测试全绿，部署却排在测试前面。** Pulse 按输入顺序分批，忽略了任务依赖。它只生成执行计划，不会真的部署服务。

![16 秒开发实录：Asuna 派单、Codex 修复依赖调度、DeepSeek Harness 要求补测、复审与交付](docs/pulse.gif)

| 阶段 | 团队做了什么 |
| :--- | :--- |
| 分工与修复 | Asuna 分派开发、测试和审查。Codex 用拓扑排序重写调度器：先构建，再并行测试与静态检查，最后部署。 |
| 独立审查 | 首轮 10 项通过。DeepSeek Harness 在第二轮验收前提出：两个独立任务交换输入顺序后，还能同批执行并保持各自的输入顺序吗？ |
| 补测与交付 | Codex 补上正反两组断言。复审通过后，Asuna 写回并回读 3 个文件。 |

**同一套回归测试：旧版失败 7 项，修复后 11/11 通过。** 另用独立的 DFS 实现核对全部 4,096 张四节点无自环有向图：543 张无环图分批正确，3,553 张含环图全部被拒绝。

*16 秒剪辑，含真实工作群截图、代码摘录和验证结果。Asuna、QA 和开发使用 Codex；审查由 DeepSeek Harness 调用本地 Ollama 上的 Qwen 完成。*

[调度算法](examples/pulse/schedule.mjs) · [回归测试](examples/pulse/schedule.regression.test.mjs) · [独立验证](examples/pulse/exhaustive.mjs) · [本地复现](#pulse-run)

<a id="pulse-run"></a>

<details>
<summary><b>不接入 AI，运行 Pulse 示例</b></summary>

在仓库根目录执行，需 Node.js 22.12+。这里验证的是已交付的代码，不会重新调用模型。

~~~sh
cd examples/pulse
node demo.mjs
node --test
node exhaustive.mjs
~~~

</details>

<a id="workflow"></a>

## 从哪里开始？

| 我想做什么 | 在工作台里怎么做 |
| :--- | :--- |
| 先试一次协作 | 给 Asuna [接入一个模型](#models)，让不同成员共用它。需要跨模型复核时，再单独指定审查服务。 |
| 修改已有代码 | 选择项目目录，限定可修改范围和验收条件。检查副本中的测试输出与 Git Diff，再决定是否写回。 |
| 起草一份文档 | 让一人起草，另一人核对关键事实，在群里收取[最终文档](docs/event-notice.md)。 |
| 继续上次的工作 | 在项目会话中用 Tab 采纳下一步建议。个人偏好放入成员记忆，团队约定存入项目知识库。 |

<details>
<summary>展开界面演示 · 审查员如何发现重复取消的边界情况</summary>

用户要求检查并发预约和取消后的名额恢复。初稿覆盖了这两点，审查员又追问了一句：**如果用户连续点两次取消，名额会多加一次吗？**

![工作群演示：Nova 起草，Kai 退回补充重复取消检查，Asuna 交付三条验收标准](docs/team-review.gif)

*18 秒 · v1.1.0 界面演示。实际运行桌面端和协作流程，模型回复使用[固定测试样本](tests/smoke.cjs)，便于复现退回与复审。*

[查看交付界面](docs/flow.png) · [展开协作记录](docs/review.png) · [观看文档协作演示](docs/aincrad-workflow.gif)

</details>

<a id="start"></a>

## 快速开始

**v1.1.1** · Gemini 新增六状态动画。已选用 Gemini 的成员无需重新绑定。

1. **安装。** 从 [Releases](https://github.com/Natsuyoi/Aincrad/releases/latest) 下载 Windows x64 安装包和校验文件。安装包尚未签名，请先按[安装指南](INSTALL.md)核对 SHA-256。
2. **连接模型。** 打开「模型服务」，给 Asuna 绑定一个可用服务。先用一个模型体验不同岗位，再按需给执行和审查成员分别绑定模型。
3. **新建工作群。** 选好成员，发出第一条需求。需要保存文件时，再选择项目目录并设置权限。

可以从这句话开始：

> 周五 16:00–16:30 暂停文件上传，下载不受影响。请起草一则 80 字以内的维护通知，另一位成员核对时间和影响范围，Asuna 把定稿发在这里。

<a id="models"></a>

### 可以接入哪些 AI？

| 接入方式 | 可选服务 | 准备工作 |
| :--- | :--- | :--- |
| 模型 API | OpenAI Chat Completions、Anthropic Messages 及兼容服务 | 选择提供商，或填写自定义地址、协议、模型与凭据 |
| 本机客户端 | Codex CLI、DeepSeek Harness | 安装并登录相应客户端，选择可执行文件 |
| 本地推理 | Ollama | 启动本地服务并准备模型 |

**角色不等于模型。** 一个 API 可以供多位成员使用；如果希望不同模型互相检查，请分别绑定服务。形象也可以独立选择，不会改变模型路由。

<details>
<summary><b>自定义团队 · 人设、动态形象与权限</b></summary>

你可以按岗位招募成员，在 Markdown 文件中调整说话习惯、职责与工作方式，单独设置项目读写、终端和插件权限。成员离开后，记忆可以归档，供新成员按需继承。

Asuna 提供经典和工坊两套形象。成员形象库提供 7 款动态形象，也支持上传并裁切头像。右侧展示区会随发言和任务阶段切换。

![Aincrad 成员编辑与动态形象库](docs/team.png)

</details>

> [!NOTE]
> 会话与记忆保存在本机。选择外部模型后，任务和相关上下文会发送给相应服务，可能产生费用。只向可信项目和工具开放文件与终端权限。

<a id="engineering"></a>

## 工程设计

**Electron · React · TypeScript · Node.js · SQLite**

Aincrad 把规划交给模型，把权限、流程状态和交付条件交给程序。这样即使模型返回了不完整的计划，工作台也能检查、回退或停止。

| 关键问题 | 实现方式 |
| :--- | :--- |
| 如何避免任务派错人？ | [多智能体调度](desktop/dispatch.cjs)校验模型生成的 JSON 分工计划，检查候选成员与自审冲突；无效时按能力规则回退。 |
| 如何控制长对话的上下文？ | [检索增强生成](desktop/memory.cjs)先区分成员与项目，再匹配中文二、三字片段和英文词，结合置顶权重选取最多 4 条记录。 |
| 如何让模型使用工具？ | [Skills 与 MCP](desktop/tools.cjs)提供可用工具目录，工作台校验模型选择并将执行结果送回流程。 |
| 如何确认代码真的修好了？ | [验收逻辑](desktop/evidence.cjs)核对测试证据，修订后重新验证，避免沿用旧版的通过结果。 |
| 如何从中断处继续？ | [工作流状态机](desktop/workflow.cjs)将阶段和产物写入 SQLite，结合服务状态和授权策略恢复未完成的阶段。 |

[阅读架构图与设计取舍 →](docs/architecture.md)

<details>
<summary><b>从源码启动、测试与构建 Windows 安装包</b></summary>

在 Windows x64 上安装 Node.js 22.12+，然后在仓库根目录运行：

~~~powershell
npm ci
npm test
npm start
~~~

v1.1.0 在 Node.js 22.22.0 下通过了 84 项工作台测试。覆盖[派单与返工](tests/group.test.mjs)、[限流恢复](tests/flow.test.mjs)、[记忆隔离](tests/memory.test.mjs)和[浏览器验收](tests/web.test.mjs)。这些数字反映工程测试结果，不代表模型准确率。

构建安装包另需 Python 3.11+ 和 .NET Framework 4.x 的 x64 C# 编译器。退出应用后执行：

~~~powershell
npm run portable
python windows/installer.py
~~~

产物位于 release 目录。第三方许可见安装目录 NOTICE.txt、Electron 和 desktop/kit/LICENSES.txt。

</details>
