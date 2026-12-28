import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import store from "../desktop/store.cjs";
import flow from "../desktop/workflow.cjs";
import plugins from "../desktop/plugins.cjs";
test("loopback 429 -> authorized group fallback; cooldown persists, independent review and recovery", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-availability-"));
  let failures = true;
  const calls = [];
  const server = http.createServer(async (req, res) => {
    let data = "";
    for await (const chunk of req) data += chunk;
    const { model } = JSON.parse(data);
    calls.push(model);
    if (failures && model === "writer") {
      res.writeHead(429, { "Retry-After": "125" });
      res.end();
      return;
    }
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({ choices: [{ message: { content: "通过：验证完成" } }] }),
    );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const file = path.join(dir, "db");
  let db = store.create(file, {}),
    now = 1000;
  t.after(() => {
    server.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 2 });
  });
  const members = ["lead", "writer", "backup", "review"].map((id) => ({
    id,
    name: id,
    role: id,
    persona: id,
    provider: db.provider({
      name: id,
      kind: "openai",
      model: id,
      url: "http://127.0.0.1:" + server.address().port,
    }).id,
  }));
  db.save({
    members,
    projects: [{ id: "p", name: "P", path: dir }],
    threads: [{ id: "team", members: members.map((x) => x.id) }],
  });
  const cfg = {
    project: "p",
    goal: "说明文档",
    format: "markdown",
    manager: "lead",
    author: "writer",
    reviewer: "review",
    brief: false,
  };
  db.guard.set("fallback", "backup");
  const e = flow.engine(db, plugins.invoke, () => now);
  e.start(cfg, { thread: "team", members: members.map((x) => x.id) });
  await e.tick();
  assert.deepEqual(calls, ["writer", "backup"]);
  const job = db.jobs()[0];
  assert.equal(job.steps[0].by, "backup");
  db.close();
  db = store.create(file, {});
  assert.equal(db.guard.status(job.roster.writer).until, 126000);
  const e2 = flow.engine(db, plugins.invoke, () => now);
  await e2.tick();
  assert.equal(calls.at(-1), "review");
  e2.command(job.id, "cancel");
  const id = e2.start(cfg);
  await e2.tick();
  assert.equal(db.jobs()[0].status, "等待恢复");
  assert.equal(db.jobs()[0].next, 126000);
  failures = false;
  now = 126000;
  await e2.tick();
  assert.equal(db.guard.status(job.roster.writer).failures, 0);
  assert.equal(db.jobs()[0].steps[0].by, "writer");
  db.guard.set("write", false);
  await e2.tick();
  assert.equal(db.jobs()[0].status, "暂停");
  assert.equal(db.jobs()[0].id, id);
  assert.throws(() => db.guard.allow("write"));
  assert.throws(() => db.guard.set("unknown", false));
});
