# Aincrad 2.0 · Community

[简体中文](README.md) · [Windows x64](https://github.com/Natsuyoi/Aincrad/releases/tag/v2.0.0) · [Walkthrough](docs/demo.md) · [Build](docs/build.md)

Open projects, switch conversations, assign reviews and inspect task history in a Windows desktop workspace. **Ctrl+K** searches commands, projects and conversations. The interface is in Simplified Chinese.

![A fresh Community workspace](docs/screenshots/workspace.png)

## First project

1. [Verify the checksum](docs/windows.md), run the unsigned installer and launch `Start-Aincrad.cmd`.
2. Open 偏好设置 → 模型与路由 (Settings → Models). Choose a running local Ollama model or configure a provider with your own endpoint and key. No account, credits or weights are bundled.
3. Open a disposable project copy. Ask for a test plan, inspect file and tool approvals, then check 任务 (Tasks) for the execution history.

## What changed

2.0 replaces 1.x on main, keeping earlier history and tags. Community starts with a separate profile. Set `AINCRAD_LOCAL_MODEL` to an exact Ollama model name and restart to use the Asuna voice companion.

Private artwork, voices, credentials and account bridges are not included. Native PTY, dedicated CLI and external review integrations require additional components. The private workflow is not a Community test result. Read the [privacy notes](docs/privacy.md) before using cloud models.

Built with components from [Orca](https://github.com/stablyai/orca) and the provider and tool modules from Aincrad 1.x. See [MIT](LICENSE), [xterm](src/packages/xterm/LICENSE) and [third-party notices](notices).

### Voice chat

Open 团队 (Team), select Asuna and confirm microphone access. Requires Windows zh-CN speech recognition and synthesis and a local Ollama model. Defaults to the first detected local chat model. You can interrupt playback. Capture stops after 60 seconds of silence or on focus loss, manual stop, eight rounds or five minutes.

Use the bottom-left Asuna button to customize the local portrait, microphone and persona. Only import artwork you may use. Private media and prompts are not bundled. Live microphone interruption is still under validation.
