import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../desktop/store.cjs";
import { parse, organize } from "../desktop/organize.cjs";
const card = {
  format: "Markdown",
  title: "编辑",
  why: "独立复核",
  plan: "三条",
  author: { name: "作者", responsibility: "撰写" },
  reviewer: { role: "校对", task: "核对" },
};
test("accept explanation, normalized format and aliases", () => {
  const p = parse("说明：\n" + JSON.stringify(card) + "\n完成");
  assert.deepEqual(p.roles, [
    ["作者", "撰写"],
    ["校对", "核对"],
  ]);
});
test("distinguish invalid shape, duplicate role, unknown connection", () => {
  assert.throws(() => parse("bad"), /JSON/);
  assert.throws(
    () => parse(JSON.stringify({ ...card, reviewer: null })),
    /缺少审查/,
  );
  assert.throws(
    () => parse(JSON.stringify({ ...card, reviewer: card.author })),
    /重名/,
  );
  assert.throws(
    () =>
      parse(
        JSON.stringify({ ...card, author: { ...card.author, service: "S9" } }),
        [{ slot: "S0" }],
      ),
    /未授权/,
  );
});
test("guided correction and actionable failure without raw outputs", async () => {
  const db = {
    get: () => ({ p: { kind: "codex", model: "default", id: "a" } }),
    state: () => ({ members: [{ id: "asuna", provider: "a" }], threads: [] }),
  };
  const task = { member: "asuna", id: "x", goal: "说明文档" };
  let i = 0;
  const fixed = await organize(db, task, new Map(), async (p, k, msg) => {
    if (!i++) return "sensitive";
    assert.match(msg.at(-1).content, /完整的 JSON/);
    assert(!msg.at(-1).content.includes("sensitive"));
    return JSON.stringify(card);
  });
  assert.equal(fixed.title, "编辑");
  await assert.rejects(
    organize(db, task, new Map(), async () => "sensitive"),
    /^Error: 未创建团队：模型没有返回完整的 JSON 计划。$/,
  );
});
test("aliases unique, model list persisted, manual ID allowed", (t) => {
  const db = create(":memory:", {});
  t.after(() => db.close());
  const cfg = {
    custom: true,
    name: "studio",
    kind: "anthropic",
    model: "outside",
    url: "https://example.com/v1",
    providerId: "my-team",
    catalog: ["abc", "abc", "def"],
  };
  const { id } = db.provider(cfg);
  assert.throws(() => db.provider(cfg), /占用/);
  assert.throws(() => db.provider({ ...cfg, providerId: "1A" }), /小写/);
  db.provider({ ...cfg, id });
  assert.deepEqual(db.get(id).p.catalog, ["abc", "def"]);
  assert.equal(db.get(id).p.model, "outside");
});
