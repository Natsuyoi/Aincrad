import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import http from "node:http";
import { create } from "../desktop/store.cjs";
import { engine } from "../desktop/workflow.cjs";
import { invoke } from "../desktop/plugins.cjs";
import { checklist } from "../desktop/deliver.cjs";
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), "aincrad-test-"));
  const db = create(join(dir, "test.db"), {});
  t.after(() => db.close());
  const members = ["planner", "dev", "review", "backup"].map((id, i) => ({
    id,
    name: id,
    role: id,
    persona: "test",
    provider: db.provider({
      name: id,
      kind: "openai",
      url: "http://127.0.0.1:" + String(9090 + i),
      model: id,
    }).id,
  }));
  db.save({ members, projects: [{ id: "a", path: dir, name: "Project" }] });
  const cfg = {
    project: "a",
    goal: "完成测试文档",
    format: "markdown",
    manager: "planner",
    author: "dev",
    reviewer: "review",
    backup: "backup",
  };
  return { db, cfg, job: () => db.jobs()[0] };
}
test("429 failover, independent review, one delivery even after interruption", async (t) => {
  const { db, cfg, job } = setup(t);
  const seen = [];
  const e = engine(db, async (p) => {
    seen.push(p.model);
    if (p.model === "dev") throw Error("HTTP 429");
    return p.model;
  });
  assert.throws(() => e.start({ ...cfg, reviewer: "dev" }));
  e.start(cfg);
  for (let i = 0; i < 7; i++) await Promise.all([e.tick(), e.tick()]);
  assert.deepEqual(seen, ["planner", "dev", "backup", "review", "planner"]);
  assert.equal(job().status, "已交付");
  const j = job();
  j.status = "执行中";
  db.putJob(j);
  await e.tick();
  assert.equal(seen.length, 5);
  assert.equal(readFileSync(j.output.file, "utf8"), "planner");
  writeFileSync(j.output.file, "user edit");
  db.putJob(j);
  await e.tick();
  assert.equal(job().status, "暂停");
  assert.equal(readFileSync(j.output.file, "utf8"), "user edit");
});
test("402 waits, auto wakes after restart, does not repeat saved plan", async (t) => {
  const { db, cfg, job } = setup(t);
  let now = 100;
  let down = true;
  const seen = [];
  const fake = async (p) => {
    seen.push(p.model);
    if (down && p.model !== "planner") throw Error("HTTP 402");
    return "ok";
  };
  const e = engine(db, fake, () => now);
  e.start(cfg);
  await e.tick();
  await e.tick();
  assert.equal(job().next, 60100);
  const after = engine(db, fake, () => now);
  await after.tick();
  assert.equal(seen.length, 3);
  now = 60100;
  await after.tick();
  assert.equal(job().next, 180100);
  now = 180100;
  down = false;
  for (let i = 0; i < 4; i++) await after.tick();
  assert.equal(job().status, "已交付");
  assert.equal(seen.filter((x) => x === "planner").length, 2);
});
test("no unapproved fallback after 401; cancel is terminal", async (t) => {
  const { db, cfg, job } = setup(t);
  let count = 0;
  const e = engine(db, async () => {
    count++;
    throw Error("HTTP 401");
  });
  const id = e.start(cfg);
  await e.tick();
  assert.equal(job().status, "暂停");
  assert.equal(count, 1);
  e.command(id, "cancel");
  await e.tick();
  assert.equal(job().status, "已取消");
});
test("CLI registration and pet host restricted", (t) => {
  const { db } = setup(t);
  for (const kind of ["codex", "dsh", "asuna"])
    assert.throws(() =>
      db.provider({
        name: "bad",
        kind,
        url: "https://example.org",
        model: "default",
      }),
    );
});
test("escaped checklist data and schema", () => {
  assert.throws(() => checklist("{}", "x"));
  const html = checklist(
    JSON.stringify({ title: "<img>", items: ["A", "B", "<script>bad()"] }),
    "x",
  );
  assert(!html.includes("<script>bad()"));
  assert.equal((html.match(/type="checkbox"/g) || []).length, 3);
});
test("Anthropic, Gemini and Asuna wire formats on loopback", async (t) => {
  const seen = [];
  const s = http.createServer(async (req, res) => {
    let data = "";
    for await (const c of req) data += c;
    seen.push([req.url, req.headers, JSON.parse(data)]);
    res.end(
      JSON.stringify({
        content: [{ type: "text", text: "A" }],
        candidates: [{ content: { parts: [{ text: "G" }] } }],
        choices: [{ message: { content: "P" } }],
      }),
    );
  });
  await new Promise((done) => s.listen(0, "127.0.0.1", done));
  t.after(() => s.close());
  for (const [kind, expected] of [
    ["anthropic", "A"],
    ["gemini", "G"],
    ["asuna", "P"],
  ]) {
    const x = await invoke(
      { kind, model: "demo", url: "http://127.0.0.1:" + s.address().port },
      "sample",
      [
        { role: "system", content: "sys" },
        { role: "user", content: "req" },
      ],
    );
    assert.equal(x, expected);
  }
  assert.equal(seen[0][1]["x-api-key"], "sample");
  assert.equal(seen[0][2].system, "sys");
  assert.equal(seen[1][1]["x-goog-api-key"], "sample");
  assert.equal(seen[1][0], "/models/demo:generateContent");
  assert.deepEqual(seen[2][2].messages, [{ role: "user", content: "req" }]);
});
test("pending Muse receipt pins the backup across retry", async (t) => {
  const { db, cfg, job } = setup(t);
  let now = 0;
  const calls = [];
  const invokeFake = async (p, k, messages, signal, ctx) => {
    calls.push(p.model);
    if (p.model === "planner") throw Error("HTTP 429");
    if (!ctx.step.museTag) {
      ctx.step.museTag = "test";
      ctx.save();
      throw Error("Muse 离线");
    }
    return "receipt";
  };
  const flow = engine(db, invokeFake, () => now);
  flow.start(cfg);
  await flow.tick();
  now = 60001;
  await engine(db, invokeFake, () => now).tick();
  assert.deepEqual(calls, ["planner", "backup", "backup"]);
  assert.equal(job().steps[0].text, "receipt");
});
