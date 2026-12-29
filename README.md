# Aincrad · 多智能体协作工作台

**在工作群里提一次需求，让 AI 分工、审查、返工，最后交付一份能检查的成果。**

Aincrad 是一款 Windows 桌面应用。你选定项目和可用的模型，助理 Asuna 负责派单、传递上下文和汇总结果。你可以直接看交付，也可以展开记录，查看谁做了什么、哪里被退回、最后通过了哪些测试。

[下载 Windows 版](https://github.com/Natsuyoi/Aincrad/releases/latest) · [安装与校验](INSTALL.md) · [运行示例](examples/seatflow/README.md) · [技术实现](#engineering)

## 33 秒看一次跨模型修复

> 活动只有两个名额，重复报名却挤占了名额。请修好报名和候补逻辑，补上回归测试。

![Asuna 派单，Codex 修改代码，DeepSeek Harness 复核，补测后写回项目](docs/seatflow.gif)

| 输入顺序：小林、阿乐、小林、小雨 | 已报名 | 候补 |
| :--- | :--- | :--- |
| 修复前 | 小林、阿乐、小林 | — |
| 修复后 | 小林、阿乐 | 小雨 |

这次由 **Codex 开发，DeepSeek Harness 通过本地 Ollama 复核**。首轮 10 项测试已通过，但任务要求再检查一轮边界情况。Codex 补充了一个用例，最终 **11 项测试通过，3 个文件写回项目**。[查看实现](examples/seatflow/seats.mjs) · [查看回归测试](examples/seatflow/registration.test.mjs)

## 还能做什么？

- **写文档**：让编辑起草、审查员核对事实，Asuna 定稿并保存 Markdown。[18 秒演示](docs/aincrad-workflow.gif) · [交付原文](docs/event-notice.md)
- **改项目**：识别 React、Vue、FastAPI、Django 等项目特征。对支持的任务，在副本里修改代码、运行测试，再查看 Git Diff 和验收结果。
- **组织团队**：一个模型可以分饰多个角色，也可以为开发、审查分别接入 API、本机 CLI 或 Ollama。不同角色不一定代表不同模型。

<a id="engineering"></a>

## AI 如何协作

**Electron · React · TypeScript · Node.js · SQLite**

| 技术 | 在 Aincrad 中解决的问题 |
| :--- | :--- |
| [多智能体编排](desktop/dispatch.cjs) | 大模型根据需求和成员专长生成 JSON 分工计划。程序校验成员身份，阻止执行者自审；计划无效时按能力规则派单。 |
| [检索增强生成（RAG）](desktop/memory.cjs) | 将成员记忆和项目知识分开存储。按中文短语、英文词和置顶权重检索，最多选取 4 条记录补充上下文。 |
| [工具调用与 MCP](desktop/tools.cjs) | 模型从可用目录中选择技能和工具，工作台校验选择并调用工具，接回执行结果。 |
| [交叉审查与自动返工](desktop/contracts.cjs) | 模型负责提出问题，程序负责[核对测试证据](desktop/evidence.cjs)。修改后重新验证，避免拿上一版的通过记录交付。 |
| [多模型路由与断点续跑](desktop/workflow.cjs) | SQLite 保存阶段产物。服务限流时，按授权切换备用服务或等待恢复，从未完成的阶段继续。 |

## 快速体验

**不配模型，先验证示例。** 在仓库根目录使用 Node.js 22.12+ 运行以下命令。它们只运行已交付的代码，不会调用 AI。

~~~sh
cd examples/seatflow
node demo.mjs
node --test
~~~

**体验完整工作群。** 安装后在「模型服务」接入 API 或本地 Ollama，给 Asuna 和成员绑定服务。选择项目目录，新建工作群，试着发一句：

> 请编辑和审查员分工，Asuna 定稿。在项目里保存一份 Markdown 发布清单，按安装、启动、回滚分组，每项写明操作和预期结果。

会话和记忆保存在本机。使用外部模型时，任务和相关上下文会发送给所选服务，可能产生费用。请只授权可信项目。

<details>
<summary>工程验证与源码运行</summary>

在 Windows、Node.js 22.22.0 下，仓库的 83 项 Node.js 测试和 SeatFlow 的 11 项示例测试分别通过。覆盖[派单与需求变更](tests/group.test.mjs)、[限流恢复](tests/flow.test.mjs)、[记忆隔离](tests/memory.test.mjs)和[浏览器验收](tests/web.test.mjs)。测试数量不代表模型准确率。

在仓库根目录安装依赖并启动：

~~~powershell
npm ci
npm test
node --test tests/updates.test.mjs
npm start
~~~

构建 Windows x64 安装包还需 Python 3.11+ 和 .NET Framework 4.x 的 x64 C# 编译器。退出应用后运行：

~~~powershell
npm run portable
python windows/installer.py
~~~

产物位于 release 目录。安装包未签名，请先按[安装说明](INSTALL.md)核对 SHA-256。第三方许可见安装目录 NOTICE.txt、Electron 和 desktop/kit/LICENSES.txt。

</details>
