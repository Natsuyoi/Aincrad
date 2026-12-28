import test from "node:test";
import assert from "node:assert/strict";
import { parse, organize, balance } from "../desktop/organize.cjs";
const role = (role) => ({ role, task: "负责" + role });
const plan = {
  format: "repo",
  title: "仓储",
  plan: "核对三位小数",
  why: "职责分离",
  author: role("单位换算"),
  tester: role("边界设计"),
  reviewer: role("库存核对"),
};
const db = {
  state: () => ({
    members: [
      {
        id: "asuna",
        provider: "one",
        name: "Asuna",
        role: "lead",
        persona: "assistant",
      },
    ],
    threads: [],
  }),
  get: () => ({ p: { kind: "openai", model: "chat" } }),
};
const req = {
  member: "asuna",
  goal: "仓库内单位换算需要覆盖分数边界",
  id: "1",
};
test("domain specific roles, no guessed placement", () => {
  assert.deepEqual(
    parse(JSON.stringify(plan)).roles.map((x) => x[0]),
    ["单位换算", "边界设计", "库存核对"],
  );
  for (const diff of [
    { format: "shell" },
    { tester: null },
    { author: plan.reviewer },
    { reviewer: role("Asuna") },
  ])
    assert.throws(() => parse(JSON.stringify({ ...plan, ...diff })));
});
test("invalid plans repaired once without keyword fallback", async () => {
  let count = 0;
  const jobs = new Map();
  const p = await organize(db, req, jobs, async () =>
    ++count === 1 ? "bad" : JSON.stringify(plan),
  );
  assert.equal(count, 2);
  assert.equal(p.title, plan.title);
  assert.equal(jobs.size, 0);
  await assert.rejects(
    organize(db, req, jobs, async () => "{}"),
    /未创建团队/,
  );
});
test("ordinary chat creates no team and 402 never changes providers", async () => {
  assert.deepEqual(
    await organize(
      db,
      req,
      new Map(),
      async () => '{"format":"chat","answer":"请说明精度"}',
    ),
    { format: "chat", answer: "请说明精度" },
  );
  let n = 0;
  await assert.rejects(
    organize(db, req, new Map(), async () => {
      n++;
      throw Error("HTTP 402");
    }),
    /402/,
  );
  assert.equal(n, 1);
});
test("official check isolated from custom endpoints", async (t) => {
  let count = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    count++;
    assert.equal(url, "https://api.deepseek.com/user/balance");
    return { ok: true, json: async () => ({ is_available: false }) };
  });
  await balance({ kind: "openai", url: "https://example.org" }, "test");
  assert.equal(count, 0);
  await assert.rejects(
    balance({ kind: "openai", url: "https://api.deepseek.com/v1" }, "test"),
    /余额不足/,
  );
  assert.equal(count, 1);
});
