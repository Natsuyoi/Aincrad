const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { spawnSync } = require("node:child_process"),
  crypto = require("node:crypto");
const hash = (x) => crypto.createHash("sha256").update(x).digest("hex");
const allowed =
  /^(?:[\p{L}\p{N}_-][\p{L}\p{N}_.-]*\/)*[\p{L}\p{N}_-][\p{L}\p{N}_.-]*\.(?:js|jsx|vue|mjs|cjs|json|md|txt|html|css|ts|tsx|py)$/u;
const sensitive =
  /(?:^|\/)(?:node_modules|dist|vendor|build|coverage|private|secrets?|credentials|config|auth|tokens?|key|id_rsa)(?:[.\/_-]|$)|(?:^|\/)(?:con|com\d|lpt\d|aux|prn|nul)(?:[.\/]|$)/i;
function guard(root, name, missing = false) {
  if (
    typeof name !== "string" ||
    !allowed.test(name) ||
    sensitive.test(name) ||
    name.length > 190
  )
    throw Error("路径不允许");
  let file = path.resolve(root);
  if (!fs.lstatSync(file).isDirectory() || file === path.parse(file).root)
    throw Error("项目目录无效");
  for (const part of name.split("/")) {
    file = path.join(file, part);
    const st = fs.lstatSync(file, { throwIfNoEntry: false });
    if (
      (!st && !missing) ||
      st?.isSymbolicLink() ||
      part.endsWith(".") ||
      (st?.isFile() && st.nlink !== 1)
    )
      throw Error("路径不允许");
  }
  return file;
}
function read(root, n) {
  const f = guard(root, n),
    s = fs.statSync(f);
  if (!s.isFile() || s.size > 128000) throw Error("文件过大或类型错误");
  const text = fs.readFileSync(f, "utf8");
  if (
    /[\u0000\ufffd]|-----BEGIN [A-Z ]*PRIVATE KEY|(?:api[_-]?key|password|access[_-]?token)\s*[:=]\s*["'][^"']+|sk-[\w-]{16,}/i.test(
      text,
    )
  )
    throw Error("含敏感或非文本内容");
  return text;
}
function cmd(root, kind, args) {
  const exe =
    kind === "git"
      ? "git"
      : process.env.AINCRAD_NODE ||
        (process.versions.electron ? "node" : process.execPath);
  const env = {
    GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
    GIT_OPTIONAL_LOCKS: "0",
    NO_COLOR: "1",
  };
  for (const k of [
    "SystemRoot",
    "WINDIR",
    "SystemDrive",
    "TEMP",
    "TMP",
    "LANG",
  ])
    if (process.env[k]) env[k] = process.env[k];
  if (kind === "git") env.PATH = process.env.PATH;
  const launch =
    kind === "git"
      ? [
          "-c",
          "core.fsmonitor=false",
          "-c",
          "core.hooksPath=NUL",
          "-c",
          "core.autocrlf=false",
          ...args,
        ]
      : [
          "--permission",
          "--allow-fs-read=" + root,
          "--disallow-code-generation-from-strings",
          "--max-old-space-size=128",
          ...args,
        ];
  const r = spawnSync(exe, launch, {
    cwd: root,
    env,
    encoding: "utf8",
    windowsHide: true,
    shell: false,
    timeout: 16000,
    maxBuffer: 512000,
  });
  const result = {
    cmd: [kind, ...launch].join(" "),
    stdout: r.stdout || "",
    stderr: r.stderr || r.error?.message || "",
    exit: r.status ?? -1,
  };
  if (r.error) throw Error("命令不可用或超时");
  return result;
}
function git(root, ...args) {
  const r = cmd(root, "git", args);
  if (r.exit) throw Error("Git 操作失败");
  return r.stdout;
}
function repository(root) {
  if (
    !path.isAbsolute(root) ||
    !fs.lstatSync(root).isDirectory() ||
    !fs
      .lstatSync(path.join(root, ".git"), { throwIfNoEntry: false })
      ?.isDirectory()
  )
    throw Error("请指定 Git 仓库根目录");
  if (git(root, "rev-parse", "--show-prefix").trim())
    throw Error("项目目录无效");
}
function list(root) {
  repository(root);
  const entries = git(
    root,
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
  )
    .split("\0")
    .filter((n) => allowed.test(n) && !sensitive.test(n));
  if (entries.length > 500) throw Error("项目文件超过500项");
  return entries;
}
function snapshot(root) {
  const stack = require("./stack.cjs"),
    profile = stack.scan(root);
  if (profile) return stack.snapshot(root, profile);
  const files = {};
  let size = 0;
  const web = require("./web.cjs").matches(root);
  const names = list(root).filter((n) =>
    web
      ? ["form.js", "board.js", "rules.py", "acceptance.json"].includes(n)
      : /\.[cm]?js$/.test(n) || /^(README.md|package.json)$/.test(n),
  );
  if (!names.length || names.length > 50) throw Error("请使用小型 Node 项目");
  for (const n of names.sort()) {
    const s = read(root, n);
    size += s.length;
    if (size > 38000) throw Error("源码超出自动协作范围");
    files[n] = s;
  }
  return files;
}
function clean(root) {
  repository(root);
  if (git(root, "status", "--porcelain=v1", "-uall").trim())
    throw Error("工作区有未提交改动");
  return git(root, "rev-parse", "HEAD").trim();
}
function materialize(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-stage-"));
  for (const [n, s] of Object.entries(files)) {
    const f = guard(root, n, true);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, s, { flag: "wx" });
  }
  return root;
}
function stage(files, fn) {
  const dir = materialize(files);
  try {
    return fn(dir);
  } finally {
    if (
      process.platform === "win32" &&
      fs.existsSync(path.join(dir, ".git", "objects"))
    ) {
      for (const n of fs.readdirSync(dir, { recursive: true })) {
        const f = path.join(dir, n);
        if (fs.lstatSync(f).isFile()) fs.chmodSync(f, 0o600);
      }
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
function tests(files) {
  const names = Object.keys(files).filter((n) => /\.test\.[cm]?js$/.test(n));
  if (!names.length) throw Error("没有 .test.js 或 .test.mjs 测试");
  return stage(files, (root) => {
    const r = cmd(root, "node", [
      "--experimental-test-isolation=none",
      "--test",
      ...names,
    ]);
    const count = Number(r.stdout.match(/^# pass (\d+)/m)?.[1] || 0);
    return {
      ...r,
      count,
      ok:
        !r.exit &&
        count > 0 &&
        /^# fail 0$/m.test(r.stdout) &&
        !/^# (skipped|todo|cancelled) [1-9]/m.test(r.stdout),
    };
  });
}
function diff(base, edits) {
  return stage(base, (root) => {
    git(root, "init", "-q");
    git(root, "add", "--", ".");
    for (const [n, s] of Object.entries(edits)) {
      const file = guard(root, n, true);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, s);
      if (!Object.hasOwn(base, n)) git(root, "add", "-N", "--", n);
    }
    return git(
      root,
      "diff",
      "--no-ext-diff",
      "--no-textconv",
      "--binary",
      "--",
    );
  });
}
function patch(text, base) {
  const o = JSON.parse(
    text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1),
  );
  if (!Array.isArray(o.files) || !o.files.length || o.files.length > 12)
    throw Error("变更格式错误");
  const out = {},
    names = new Set(Object.keys(base).map((x) => x.toLowerCase()));
  for (const { path: n, content } of o.files) {
    if (
      typeof n !== "string" ||
      !allowed.test(n) ||
      sensitive.test(n) ||
      !/\.[cm]?js$/.test(n) ||
      typeof content !== "string" ||
      !content.trim() ||
      content.length > 12000 ||
      Object.hasOwn(out, n) ||
      (!Object.hasOwn(base, n) && names.has(n.toLowerCase()))
    )
      throw Error("变更范围错误");
    if (Object.hasOwn(base, n) && /\.test\./.test(n))
      throw Error("不允许更改原有测试");
    if (
      /(?:node:)?(?:child_process|worker_threads|http2?|https|net|fs|vm|tls|dgram|module|inspector|os|dns)(?:\/[a-z]+)?["']|\b(?:fetch|WebSocket|eval|Function|require\.resolve|process\.(?:env|exit|binding|getBuiltinModule|dlopen)|import\s*\()\b/.test(
        content,
      )
    )
      throw Error("不支持的系统调用");
    names.add(n.toLowerCase());
    if (base[n] !== content) out[n] = content;
  }
  if (
    !Object.keys(out).some((n) => !n.includes(".test.")) ||
    !Object.keys(out).some((n) => n.includes(".test."))
  )
    throw Error("缺少实现或新增测试");
  return out;
}
function write(root, name, before, after) {
  const f = guard(root, name, true);
  if (before === undefined) {
    if (fs.existsSync(f)) throw Error("文件已变化");
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, after, { flag: "wx" });
    return;
  }
  if (read(root, name) !== before) throw Error("文件已变化");
  if (after === undefined) {
    fs.unlinkSync(f);
    return;
  }
  const tmp = f + "." + crypto.randomUUID() + ".tmp";
  fs.writeFileSync(tmp, after, { flag: "wx" });
  try {
    if (read(root, name) !== before) throw Error("文件已变化");
    fs.renameSync(tmp, f);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
function apply(j, undo = false) {
  const { base, edits, head } = j.dev,
    root = j.folder;
  repository(root);
  if (git(root, "rev-parse", "HEAD").trim() !== head) throw Error("基线已变化");
  const target = { ...base, ...edits },
    seen = snapshot(root);
  if (
    !undo &&
    JSON.stringify(Object.entries(seen).sort()) ===
      JSON.stringify(Object.entries(target).sort())
  )
    return;
  if (!undo && clean(root) !== head) throw Error("工作区有未提交改动");
  if (
    !undo &&
    Object.keys(edits).some(
      (n) => !Object.hasOwn(base, n) && fs.existsSync(guard(root, n, true)),
    )
  )
    throw Error("文件已变化");
  const source = undo ? target : base,
    dest = undo ? base : target;
  for (const n of Object.keys(source))
    if (source[n] !== seen[n]) throw Error("文件已变化");
  const changed = [];
  try {
    for (const n of Object.keys(edits)) {
      write(root, n, source[n], dest[n]);
      changed.push(n);
      if (dest[n] !== undefined && read(root, n) !== dest[n])
        throw Error("回读异常");
    }
  } catch (e) {
    for (const n of changed.reverse()) write(root, n, dest[n], source[n]);
    throw e;
  }
}
function terminal(root, line) {
  repository(root);
  const value = line.trim();
  if (value === "git status")
    return cmd(root, "git", ["status", "--short", "-uall"]);
  if (value === "git diff")
    return cmd(root, "git", [
      "diff",
      "--no-ext-diff",
      "--no-textconv",
      "HEAD",
      "--",
    ]);
  if (value === "git log") return cmd(root, "git", ["log", "-8", "--oneline"]);
  const files = snapshot(root);
  if (value === "node --test") return tests(files);
  const [kind, file, ...args] = value.split(/\s+/);
  if (
    kind === "node" &&
    Object.hasOwn(files, file) &&
    /\.[cm]?js$/.test(file) &&
    args.length <= 20 &&
    args.every((x) => /^[\p{L}\p{N}_.:+,-]{1,100}$/u.test(x))
  )
    return stage(files, (r) => cmd(r, "node", [file, ...args]));
  throw Error("仅支持 git status / diff / log、node --test 和 node 文件 参数");
}
module.exports = {
  stage,
  cmd,
  clean,
  guard,
  list,
  snapshot,
  read,
  write,
  apply,
  terminal,
  hash,
  patch,
  diff,
  tests,
};
