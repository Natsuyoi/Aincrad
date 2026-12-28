const { spawn } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { request } = require("./providers.cjs");
function cli(p, messages, signal, local) {
  const codex = p.kind === "codex";
  const host = path.join(
    path.dirname(p.url),
    "resources",
    "app",
    "dsh",
    "node_modules",
    "@deepseek-ai",
    "dsh-desktop-host",
    "lib",
    "cli.js",
  );
  if (!fs.existsSync(p.url) || (!codex && !fs.existsSync(host)))
    throw Error("未找到插件程序或入口");
  const args = codex
    ? [
        "exec",
        "--ephemeral",
        "--no-subagents",
        "--sandbox",
        "read-only",
        "--skip-git-repo-check",
        "--ignore-user-config",
        ...(p.model === "default" ? [] : ["--model", p.model]),
        "-",
      ]
    : ["--expose-internals", host, "headless", "-"];
  const env = { ...process.env };
  for (const k of Object.keys(env))
    if (/^(AINCRAD_|ASUNA_|AINCRAD_|NODE_OPTIONS|ELECTRON_)/i.test(k))
      delete env[k];
  if (!codex) env.ELECTRON_RUN_AS_NODE = "1";
  if (local) {
    args.splice(
      args.length - 1,
      0,
      "--patch",
      local.patch || process.env.AINCRAD_DSH_PATCH,
    );
    env.AINCRAD_REVIEW_MODEL = p.model;
    env.AINCRAD_LOCAL_URL = local.url;
    env.AINCRAD_LOCAL_PLACEHOLDER = local.id;
  }
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-agent-"));
  return new Promise((ok, fail) => {
    const child = spawn(p.url, args, {
      env,
      cwd,
      windowsHide: true,
      stdio: "pipe",
      shell: false,
    });
    let output = "",
      err = "",
      timeout = false;
    const timer = setTimeout(() => {
      timeout = true;
      child.kill();
    }, 210000);
    const stop = () => child.kill();
    signal?.addEventListener("abort", stop, { once: true });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (s) => {
      if (output.length < 200000) output += s;
    });
    child.stderr.on("data", (s) => (err = (err + s).slice(-8000)));
    child.on("error", () => fail(Error("进程失败")));
    child.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      if (signal?.aborted) return fail(Error("已停止"));
      if (timeout) return fail(Error("超时"));
      if (code || !output.trim()) {
        if (/insufficient[ _]balance|余额不足/i.test(err + output))
          return fail(Error("余额不足"));
        if (/\b429\b|rate[ _-]limit/i.test(err + output))
          return fail(Error("限流"));
      }
      if (
        (code || !output.trim()) &&
        /quota|usage limit|429|rate.limit|余额不足|额度不足/i.test(err + output)
      )
        return fail(Error("额度不足"));
      if (code !== 0 || !output.trim()) return fail(Error("进程失败"));
      ok(output.trim());
    });
    child.stdin.on("error", () => {});
    child.stdin.end(
      "只输出文字，不调用工具、不读写文件。以下为对话：\n" +
        messages.map((m) => m.role + ": " + m.content).join("\n") +
        "\n",
    );
  }).finally(() => {
    try {
      fs.rmdirSync(cwd);
    } catch {}
  });
}
async function invoke(p, key, messages, signal, checkpoint) {
  if (signal?.aborted) throw Error("已停止");
  let text;
  if (p.kind === "dsh" && p.localReview === true)
    return require("./harness.cjs").local(cli, p, messages, signal, checkpoint);
  if (
    p.kind === "dsh" &&
    process.env.AINCRAD_TEAM &&
    process.env.AINCRAD_DSH_PATCH &&
    p.url === process.env.AINCRAD_DSH
  )
    text = await require("./harness.cjs").local(
      cli,
      p,
      messages,
      signal,
      checkpoint,
    );
  else if (["codex", "dsh"].includes(p.kind))
    text = await cli(p, messages, signal);
  else if (p.kind === "muse")
    text = await require("./muse.cjs").ask(messages, signal, checkpoint);
  else if (p.kind === "asuna")
    text = await request(
      { ...p, kind: "openai" },
      require("./local.cjs").petKey(p, key),
      [{ role: "user", content: messages.at(-1).content }],
      signal,
    );
  else text = await request(p, key, messages, signal);
  if (
    /^(?:error[: ]*)?(?:429\b|402\b|insufficient[_ ]quota|you.ve hit your usage limit|rate limit exceeded|额度已用完|余额不足)/i.test(
      text.trim(),
    )
  )
    throw Error("额度不足");
  return text;
}
module.exports = { invoke, cli };
