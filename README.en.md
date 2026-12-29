<div align="center">

[简体中文](README.md)　·　**English**

# Aincrad · A desktop workspace for AI teams

**Post a request in the group chat. Asuna assigns the work, coordinates reviews, and brings back the result.**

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

**Aincrad is a multi-agent workspace for Windows.** Bring model APIs, installed AI clients, and local Ollama models into one project. Asuna, the default coordinator, turns a request into a plan, tracks revisions, and returns the result to the original conversation.

Handoffs are where details get lost. Which patch did the reviewer see? Did the author address the last objection? Were the tests run again? Aincrad keeps **the request, intermediate work, review comments, and verification results** in one task record. Read the result first and expand the history when you need the evidence.

[Watch a real task](#case) · [Follow the workflow](#workflow) · [Connect models](#models) · [Explore the design](#engineering)

<a id="case"></a>

## Pulse · Why did deployment come before testing?

The scheduler trusted input order. Put deployment first and it would run ahead of its prerequisites. All three original tests passed.

![16-second walkthrough of planning, code changes, review, additional tests, and delivery](docs/pulse.gif)

**Correct plan:** build → test and lint in parallel → deploy. Pulse plans batches; it does not deploy services.

Asuna assigned development, test design, and review by specialty. Codex implemented Kahn’s algorithm and the first 10 tests passed. The two-round review called for a missing case. DeepSeek Harness asked whether two independent tasks would stay in one batch. Codex added assertions for both input orders. After re-review, Asuna wrote three files back and verified their contents.

| Check | Result |
| :--- | :--- |
| Same regression suite | 7 failures before the fix → all 11 tests passed afterward |
| Independent check after delivery | A DFS oracle checked every directed graph on four labeled vertices without self-loops: 543 DAGs scheduled correctly and 3,553 cyclic graphs rejected. |

[Scheduler](examples/pulse/schedule.mjs) · [Regression tests](examples/pulse/schedule.regression.test.mjs) · [Independent verifier](examples/pulse/exhaustive.mjs) · [Run locally](#pulse-run)

*16-second edit of real workspace captures, code excerpts, and verification results. Asuna, QA, and development used Codex. DeepSeek Harness reviewed the changes using local Qwen via Ollama.*

<a id="workflow"></a>

## From request to acceptance

**01　Set the scope.** Use a private chat or group conversation to discuss an idea. For file changes, choose a project folder and define what may change and what success looks like. The folder sets the working location; permissions control available operations.

**02　Assign roles.** Asuna proposes a plan based on the request and the skills of available members. Each member can have a role, persona, and model. The dispatcher checks group membership and prevents the author from reviewing their own work. One model can play several roles; cross-model review requires different models.

**03　Run and verify.** Document tasks pass drafts and feedback between members. For code tasks, the workspace recognizes project signals for React, Vue, FastAPI, and Django. In supported environments it can run tests or browser checks on a working copy. Compare the Git diff with the latest test evidence.

**04　Revise or deliver.** When a reviewer finds a gap, the author revises the work and submits it again. Missing permissions, rate limits, and unclear verdicts are recorded. Depending on the issue and policy, the workflow pauses, waits, or uses a fallback. The result appears in the original group with the activity log collapsed.

### Three places to work

| Area | What it contains | When to use it |
| :--- | :--- | :--- |
| Projects and conversations | Folders, pinned chats, archives, and restored threads | Switch projects or pick up a previous discussion. |
| Group chat | Active speaker, task stage, review trail, and Tab suggestions | Find a blocker or provide the next instruction. |
| Team and memory | Roles, models, avatars, Markdown personas, member memory, and project knowledge | Keep personal preferences with one member and share conventions across a project. |

<details>
<summary><b>Try it: add a regression test to an existing project</b></summary>

Select a test project, connect a service capable of development tasks, and send:

> Reproduce the duplicate registration bug. Add a failing test before making the smallest fix. Ask another member to check zero capacity, duplicates, and waitlist order. Report changed files, test commands, and results. Leave unrelated files alone.

Check that the new test failed before the fix and passed afterward, that waitlist order stayed intact, and that the diff contains no unrelated changes. Missing dependencies or permissions should be reported as gaps in verification.

</details>

## What can the team do?

| Your goal | How the team works |
| :--- | :--- |
| Change an existing project | Identify the project structure, edit and test a working copy, then inspect the Git diff and acceptance results. |
| Draft an announcement | An editor writes the draft, a reviewer checks dates, locations, and constraints, and Asuna delivers a [Markdown document](docs/event-notice.md). |
| Find gaps in a plan | A reviewer raises a concrete counterexample. The author revises the draft and sends it back for review. An ambiguous verdict does not count as approval. |
| Resume interrupted work | Retrieve relevant decisions from member memory and project knowledge. When a service hits a rate limit, use an authorized fallback or wait for recovery. |

### What happens when a reviewer sends work back?

The team was asked to check concurrent bookings and seat availability after cancellation. The first draft covered both. The reviewer spotted another case: **if someone clicks Cancel twice, does the system return two seats?**

![Nova drafts the checklist, Kai requests a duplicate-cancellation test, and Asuna delivers three acceptance criteria](docs/team-review.gif)

*18 seconds · v1.1.0 walkthrough. The desktop app runs the actual workflow with [scripted model responses](tests/smoke.cjs) so the revision cycle is reproducible.*

[Final delivery](docs/flow.png) · [Review history](docs/review.png) · [Document workflow](docs/aincrad-workflow.gif)

<a id="start"></a>

## Quick start

**v1.1.1** · Gemini now has six animated states. Existing Gemini selections carry over.

1. **Install.** Download the Windows x64 installer and SHA256SUMS.txt from [Releases](https://github.com/Natsuyoi/Aincrad/releases/latest). The installer is unsigned. Run `Get-FileHash .\Aincrad-1.1.1-Setup.exe -Algorithm SHA256` in PowerShell, adjusting the filename to match your download. Compare the result with the published checksum before running it.
2. **Connect a model.** Open Model Services (模型服务) and assign a service to Asuna. Start with a single model or connect separate models for drafting and review.
3. **Create a group.** Select New Group (新建工作群), choose members, and send your first request. Select a project folder and grant permissions when you want the team to save files.

Try this prompt:

> Write a launch checklist for a registration system. Have one person draft it and another look for counterexamples. Include an action and expected result for each item. Asuna, post the final checklist here.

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
