<div align="center">

[简体中文](README.md)　·　**English**

# Aincrad · A desktop workspace for AI teams

**Post a request in the group chat. Asuna assigns the work, coordinates reviews, and brings back the result.**

<p>
  <img src="src/avatar/characters/gpt-dragon-chibi/poster.png" width="16%" alt="GPT Dragon">
  <img src="src/avatar/characters/claude-nun/base-chibi.webp" width="16%" alt="Claude Nun">
  <img src="src/avatar/asuna-studio/poster.webp" width="18%" alt="Asuna in Workshop mode">
  <img src="src/avatar/characters/deepseek-whale/base-chibi.webp" width="16%" alt="DeepSeek Whale">
  <img src="src/avatar/characters/gemini-cat/base-chibi.webp" width="16%" alt="Gemini Cat">
</p>

[![Latest release](https://img.shields.io/github/v/release/Natsuyoi/Aincrad?label=Release&color=7357D9&style=flat-square)](https://github.com/Natsuyoi/Aincrad/releases/latest)
![Windows x64](https://img.shields.io/badge/Windows-x64-52649B?style=flat-square)
![Model connections](https://img.shields.io/badge/API%20%C2%B7%20CLI-Ollama-287E79?style=flat-square)

[**Download for Windows**](https://github.com/Natsuyoi/Aincrad/releases/latest) · [Installation (中文)](INSTALL.md) · [Quick start](#start) · [Architecture (中文)](docs/architecture.md)

</div>

Working with several AI assistants often means copying requirements, patches, and review comments between windows. Aincrad keeps those handoffs in one conversation. Read the final answer or open the activity log to see **who changed what, why a draft came back, and which tests passed**.

## A real cross-model code review

> We have two seats, but a duplicate registration took both. Fix registration and waitlisting, then add regression tests.

![SeatFlow recording: Asuna assigns the task, Codex edits the code, and DeepSeek Harness reviews it](docs/seatflow.gif)

**33 seconds · SeatFlow** — Asuna broke down the request, Codex edited the code, and DeepSeek Harness reviewed it using a local Ollama model. After the first 10 tests passed, Codex added another edge case. **11 tests passed and 3 files were written back to the project.**

With registrations arriving in the order Lin, Le, Lin, Yu, the second entry for Lin no longer takes a seat:

| Result | Registered | Waitlisted |
| :--- | :--- | :--- |
| Before | Lin, Le, Lin | — |
| After | Lin, Le | Yu |

[Implementation](examples/seatflow/seats.mjs) · [Regression tests](examples/seatflow/registration.test.mjs) · [Reproduce the result](examples/seatflow/README.md)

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

1. **Install.** Download the Windows x64 installer and SHA256SUMS.txt from [Releases](https://github.com/Natsuyoi/Aincrad/releases/latest). The installer is unsigned. Run `Get-FileHash .\Aincrad-1.1.0-Setup.exe -Algorithm SHA256` in PowerShell, adjusting the filename to match your download. Compare the result with the published checksum before running it.
2. **Connect a model.** Open Model Services (模型服务) and assign a service to Asuna. Start with a single model or connect separate models for drafting and review.
3. **Create a group.** Select New Group (新建工作群), choose members, and send your first request. Select a project folder and grant permissions when you want the team to save files.

Try this prompt:

> Write a launch checklist for a registration system. Have one person draft it and another look for counterexamples. Include an action and expected result for each item. Asuna, post the final checklist here.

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
<summary><b>Run SeatFlow without an AI account</b></summary>

From the repository root, use Node.js 22.12 or later. This tests the delivered code without calling a model.

~~~sh
cd examples/seatflow
node demo.mjs
node --test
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

Release 1.1.0 passed 84 workspace tests and 11 SeatFlow tests on Node.js 22.22.0. Coverage includes [assignment and revisions](tests/group.test.mjs), [rate-limit recovery](tests/flow.test.mjs), [memory isolation](tests/memory.test.mjs), and [browser checks](tests/web.test.mjs). These counts measure software tests, not model accuracy.

Building the installer also requires Python 3.11+ and the .NET Framework 4.x x64 C# compiler. Close the application, then run:

~~~powershell
npm run portable
python windows/installer.py
~~~

Builds appear in the release directory. See NOTICE.txt, Electron’s license files, and desktop/kit/LICENSES.txt in the installation folder for third-party notices.

</details>
