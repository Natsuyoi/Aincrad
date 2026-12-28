import test from "node:test";
import assert from "node:assert/strict";
test("CLI CRLF is not a contradiction; extra output lines are invalid", async () => {
  const j = job();
  await audit(j, local, "通过：2", ask({ expected: "144\r\n" }), () => {});
  check(j);
  await assert.rejects(
    audit(j, local, "通过：2", ask({ expected: "144\n2" }), () => {}),
    /格式/,
  );
  assert.throws(() => check(j));
});
test("delivery replays a new boundary after rework; a regression cannot ship", async () => {
  const j = job();
  j.goal += "两轮验收";
  await audit(
    j,
    local,
    "补测：2",
    ask({ newInput: "15", newExpected: "225" }),
    () => {},
  );
  j.dev.challenge = "增加边界";
  j.dev.edits["cli.mjs"] = "console.log(144)";
  const rejected = await audit(j, local, "通过：2", ask(), () => {});
  assert.match(rejected, /退回/);
  assert.throws(() => check(j));
});
import { audit, check, play } from "../desktop/evidence.cjs";
function job() {
  return {
    goal: "计算平方",
    dev: {
      base: {
        "README.md": "$ node cli.mjs 12 => 144\n",
        "cli.mjs": "console.log(Number(process.argv[2])**2)",
        "base.test.mjs": "import test from 'node:test'; test('one',()=>{})",
      },
      edits: {},
      run: { count: 1 },
      diff: "",
    },
  };
}
const local = { actual: "local", claim: { input: "12", expected: "2" } };
function ask(extra = {}, via = "other") {
  return async () => ({
    via,
    text: JSON.stringify({
      input: "12",
      expected: "144",
      verdict: "通过",
      why: "符合平方",
      ...extra,
    }),
  });
}
test("wrong local approval is corrected from runnable immutable contract; stale proof rejected", async () => {
  const j = job();
  const result = await audit(j, local, "通过：输出2", ask(), () => {});
  assert.match(result, /纠正原审查预期/);
  assert.equal(j.dev.audits[0].probes[0].actual, "144");
  check(j);
  j.dev.edits["cli.mjs"] = "console.log(2)";
  assert.throws(() => check(j), /失效/);
});
test("a second model cannot override failing CLI even if both approve", async () => {
  const j = job();
  j.dev.edits["cli.mjs"] = "console.log(2)";
  await assert.rejects(
    audit(j, local, "通过：2", ask({ expected: "2" }), () => {}),
    /验证未通过/,
  );
  assert.throws(() => check(j));
});
test("reject same reviewer, unparseable verdicts, unsafe argv and unresolved rejection", async () => {
  const j = job();
  for (const f of [
    ask({}, "local"),
    async () => ({ via: "other", text: "通过" }),
    ask({ input: "999" }),
  ])
    await assert.rejects(audit(j, local, "通过：2", f, () => {}));
  assert.throws(() => play(j.dev, "xx;echo"), /测试格式异常/);
  await assert.rejects(
    audit(j, { actual: "local" }, "退回：逻辑错误", ask(), () => {}),
    /异议/,
  );
});
test("blind model proposes failing boundary: reject instead of approving", async () => {
  const j = job();
  j.goal += "两轮验收";
  j.dev.edits["cli.mjs"] = "console.log(144)";
  const result = await audit(
    j,
    local,
    "补测：2",
    ask({ newInput: "13", newExpected: "169" }),
    () => {},
  );
  assert.match(result, /^退回/);
  assert.throws(() => check(j));
});
