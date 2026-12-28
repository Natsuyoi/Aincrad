// Optional companion host. Uses the same user-selected Asuna session as the original pet.
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process");
const { create } = require("./store.cjs");

async function host(exe, args = []) {
  const home = process.env.AINCRAD_TEAM_HOME;
  const file = path.join(home, "workspace.sqlite");
  if (!fs.existsSync(file)) throw Error("请先运行 Aincrad 1.0");
  const db = create(file, {});
  const key = fs
    .readFileSync(process.env.ASUNA_PET_BRIDGE_TOKEN_FILE, "utf8")
    .trim();
  if (!key) throw Error("桌宠桥未配置");
  const server = http.createServer(async (req, res) => {
    try {
      if (
        req.method !== "POST" ||
        req.url !== "/v1/chat/completions" ||
        req.headers.origin ||
        req.headers.authorization !== "Bearer " + key
      )
        return res.writeHead(403).end();
      let raw = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        raw += part;
        if (raw.length > 65536) throw Error();
      }
      const obj = JSON.parse(raw),
        last = obj.messages?.at(-1);
      if (
        last?.role !== "user" ||
        typeof last.content !== "string" ||
        obj.stream ||
        obj.model !== "asuna-bridge"
      )
        throw Error();
      const text = last.content;
      const account = db.state().members.find((x) => x.id === "asuna");
      const p = db.list().find((x) => x.id === account?.provider);
      if (
        p?.kind !== "asuna" ||
        p.url !== "http://127.0.0.1:26200/v1" ||
        p.model !== "asuna-bridge"
      )
        throw Error();
      let prompt = text;
      if (!text.startsWith("随便说一句日常碎碎念")) {
        prompt = db.memory.inject("person", "asuna", text, text);
        db.memory.capture("person", "asuna", text, "桌宠");
      }
      const upstream = await fetch(p.url + "/chat/completions", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(170000),
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: p.model,
          stream: false,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      res.writeHead(upstream.status, { "Content-Type": "application/json" });
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      res.writeHead(502).end();
    }
  });
  await new Promise((ok, err) =>
    server.once("error", err).listen(0, "127.0.0.1", ok),
  );
  const env = {
    ...process.env,
    ASUNA_PET_BRIDGE_URL:
      "http://127.0.0.1:" + server.address().port + "/v1/chat/completions",
  };
  const child = spawn(exe, args, {
    env,
    cwd: path.dirname(exe),
    windowsHide: !!args.length,
    stdio: "inherit",
  });
  let ended = false;
  const exit = (code) => {
    if (ended) return;
    ended = true;
    server.close();
    db.close();
    process.exitCode = code || 0;
  };
  child.once("error", () => exit(1));
  child.once("close", exit);
}
if (require.main === module)
  host(process.argv[2], process.argv.slice(3)).catch(() => {
    process.exitCode = 1;
  });
module.exports = { host };
