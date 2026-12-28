import test from "node:test";
import assert from "node:assert/strict";
import C from "../desktop/contracts.cjs";
import P from "../desktop/project.cjs";
const base = { "x.mjs": "export function twice(x){return x}" };
const edits = { "x.mjs": "export function twice(x){return x*2}" };
const row = (x) => ({
  label: "double " + x,
  target: "x.mjs#twice",
  args: [x],
  expected: 2 * x,
});
const cases = [1, 2, 3].map(row);
const reviewer = { actual: "local" };
const ask = (data) => async () => ({
  via: "other",
  text: JSON.stringify(data),
});
async function setup() {
  const j = {
    goal: "两轮验收",
    dev: { base, edits: { ...edits }, run: { count: 3 } },
  };
  await C.plan(j, reviewer, "", ask(cases));
  C.attach(j.dev);
  return j;
}
test("no CLI, no README and no baseline tests: red to green", async () => {
  const { dev } = await setup();
  assert.equal(dev.contract.red.ok, false);
  assert.equal(C.verify(dev).count, 3);
  assert.ok(C.verify(dev).ok);
  dev.edits["x.mjs"] = base["x.mjs"];
  assert.equal(C.verify(dev).ok, false);
});
test("malformed, duplicated and arbitrary targets fail closed", () => {
  for (const target of [
    "../x.mjs#twice",
    "x.mjs#constructor",
    "node:fs#readFileSync",
  ]) {
    assert.throws(() => C.validate(base, [...cases, { ...row(5), target }]));
  }
  assert.throws(() => C.validate(base, [...cases, row(1)]));
  assert.deepEqual(
    C.targets({
      "server.mjs": "import http from 'node:http'\nexport function start(){}",
    }),
    [],
  );
});
test("reject candidate replacing or modifying frozen tests", async () => {
  const { dev } = await setup();
  assert.throws(() => C.attach(dev));
  dev.edits[C.file] = "";
  assert.throws(() => C.verify(dev));
  delete dev.edits[C.file];
  dev.contract.rows[0].expected = 99;
  assert.throws(() => C.attach(dev));
});
test("regression introduced on rework and post-review tamper blocked", async () => {
  const j = await setup(),
    d = j.dev;
  const reply = ask({ verdict: "通过", why: "正确", extra: [row(7)] });
  assert.match(await C.audit(j, reviewer, "通过", reply, () => {}), /^补测/);
  j.dev.challenge = "extra";
  assert.throws(() => C.verify(d));
  d.edits = { ...edits };
  C.attach(d);
  assert.equal(C.verify(d).count, 4);
  d.run = P.tests({ ...base, ...d.edits });
  await C.audit(j, reviewer, "通过", reply, () => {});
  C.check(j);
  d.edits["x.mjs"] = base["x.mjs"];
  assert.throws(() => C.check(j));
});
test("same reviewer or unstructured sign-off cannot pass", async () => {
  const j = await setup();
  for (const q of [
    async () => ({ via: "local", text: "{}" }),
    ask({ verdict: "通过" }),
  ])
    await assert.rejects(C.audit(j, reviewer, "通过", q, () => {}));
  assert.throws(() => C.check(j));
});
