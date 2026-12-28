import { test } from "node:test";
import assert from "node:assert/strict";
import { transformSync } from "esbuild";
import { readFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { create } from "../desktop/store.cjs";
import { engine } from "../desktop/workflow.cjs";
const js = transformSync(
  readFileSync(new URL("../src/guide.ts", import.meta.url), "utf8"),
  { loader: "ts", format: "esm" },
).code;
const { recommend, buildTeam, isJob } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
test("privacy, budget, intent", () => {
  assert.equal(recommend("零预算，开发", 2).kind, "ollama");
  assert.equal(recommend("研究", 2).model, "deepseek-v4-pro");
  assert.equal(recommend("写作", 1).model, "deepseek-flash");
  assert(!isJob("怎么写一份报告？"));
  assert(isJob("请帮我制作一份清单"));
});
for (const decision of ["通过", "退回", "未知", "矛盾"])
  test("single API re-review " + decision, (t) => {
    const path = mkdtempSync(join(tmpdir(), "guide-")),
      db = create(join(path, "db"), {});
    t.after(() => db.close());
    const lead = {
      id: "asuna",
      name: "Asuna",
      role: "助理",
      persona: "调度",
      model: "chat",
      provider: db.provider({
        name: "test",
        kind: "openai",
        url: "http://localhost:9000",
        model: "chat",
      }).id,
    };
    let i = 0;
    const id = () => "id" + ++i,
      goal = "写一篇文章";
    const { members, thread } = buildTeam(
      { members: [lead] },
      lead,
      goal,
      id,
      "p",
    );
    assert.equal(buildTeam({ members }, lead, goal, id, "p").members.length, 3);
    thread.members.reverse();
    db.save({
      members,
      threads: [thread],
      projects: [{ id: "p", path, name: "test" }],
    });
    const replies = [
      "plan",
      "draft",
      '{"verdict":"退回","reason":"漏项"}',
      "updated",
      JSON.stringify({
        verdict: decision === "矛盾" ? "通过" : decision,
        reason: decision === "矛盾" ? "但缺少关键步骤" : "checked",
      }),
      "summary",
    ];
    const e = engine(db, async () => replies.shift());
    e.dispatch({
      thread: thread.id,
      project: "p",
      goal,
      members: thread.members,
    });
    return (async () => {
      for (let i = 0; i < 8; i++) await e.tick();
      const j = db.jobs()[0];
      assert.equal(j.steps[1].by, members[1].id);
      assert.equal(j.steps[2].by, members[2].id);
      if (decision === "通过")
        assert.equal(readFileSync(j.output.file, "utf8"), "updated");
      else assert(!j.output);
    })();
  });
