import { test } from "node:test";
import assert from "node:assert/strict";
import { create } from "../desktop/store.cjs";
import { engine } from "../desktop/workflow.cjs";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const setup = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ain-memory-")),
    file = join(dir, "workspace.sqlite");
  const db = create(file, {});
  const members = ["a", "b"].map((id, i) => ({
    id,
    name: id,
    provider: db.provider({
      kind: "openai",
      name: id,
      model: id,
      url: "http://localhost:" + (9300 + i),
    }).id,
  }));
  db.save({
    members,
    projects: ["a", "b"].map((id) => ({ id, path: dir, name: id })),
    threads: [],
  });
  t.after(() => db.close());
  const mem = db.memory,
    op = (x = {}) => mem.manage({ scope: "person", owner: "a", ...x });
  return { db, mem, op, file };
};
test("private notes isolated from peer and same-id project; reopen from disk", (t) => {
  const { mem, file } = setup(t);
  mem.capture("person", "a", "记住：验证颜色是藏青。", "私聊");
  const other = create(file, {});
  assert.match(other.memory.inject("person", "a", "验证颜色", "问题"), /藏青/);
  for (const [s, o] of [
    ["person", "b"],
    ["project", "a"],
    ["project", "b"],
  ])
    assert.equal(other.memory.inject(s, o, "验证颜色", "问题"), "问题");
  other.close();
});
test("filter questions, secrets, opt-out and private preferences from project", (t) => {
  const { op, mem } = setup(t);
  for (const x of [
    "记住：密码是秘密",
    "记住：token=abc",
    "不要记住：旧消息",
    "记住的是哪一项？",
    "告诉我之前的消息",
  ])
    assert.equal(mem.capture("person", "a", x, "私聊"), 0);
  assert.equal(mem.capture("project", "a", "我的偏好是明亮模式", "群"), 0);
  mem.capture("person", "a", "我的偏好是明亮模式。待办：准备验收。", "私聊");
  assert.equal(op().items.length, 2);
  assert.equal(mem.recall("person", "a", "无关内容")[0].kind, "偏好");
});
test("correction replaces stale fact; pin, edit, pause, remove, purge", (t) => {
  const { mem, db, op } = setup(t);
  mem.capture("person", "a", "记住：项目代号是黄梅", "私聊");
  mem.capture("person", "a", "记住：项目代号改为蓝莓", "私聊");
  assert.equal(op().items.length, 1);
  const id = op().items[0].id;
  assert.match(op().items[0].body, /蓝莓/);
  assert.throws(() => op({ owner: "b", op: "remove", id }));
  op({ op: "edit", body: "出行方案", id });
  op({ op: "pin", id, pin: true });
  assert.equal(mem.recall("person", "a", "其他")[0].body, "出行方案");
  op({ op: "toggle", active: false });
  assert.deepEqual(mem.recall("person", "a", "方案"), []);
  assert.equal(mem.capture("person", "a", "记住：不要写入", "私聊"), 0);
  op({ op: "remove", id });
  assert.equal(op().items.length, 0);
  op({ op: "add", body: "再测试" });
  op({ op: "clear" });
  assert.equal(op().items.length, 0);
  op({ op: "add", body: "再测试" });
  mem.purge({ ...db.state(), members: [] });
  assert.equal(op().items.length, 0);
});
test("project text import: bounded chunks, scoped replacement, atomic error", (t) => {
  const { mem, db } = setup(t);
  mem.ingest("a", "手册.md", "甲".repeat(720) + "入库规则：蓝色");
  assert.equal(mem.recall("project", "a", "入库规则").length, 1);
  assert.equal(mem.recall("project", "b", "入库规则").length, 0);
  mem.ingest("a", "手册.md", "新规则：紫色");
  assert.throws(() =>
    db.atomic(() => mem.ingest("a", "手册.md", "密码=secret")),
  );
  assert.equal(mem.manage({ scope: "project", owner: "a" }).items.length, 1);
  assert.equal(mem.recall("project", "a", "新规则")[0].body, "新规则：紫色");
});
test("two rooms share project knowledge but not member memories or other projects", async (t) => {
  const { db, mem } = setup(t);
  mem.capture("person", "a", "记住：项目代号是私密", "私聊");
  const seen = [];
  const e = engine(db, async (p, k, msg) => {
    seen.push(msg.at(-1).content);
    return "收到";
  });
  for (const [thread, project, goal] of [
    ["x", "a", "@a 项目代号是青松"],
    ["y", "a", "@a 项目代号是什么？"],
    ["z", "b", "@a 项目代号是什么？"],
  ]) {
    e.dispatch({ thread, project, goal, members: ["a", "b"] });
    await e.tick();
    await e.tick();
  }
  assert.equal(seen.length, 3);
  assert.match(seen[1], /青松/);
  assert.doesNotMatch(seen[2], /青松/);
  assert(!seen.join("").includes("私密"));
});
