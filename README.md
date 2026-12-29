<div align="center">

**简体中文**　·　[English](README.en.md)

# Aincrad · AI 协作工作台

**把需求发进工作群，Asuna 负责分工、跟进审查，把成果带回来。**

<p>
  <img src="docs/team/dragon-build.gif" width="16%" alt="GPT 龙娘 · 制作模型">
  <img src="docs/team/claude-work.gif" width="16%" alt="Claude 修女 · 工作中">
  <img src="docs/team/asuna-wait.gif" width="18%" alt="Asuna · 等待成员回传">
  <img src="docs/team/whale-done.gif" width="16%" alt="DeepSeek 鲸鱼 · 庆祝完成">
  <img src="src/avatar/characters/gemini-cat/base-chibi.webp" width="16%" alt="Gemini 猫娘">
</p>

[![最新版本](https://img.shields.io/github/v/release/Natsuyoi/Aincrad?label=Release&color=7357D9&style=flat-square)](https://github.com/Natsuyoi/Aincrad/releases/latest)
![Windows x64](https://img.shields.io/badge/Windows-x64-52649B?style=flat-square)
![模型接入](https://img.shields.io/badge/API%20%C2%B7%20CLI-Ollama-287E79?style=flat-square)

[**下载 Windows 版**](https://github.com/Natsuyoi/Aincrad/releases/latest)　·　[安装指南](INSTALL.md)　·　[上手体验](#start)　·　[技术架构](docs/architecture.md)

</div>

**Aincrad 是一款运行在 Windows 上的多智能体协作工作台。** 你可以把已有的模型 API、本机 AI 客户端和 Ollama 放进同一个项目。Asuna 是默认助理，负责把一句需求变成分工计划，跟进执行与复审，最后把结果交回原来的会话。

用多个 AI 做项目时，最费心的往往是交接：审查员看的是哪一版代码？上次发现的问题改了吗？这次测试跑过没有？Aincrad 把**需求、阶段产物、审查意见和验证结果**放在同一条任务记录里。平时只看交付，需要追溯时再展开。

[看开发实录](#case)　·　[了解协作流程](#workflow)　·　[配置模型](#models)　·　[阅读工程设计](#engineering)

<a id="case"></a>

## 12 秒看懂跨模型协作

![240 元的订单，直减 40 元还是打八五折？Codex 计算，DeepSeek Harness 复核，Asuna 交付](docs/price-check.gif)

**200 元 vs. 204 元**　Codex 比价，DeepSeek Harness 调用本地 Qwen 复核，Asuna 在工作群交付结论：选直减，省 4 元。

*真实任务画面节选，已压缩等待时间。复核使用 Ollama 本地模型，未调用 DeepSeek 云端 API。*

## 进阶案例 · 跨模型修复代码

> 活动只有两个名额，重复报名却占了两个位置。请修好报名和候补逻辑，补上回归测试。

![SeatFlow 开发实录：Asuna 派单，Codex 修改代码，DeepSeek Harness 复核](docs/seatflow.gif)

**33 秒 · SeatFlow 开发实录**　Asuna 拆解需求，Codex 修改代码，DeepSeek Harness 调用本地 Ollama 复核。首轮 10 项测试通过后，Codex 又补了一项边界用例。最终 **11 项测试通过，3 个文件写回项目**。

报名顺序是「小林、阿乐、小林、小雨」。修复后，重复报名不再占用名额：

| 结果 | 报名成功 | 候补 |
| :--- | :--- | :--- |
| 修复前 | 小林、阿乐、小林 | — |
| 修复后 | 小林、阿乐 | 小雨 |

[查看实现](examples/seatflow/seats.mjs) · [阅读回归测试](examples/seatflow/registration.test.mjs) · [在本机复现结果](examples/seatflow/README.md)

<a id="workflow"></a>

## 一条需求如何变成可验收的成果？

**01　确定范围**　只想讨论方案时，直接私聊或在群里提问。需要改文件时，先选项目目录，明确哪些文件可以改、什么结果算通过。项目目录决定工作位置，成员权限决定能做哪些操作。

**02　组队与分工**　Asuna 根据任务和成员专长提出计划。你可以给每位成员指定岗位、人设和模型。工作台检查候选人是否在群内，并避免由同一个成员执行和审查。一个模型可以承担多个角色，跨模型复核则需要不同的模型连接。

**03　执行与验证**　文档任务传递草稿和审查意见。代码任务可以识别 React、Vue、FastAPI 与 Django 等项目特征，在支持的环境中对副本运行测试或浏览器验收。检查 Git Diff 时，可以对照本轮测试结果判断变更是否符合要求。

**04　退回或交付**　审查指出缺口时，作者根据具体意见修订，再提交复核。遇到权限不足、服务限流或审查结论不明确时，工作台会记录原因，按配置暂停、等待或改用备用服务。最终结果回到原群，阶段记录默认折叠。

### 工作台里的三个空间

| 位置 | 用法 | 什么时候打开 |
| :--- | :--- | :--- |
| 项目与会话 | 按目录组织工作，置顶、归档、恢复会话 | 同时维护多个项目，或接着上次的讨论继续 |
| 工作群 | 查看当前发言者、任务阶段和审查记录，使用 Tab 采纳下一步建议 | 想知道工作卡在哪里，或需要补充要求 |
| 团队与记忆 | 调整岗位、模型、头像和 Markdown 人设，管理成员记忆与项目知识 | 个人偏好只交给对应成员，团队约定放进项目知识库 |

<details>
<summary><b>试一试：给现有项目补一个回归测试</b></summary>

在测试项目中选定目录，接入能运行开发任务的服务，再发送：

> 请先复现重复报名占用名额的问题，补一条修复前会失败的测试，再做最小修改。请另一位成员检查名额为零、重复报名和候补顺序。交付时列出修改文件、测试命令和结果，不要改动无关文件。

验收时看三件事：新增测试是否先失败再通过，候补顺序是否保持不变，最终差异里有没有无关修改。若缺少依赖或没有执行权限，应把未验证项单独列出。

</details>

## 在工作群里能做什么？

| 你想做的事 | 团队如何协作 |
| :--- | :--- |
| 给现有项目改代码 | 识别项目结构，在副本中修改和测试，检查 Git Diff 与验收结果。 |
| 写一份可以直接发出的通知 | 编辑起草，另一位成员核对日期、地点和限制条件，Asuna 汇总成 [Markdown 文档](docs/event-notice.md)。 |
| 找出方案里的遗漏 | 审查员给出具体反例，执行者按意见修订，再交回审查。结论含糊时不会直接判定通过。 |
| 接着上次的任务继续 | 从成员记忆和项目知识中检索相关约定。遇到限流，按授权切换备用服务或等待恢复。 |

### 看看一次退回是怎么发生的

用户要求检查并发预约和取消后的名额恢复。初稿覆盖了这两点，审查员又追问了一句：**如果用户连续点两次取消，名额会多加一次吗？**

![工作群演示：Nova 起草，Kai 退回补充重复取消检查，Asuna 交付三条验收标准](docs/team-review.gif)

*18 秒 · v1.1.0 界面演示。实际运行桌面端和协作流程，模型回复使用[固定测试样本](tests/smoke.cjs)，便于复现退回与复审。*

[查看交付界面](docs/flow.png) · [展开协作记录](docs/review.png) · [观看文档协作演示](docs/aincrad-workflow.gif)

<a id="start"></a>

## 快速开始

1. **安装。** 从 [Releases](https://github.com/Natsuyoi/Aincrad/releases/latest) 下载 Windows x64 安装包和校验文件。安装包尚未签名，请先按[安装指南](INSTALL.md)核对 SHA-256。
2. **连接模型。** 打开「模型服务」，给 Asuna 绑定一个可用服务。先用一个模型体验不同岗位，再按需给执行和审查成员分别绑定模型。
3. **新建工作群。** 选好成员，发出第一条需求。需要保存文件时，再选择项目目录并设置权限。

可以从这句话开始：

> 为一个报名系统写上线检查清单。请一位成员起草，另一位专门找反例。每条都写明操作和预期结果，最后由 Asuna 在群里交付。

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
<summary><b>不接入 AI，运行 SeatFlow 示例</b></summary>

在仓库根目录执行，需 Node.js 22.12+。这里验证的是已交付的代码，不会重新调用模型。

~~~sh
cd examples/seatflow
node demo.mjs
node --test
~~~

</details>

<details>
<summary><b>从源码启动、测试与构建 Windows 安装包</b></summary>

在 Windows x64 上安装 Node.js 22.12+，然后在仓库根目录运行：

~~~powershell
npm ci
npm test
npm start
~~~

v1.1.0 在 Node.js 22.22.0 下通过了 84 项工作台测试和 11 项 SeatFlow 示例测试。覆盖[派单与返工](tests/group.test.mjs)、[限流恢复](tests/flow.test.mjs)、[记忆隔离](tests/memory.test.mjs)和[浏览器验收](tests/web.test.mjs)。这些数字反映工程测试结果，不代表模型准确率。

构建安装包另需 Python 3.11+ 和 .NET Framework 4.x 的 x64 C# 编译器。退出应用后执行：

~~~powershell
npm run portable
python windows/installer.py
~~~

产物位于 release 目录。第三方许可见安装目录 NOTICE.txt、Electron 和 desktop/kit/LICENSES.txt。

</details>
