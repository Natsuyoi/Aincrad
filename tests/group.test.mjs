import { test } from "node:test";
import assert from "node:assert/strict";
import { create } from "../desktop/store.cjs";
import { engine } from "../desktop/workflow.cjs";
import { rank } from "../desktop/dispatch.cjs";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const members = [
  ["c", "工程师", "脚本开发"],
  ["b", "编辑", "写作指南"],
  ["e", "复核员", "质量审查"],
  ["a", "Asuna", "调度"],
  ["d", "分析师", "数据统计"],
].map(([id, name, role]) => ({ id, name, role, provider: id, persona: "" }));
test("roles depend on task, independent of participant order", () => {
  for (const team of [members, members.slice().reverse()]) {
    for (const [goal, id] of [
      ["写一份上手指南", "b"],
      ["开发脚本", "c"],
      ["分析销售数据", "d"],
    ]) {
      assert.deepEqual(rank(goal, team), {
        manager: "a",
        author: id,
        reviewer: "e",
      });
    }
  }
});
function setup(t, answer) {
  const folder = mkdtempSync(join(tmpdir(), "group-")),
    db = create(join(folder, "db"), {});
  t.after(() => db.close());
  const roster = members.map((m, i) => ({
    ...m,
    provider: db.provider({
      name: m.name,
      kind: "openai",
      url: "http://localhost:" + (9010 + i),
      model: m.id,
    }).id,
  }));
  db.save({
    members: roster,
    projects: [{ id: "p", name: "test", path: folder }],
    threads: [],
  });
  const cfg = {
    goal: "编写技术指南",
    thread: "room",
    project: "p",
    members: ["e", "c", "a", "b"],
  };
  const seen = [],
    phases = [];
  const e = engine(
    db,
    async (p, k, m) => {
      seen.push(p.model);
      return seen.length === 1 ? answer : seen.length===3 ? "通过：验收符合要求" : "step" + seen.length;
    },
    Date.now,
    (x) => phases.push(x),
  );
  return { db, cfg, e, seen, phases };
}
test("dispatch uses actual planner decision and group-only roster, final delivered to thread", async (t) => {
  const { db, cfg, e, seen, phases } = setup(
    t,
    JSON.stringify({
      author: "M3",
      reviewer: "M4",
      why: "需要技术经验",
      plan: "核对内容",
    }),
  );
  const thread = e.dispatch(cfg);
  for (let i = 0; i < 6; i++) await e.tick();
  const j = db.jobs()[0];
  assert.equal(j.route, "model");
  assert.equal(phases.length, j.steps.length + 1);
  assert.equal(phases.at(-1).stage, "已写入并回读成果");
  assert.equal(phases[0].next, j.steps[1].name);
  assert(phases.every((x) => x.thread === cfg.thread));
  assert.deepEqual(seen, ["a", "c", "e", "a"]);
  assert.equal(thread.messages[0].flow, j.id);
  assert.equal(j.thread, cfg.thread);
  assert.equal(readFileSync(j.output.file, "utf8"), "step4");
  assert(!j.roster.d);
});
test("self-review or invalid dispatch cannot bypass fallback", async (t) => {
  const { db, cfg, e, seen } = setup(
    t,
    JSON.stringify({ author: "M1", reviewer: "M1", why: "x", plan: "y" }),
  );
  e.dispatch(cfg);
  for (let i = 0; i < 5; i++) await e.tick();
  assert.equal(db.jobs()[0].route, "rules");
  assert.deepEqual(seen, ["a", "b", "e", "a"]);
});
test("ambiguous review does not deliver",async t=>{
 const {db,cfg}=setup(t,"");
 const e=engine(db,async()=>"ok");
 e.dispatch(cfg);
 for(let i=0;i<6;i++)await e.tick();
 const job=db.jobs()[0];
 assert.notEqual(job.status,"已交付");
 assert(!job.output);
 assert(job.events.some(x=>x.event.includes("审查结论不明")));
});
test("unknown members and failed message write leave no orphan task", (t) => {
  const { db, cfg, e } = setup(t, "");
  assert.throws(() => e.dispatch({ ...cfg, members: ["a", "z"] }));
  db.save = () => {
    throw Error("write error");
  };
  assert.throws(() => e.dispatch(cfg), /write error/);
  assert.equal(db.jobs().length, 0);
  assert.equal(db.state().threads.length, 0);
});
test("simple prompt: one response without file, then queued @ follows the same thread only", async (t) => {
  const { db, cfg, e, seen } = setup(
    t,
    JSON.stringify({ mode: "reply", answer: "蓝色" }),
  );
  e.dispatch({ ...cfg, goal: "嗨" });
  e.dispatch({ ...cfg, goal: "@工程师 继续" });
  for (let i = 0; i < 5; i++) await e.tick();
  const [second, first] = db.jobs();
  assert.deepEqual(seen, ["a", "c"]);
  assert.equal(first.output, undefined);
  assert.equal(second.context[0][1], "蓝色");
  assert.throws(() => e.dispatch({ ...cfg, goal: "@分析师 继续" }));
  const state = db.state();
  state.threads[0].contextStart = 2;
  state.threads[0].manager = "b";
  db.save(state);
  e.dispatch(cfg);
  assert.equal(db.jobs()[0].manager, "b");
  assert.deepEqual(db.jobs()[0].parents, []);
});
test("no project: expert answers without creating artificial document", async (t) => {
  const { db, cfg, e, seen } = setup(
    t,
    JSON.stringify({ mode: "solo", author: "M3", plan: "解释" }),
  );
  e.dispatch({ ...cfg, project: "" });
  for (let i = 0; i < 4; i++) await e.tick();
  assert.deepEqual(seen, ["a", "c"]);
  assert.equal(db.jobs()[0].status, "已交付");
  assert(!db.jobs()[0].output);
});
test("multi-role collaboration, reject, revise and re-review", async (t) => {
  const { db, cfg } = setup(t, "");
  const calls = [];
  const e = engine(db, async (p, k, m) => {
    calls.push(p.model);
    if (calls.length === 1)
      return JSON.stringify({
        mode: "team",
        author: "M2",
        reviewer: "M4",
        why: "专长",
        plan: "说明",
        parts: [
          { member: "M3", task: "评估实现" },
          { member: "M4", task: "不得自审" },
        ],
      });
    if (calls.length === 3) assert.match(m.at(-1).content, /评估实现/);
    if (calls.length === 4) return "退回：补充限制";
    if (calls.length === 5) assert.match(m.at(-1).content, /补充限制/);
    return calls.length===6 ? "通过：修订符合要求" : "ok";
  });
  e.dispatch(cfg);
  for (let i = 0; i < 9; i++) await e.tick();
  assert.deepEqual(calls, ["a", "b", "c", "e", "b", "e", "a"]);
  assert(db.jobs()[0].output);
});
test("amendment aborts an active task without publishing stale output", async (t) => {
  const { db, cfg } = setup(t, "");
  let release;
  const e = engine(
    db,
    async () =>
      new Promise((r) => {
        release = r;
      }),
  );
  e.dispatch(cfg);
  const running = e.tick();
  e.dispatch({ ...cfg, goal: "补充：只写三条" });
  release("过期");
  await running;
  const [fresh, old] = db.jobs();
  assert.equal(old.status, "已取消");
  assert(!old.output);
  assert(fresh.goal.includes("只写三条") && fresh.goal.includes(cfg.goal));
});
