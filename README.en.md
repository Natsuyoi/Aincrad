<div align="center">

[简体中文](README.md)　·　**English**

# Aincrad · A desktop workspace for AI teams

**One request. One team chat. From assignment to reviewed work.**

<p>
  <img src="docs/team/dragon-build.gif" width="16%" alt="GPT Dragon building a model">
  <img src="docs/team/claude-work.gif" width="16%" alt="Claude reading at work">
  <img src="docs/team/asuna-wait.gif" width="18%" alt="Asuna waiting for teammates">
  <img src="docs/team/whale-done.gif" width="16%" alt="DeepSeek celebrating completion">
  <img src="docs/team/gemini-connect.gif" width="16%" alt="Gemini waving while connecting">
</p>

[![Latest release](https://img.shields.io/github/v/release/Natsuyoi/Aincrad?label=Release&color=7357D9&style=flat-square)](https://github.com/Natsuyoi/Aincrad/releases/latest)
![Windows x64](https://img.shields.io/badge/Windows-x64-52649B?style=flat-square)
![Model connections](https://img.shields.io/badge/API%20%C2%B7%20CLI-Ollama-287E79?style=flat-square)

[**Download for Windows**](https://github.com/Natsuyoi/Aincrad/releases/latest) · [Installation (中文)](INSTALL.md) · [Quick start](#start) · [Architecture (中文)](docs/architecture.md)

</div>

Aincrad is a multi-agent workspace for Windows. Bring APIs, CLI assistants, and local models into one chat. **One member builds, another reviews, and Asuna follows up on revisions.** Read the final answer or expand the history to inspect changes and test results.

[Watch a real task](#case) · [Follow the workflow](#workflow) · [Connect models](#models) · [Explore the design](#engineering)

<a id="case"></a>

## A cross-model code review in 16 seconds · Pulse

**All three original tests passed, yet deployment came before testing.** Pulse grouped tasks by input order instead of dependencies. It produces execution plans, not live deployments.

![16-second walkthrough of planning, code changes, review, additional tests, and delivery](docs/pulse.gif)

| Stage | What the team did |
| :--- | :--- |
| Plan and fix | Asuna assigned development, testing, and review. Codex implemented a topological sort: build first, test and lint in parallel, then deploy. |
| Independent review | Ten tests passed. DeepSeek Harness raised a question before the second round: if two independent tasks swap input order, will they still share a batch and retain the new order? |
| Revise and deliver | Codex added assertions for both orders. After review, Asuna wrote three files and read them back. |

**The same suite caught seven failures before the fix and passed 11/11 afterward.** A separate DFS verifier checked all 4,096 directed graphs without self-loops on four labeled vertices: 543 DAGs were batched correctly and all 3,553 cyclic graphs were rejected.

*16-second edit of real workspace captures, code excerpts, and verification results. Asuna, QA, and development used Codex. DeepSeek Harness reviewed the changes using local Qwen via Ollama.*

[Scheduler](examples/pulse/schedule.mjs) · [Regression tests](examples/pulse/schedule.regression.test.mjs) · [Independent verifier](examples/pulse/exhaustive.mjs) · [Run locally](#pulse-run)

<a id="pulse-run"></a>

<details>
<summary><b>Run Pulse without an AI account</b></summary>

From the repository root, use Node.js 22.12 or later. This tests the delivered code without calling a model.

~~~sh
cd examples/pulse
node demo.mjs
node --test
node exhaustive.mjs
~~~

</details>

<a id="workflow"></a>

## Choose a starting point

| Goal | In the workspace |
| :--- | :--- |
| Try a team with one model | [Connect one service](#models) to Asuna and share it across roles. Assign a separate reviewer model when you want a second perspective. |
| Change existing code | Select a project, limit the scope, and define acceptance criteria. Inspect test output and the Git diff from the working copy before writing back. |
| Draft a document | Ask one member to draft and another to check the facts. Collect the [final document](docs/event-notice.md) in chat. |
| Resume a project | Press Tab to accept the next suggestion. Keep preferences in member memory and shared decisions in project knowledge. |

<details>
<summary>Watch the interface demo · How a reviewer spotted a duplicate cancellation</summary>

The team was asked to check concurrent bookings and seat availability after cancellation. The first draft covered both. The reviewer spotted another case: **if someone clicks Cancel twice, does the system return two seats?**

![Nova drafts the checklist, Kai requests a duplicate-cancellation test, and Asuna delivers three acceptance criteria](docs/team-review.gif)

*18 seconds · v1.1.0 walkthrough. The desktop app runs the actual workflow with [scripted model responses](tests/smoke.cjs) so the revision cycle is reproducible.*

[Final delivery](docs/flow.png) · [Review history](docs/review.png) · [Document workflow](docs/aincrad-workflow.gif)

</details>

<a id="start"></a>

## Quick start

**v1.1.1** · Gemini now has six animated states. Existing Gemini selections carry over.

1. **Install.** Download the Windows x64 installer and SHA256SUMS.txt from [Releases](https://github.com/Natsuyoi/Aincrad/releases/latest). The installer is unsigned. Run `Get-FileHash .\Aincrad-1.1.1-Setup.exe -Algorithm SHA256` in PowerShell, adjusting the filename to match your download. Compare the result with the published checksum before running it.
2. **Connect a model.** Open Model Services (模型服务) and assign a service to Asuna. Start with a single model or connect separate models for drafting and review.
3. **Create a group.** Select New Group (新建工作群), choose members, and send your first request. Select a project folder and grant permissions when you want the team to save files.

Try this prompt:

> Uploads will pause on Friday from 16:00 to 16:30. Downloads are unaffected. Draft a maintenance notice in under 50 words. Have another member check the timing and scope, then post the final copy here.

<a id="models"></a>

### Supported connections

| Connection | Options | What you need |
| :--- | :--- | :--- |
| Model API | OpenAI Chat Completions, Anthropic Messages, and compatible services | Choose a provider or enter an endpoint, protocol, model, and credentials. |
| Installed clients | Codex CLI, DeepSeek Harness | Install the client, sign in, and select its executable. |
| Local inference | Ollama | Start the local service and install a model. |

**A role is not a model.** Several members can share one API. For cross-model review, assign different models to the author and reviewer. Changing an avatar does not change model routing.

<details>
<summary><b>Customize the team · Personas, animated avatars, and permissions</b></summary>

Recruit by role, edit each member’s Markdown persona, and set permissions for project files, terminal commands, and plugins. When a member leaves, archive their memory and optionally assign it to a new member.

Asuna has Classic and Workshop appearances. Choose from seven animated member avatars or upload and crop your own portrait. The side panel follows the active speaker and task stage.

![Member settings and animated avatar gallery](docs/team.png)

</details>

> [!NOTE]
> Conversations and memory are stored locally. External models receive the task and relevant context, and their providers may charge for usage. Grant file and terminal access only to trusted projects and tools.

<a id="engineering"></a>

## Engineering

**Electron · React · TypeScript · Node.js · SQLite**

The model proposes a plan. The application enforces permissions, tracks progress, and decides whether the work meets the delivery criteria. If a plan is incomplete, the application can fall back to rules or stop.

| Question | Design |
| :--- | :--- |
| Who should do the work? | The [dispatcher](desktop/dispatch.cjs) validates the model’s JSON plan, checks group membership, prevents self-review, and falls back to skill-based assignment. |
| How does context stay focused? | [Lexical retrieval](desktop/memory.cjs) scopes records by member or project, matches Chinese character pairs and triples or English words, and selects up to four results using relevance and pinning. |
| How are tools called? | [Skills and MCP](desktop/tools.cjs) expose a tool catalog. The application validates the selection and returns results to the workflow. |
| What proves a fix works? | [Evidence checks](desktop/evidence.cjs) examine test results and require fresh verification after edits rather than reusing an earlier pass. |
| What happens after an interruption? | The [workflow engine](desktop/workflow.cjs) saves stages and outputs in SQLite and resumes unfinished work according to service availability and permissions. |

[Architecture diagram and trade-offs (中文) →](docs/architecture.md)

<details>
<summary><b>Run from source, test, and build the Windows installer</b></summary>

Install Node.js 22.12 or later on Windows x64. From the repository root, run:

~~~powershell
npm ci
npm test
npm start
~~~

Release 1.1.0 passed 84 workspace tests on Node.js 22.22.0. Coverage includes [assignment and revisions](tests/group.test.mjs), [rate-limit recovery](tests/flow.test.mjs), [memory isolation](tests/memory.test.mjs), and [browser checks](tests/web.test.mjs). These counts measure software tests, not model accuracy.

Building the installer also requires Python 3.11+ and the .NET Framework 4.x x64 C# compiler. Close the application, then run:

~~~powershell
npm run portable
python windows/installer.py
~~~

Builds appear in the release directory. See NOTICE.txt, Electron’s license files, and desktop/kit/LICENSES.txt in the installation folder for third-party notices.

</details>
