const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  cp = require("node:child_process"),
  http = require("node:http"),
  crypto = require("node:crypto");
const pause = (n) => new Promise((r) => setTimeout(r, n));
const py = "python:3.12-slim",
  node = "node:22-bookworm-slim";
const relay = String.raw`
import http.client,json,sys,base64
for line in sys.stdin:
 try:
  port,url=json.loads(line)
  c=http.client.HTTPConnection('127.0.0.1',port,timeout=45)
  c.request('GET',url,headers={'Accept-Encoding':'identity'})
  r=c.getresponse()
  print(json.dumps([r.status,r.getheader('Content-Type','text/plain'),base64.b64encode(r.read(12000000)).decode()]),flush=True)
  c.close()
 except Exception as e: print(json.dumps([502,'text/plain','']),flush=True)
`;
async function lab(profile, files, signal, report, callback) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-lab-"));
  const name = "ain-" + crypto.randomUUID(),
    api = name + "-api",
    ui = name + "-ui";
  const cmds = (report.commands = []);
  let proxy,
    bridge,
    offline = false;
  async function docker(...args) {
    const cleanup = args[0] === "rm";
    if (!cleanup && signal?.aborted) throw Error("已停止");
    const out = await new Promise((resolve) =>
      cp.execFile(
        "docker",
        args,
        {
          timeout: 120000,
          maxBuffer: 1024 * 1024,
          windowsHide: true,
          signal: cleanup ? undefined : signal,
        },
        (e, stdout, stderr) =>
          resolve({
            exit: e ? e.code || 1 : 0,
            stdout: stdout.slice(-1500),
            stderr: stderr.slice(-750),
          }),
      ),
    );
    cmds.push({
      args: args.map((x) =>
        x.startsWith("JWT_SECRET=") || x.startsWith("SECRET_KEY=")
          ? x.split("=")[0] + "=<ephemeral>"
          : x,
      ),
      ...out,
    });
    if (out.exit && !cleanup)
      throw Error(
        "Docker " + args[0] + " " + (out.stderr || out.stdout).slice(-360),
      );
    return out.stdout.trim();
  }
  try {
    const front = path.join(temp, "client"),
      back = path.join(temp, "service");
    for (const [n, v] of Object.entries(files)) {
      const root = n.startsWith(profile.front) ? front : back,
        sub = n.slice(
          root === front ? profile.front.length : profile.back.length,
        );
      if (
        !/^[\w./@()[\]-]+$/.test(sub) ||
        sub.includes("..") ||
        sub.startsWith("/")
      )
        throw Error("路径不允许");
      const p = path.join(root, sub);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, v);
    }
    const wheels = process.env.AINCRAD_WHEELS,
      cache = process.env.AINCRAD_NPM;
    const limits = [
      "--pull=never",
      "--pids-limit",
      "256",
      "--memory",
      "2304m",
      "--security-opt=no-new-privileges",
      "--cap-drop=ALL",
      "--cap-add=CHOWN",
      "--cap-add=DAC_OVERRIDE",
      "--cap-add=SETUID",
      "--cap-add=SETGID",
    ];
    const mount = (src, dst) => [
      "--mount",
      "type=bind,src=" + path.resolve(src) + ",dst=" + dst + ",readonly",
    ];
    const locked = path.join(front, "package-lock.json");
    if (!fs.existsSync(locked)) throw Error("缺少 package-lock.json");
    const lock = JSON.parse(fs.readFileSync(locked, "utf8"));
    for (const [k, x] of Object.entries(lock.packages)) {
      if (!k) continue;
      if (!/^sha512-[\w+/]+=*$/.test(x.integrity))
        throw Error("依赖缺少完整性校验");
      if (cache)
        x.resolved =
          "file:/packages/" +
          Buffer.from(x.integrity.slice(7), "base64").toString("hex") +
          ".tgz";
      else if (/^https:\/\/registry\.npmmirror\.com\//.test(x.resolved))
        x.resolved = x.resolved.replace(
          "registry.npmmirror.com",
          "registry.npmjs.org",
        );
      else if (!/^https:\/\/registry\.npmjs\.org\//.test(x.resolved))
        throw Error("需要离线依赖缓存");
    }
    fs.writeFileSync(locked, JSON.stringify(lock));
    if (
      !fs
        .readFileSync(path.join(back, "requirements.txt"), "utf8")
        .split(/\r?\n/)
        .every((s) => !s.trim() || /^\s*(?:#.*|[\w.-]+==[\w.+-]+)\s*$/.test(s))
    )
      throw Error("需要固定版本的requirements.txt");
    const offlineMode = !!(wheels && cache);
    const net = offlineMode ? "none" : "bridge";
    await docker(
      "run",
      "-d",
      "--name",
      api,
      "--network",
      net,
      ...limits,
      ...(wheels ? mount(wheels, "/wheels") : []),
      py,
      "sleep",
      "900",
    );
    await docker(
      "run",
      "-d",
      "--name",
      ui,
      "--network",
      offlineMode ? "container:" + api : net,
      ...limits,
      ...(cache ? mount(cache, "/packages") : []),
      node,
      "sleep",
      "900",
    );
    await docker("cp", back, api + ":/ainapi");
    await docker("cp", front, ui + ":/site");
    await docker(
      "exec",
      "-w",
      "/ainapi",
      api,
      "python",
      "-m",
      "pip",
      "install",
      "--disable-pip-version-check",
      "--only-binary=:all:",
      ...(wheels ? ["--no-index", "--find-links=/wheels"] : []),
      "-r",
      "requirements.txt",
    );
    await docker(
      "exec",
      "-w",
      "/site",
      ui,
      "npm",
      "ci",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      ...(cache ? ["--offline"] : []),
    );
    if (!offlineMode) {
      for (const id of [ui, api])
        await docker("network", "disconnect", "bridge", id);
    }
    await docker("exec", api, "chown", "-R", "65534:65534", "/ainapi");
    await docker("exec", ui, "chown", "-R", "1000:1000", "/site");
    const key = crypto.randomBytes(32).toString("hex");
    const python = async (...args) =>
      docker(
        "exec",
        "-u",
        "65534",
        "-w",
        "/ainapi",
        "-e",
        "DATA_DIR=/ainapi/data",
        "-e",
        "JWT_SECRET=" + key,
        "-e",
        "SECRET_KEY=" + key,
        api,
        "python",
        ...args,
      );
    if (profile.django) await python(profile.entry, "migrate", "--noinput");
    await docker(
      "exec",
      "-d",
      "-u",
      "65534",
      "-w",
      "/ainapi",
      "-e",
      "DATA_DIR=/ainapi/data",
      "-e",
      "JWT_SECRET=" + key,
      "-e",
      "SECRET_KEY=" + key,
      api,
      "sh",
      "-c",
      'exec python "$@" >/tmp/service.log 2>&1',
      "python",
      ...(profile.django
        ? [profile.entry, "runserver", "127.0.0.1:8000", "--noreload"]
        : [
            "-m",
            "uvicorn",
            profile.entry,
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
          ]),
    );
    await docker(
      "exec",
      "-d",
      "-u",
      "1000",
      "-w",
      "/site",
      "-e",
      "NEXT_TELEMETRY_DISABLED=1",
      "-e",
      "LOCAL_API_ORIGIN=http://127.0.0.1:8000",
      ui,
      "sh",
      "-c",
      'exec "$@" >/tmp/service.log 2>&1',
      "start",
      ...(profile.next
        ? ["node_modules/.bin/next", "dev", "-H", "127.0.0.1", "-p", "3000"]
        : [
            "node_modules/.bin/vite",
            "--host",
            "127.0.0.1",
            "--port",
            "3000",
            "--strictPort",
          ]),
    );
    const startBridge = (id) => {
      const p = cp.spawn(
        "docker",
        ["exec", "-i", "-u", "65534", id, "python", "-u", "-c", relay],
        { windowsHide: true },
      );
      let q = [];
      p.stdin.on("error", () => {});
      p.on("exit", () => {
        for (const cb of q) cb([502, "text/plain", ""]);
        q = [];
      });
      require("node:readline")
        .createInterface({ input: p.stdout })
        .on("line", (s) => {
          try {
            q.shift()?.(JSON.parse(s));
          } catch {}
        });
      bridge = p;
      return (port, url) =>
        new Promise((resolve) => {
          if (p.exitCode !== null) return resolve([502, "text/plain", ""]);
          q.push(resolve);
          p.stdin.write(JSON.stringify([port, url]) + "\n");
        });
    };
    const request = startBridge(api);
    const other = async (url) => {
      const code =
        "const r=await fetch('http://127.0.0.1:3000'+process.argv[1]);console.log(JSON.stringify([r.status,r.headers.get('content-type'),Buffer.from(await r.arrayBuffer()).toString('base64')]))";
      return JSON.parse(
        await new Promise((ok, no) =>
          cp.execFile(
            "docker",
            [
              "exec",
              "-u",
              "1000",
              ui,
              "node",
              "--input-type=module",
              "-e",
              code,
              url,
            ],
            { windowsHide: true, maxBuffer: 16000000, timeout: 60000 },
            (e, o) => (e ? no(e) : ok(o)),
          ),
        ),
      );
    };
    const get = (port, u) =>
      port === 3000 && !offlineMode ? other(u) : request(port, u);
    for (const [id, port] of [
      [api, 8000],
      [ui, 3000],
    ]) {
      let ok = false;
      for (let i = 0; i < 22 && !signal?.aborted; i++) {
        try {
          if ((await get(port, "/__aincrad_ready"))[0] !== 502) {
            ok = true;
            break;
          }
        } catch {}
        await pause(500);
      }
      if (!ok) {
        await docker("exec", id, "tail", "-12", "/tmp/service.log");
        throw Error("服务未就绪");
      }
    }
    report.database = JSON.parse(
      await python(
        "-c",
        String.raw`import sqlite3,json,pathlib
print(json.dumps([{'file':p.name,'integrity':db.execute('pragma quick_check').fetchone()[0],'tables':db.execute("select count(*) from sqlite_master where type='table'").fetchone()[0]} for p in pathlib.Path('/ainapi').rglob('*') if p.is_file() and p.suffix in ['.sqlite','.sqlite3','.db'] for db in [sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)]]))`,
      ),
    );
    if (!report.database.some((x) => x.integrity === "ok" && x.tables > 0))
      throw Error("未发现隔离测试库或完整性检查失败");
    report.requests = [];
    proxy = http.createServer(async (req, res) => {
      try {
        const u = req.url;
        if (req.method !== "GET" || !/^\/(?!\/)/.test(u))
          return res.writeHead(403).end();
        const isApi = u.startsWith("/api/");
        const [status, type, data] =
          isApi && offline
            ? [503, "application/json", "e30="]
            : await get(isApi ? 8000 : 3000, u);
        if (isApi) report.requests.push({ path: u.split("?")[0], status });
        res.writeHead(status, {
          "content-type": type || "text/plain",
          "cache-control": "no-store",
        });
        res.end(Buffer.from(data, "base64"));
      } catch {
        res.writeHead(502).end();
      }
    });
    await new Promise((ok) => proxy.listen(0, "127.0.0.1", ok));
    await callback(
      "http://127.0.0.1:" + proxy.address().port,
      (x) => (offline = x),
    );
  } finally {
    proxy?.close();
    proxy?.closeAllConnections();
    bridge?.stdin.end();
    for (const id of [ui, api]) await docker("rm", "-f", id);
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 4 });
  }
}
module.exports = { lab };
