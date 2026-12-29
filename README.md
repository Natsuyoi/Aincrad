# Aincrad · AI 多智能体协作工作台

**一句需求，多个 AI 分工。你看最终成果，也能追溯每一次修改。**

Aincrad 是一款 Windows 桌面应用。助理 Asuna 根据任务挑选成员，把执行和审查交给不同角色。审查发现遗漏，就带着意见退回修改；交付后，展开协作记录即可查看全过程。

[下载 Windows x64 · v1.1.0](https://github.com/Natsuyoi/Aincrad/releases/tag/v1.1.0)　·　[安装与升级](INSTALL.md)　·　[技术架构](docs/architecture.md)　·　[代码案例](examples/seatflow/README.md)

## 如果用户连续点了两次取消，名额会加两次吗？

用户只提出“检查并发预约和取消恢复”。Nova 写初稿，Kai 指出还缺重复取消的检查。修订后，Asuna 交付三条可验收的操作和预期。

![工作群从派单到退回、修订、复审和交付](docs/team-review.gif)

*新版界面演示 · 18 秒。实际运行桌面端和工作流，模型回复使用固定测试数据，便于[复现](tests/smoke.cjs)。下方另附真实跨模型开发案例。*

[查看交付界面](docs/flow.png) · [展开协作记录](docs/review.png) · [查看动态形象库](docs/team.png)

## v1.1.0 有什么新变化

- **团队更容易搭建**：按岗位招募，编辑 Markdown 人设，按成员分配权限，归档和继承记忆。
- **交付更容易检查**：聊天分色，长记录可折叠。审查结论含糊时不直接交付，支持失败重试和 Tab 采纳下一步建议。
- **成员状态看得见**：Asuna 可切换经典与工坊形象，另有 7 款动态成员形象。工作群跟随发言和任务状态切换展示。

## 真实案例 · 33 秒看懂一次跨模型修复（早期版本）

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

在 Windows、Node.js 22.22.0 下，仓库的 84 项 Node.js 测试和 SeatFlow 的 11 项示例测试分别通过。覆盖[派单与需求变更](tests/group.test.mjs)、[限流恢复](tests/flow.test.mjs)、[记忆隔离](tests/memory.test.mjs)和[浏览器验收](tests/web.test.mjs)。测试数量不代表模型准确率。

在仓库根目录安装依赖并启动：

~~~powershell
npm ci
npm test
npm start
~~~

构建 Windows x64 安装包还需 Python 3.11+ 和 .NET Framework 4.x 的 x64 C# 编译器。退出应用后运行：

~~~powershell
npm run portable
python windows/installer.py
~~~

产物位于 release 目录。安装包未签名，请先按[安装说明](INSTALL.md)核对 SHA-256。第三方许可见安装目录 NOTICE.txt、Electron 和 desktop/kit/LICENSES.txt。

</details>
