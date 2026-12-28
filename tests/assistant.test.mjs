import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { transformSync } from "esbuild";
const js = transformSync(
  fs.readFileSync(new URL("../src/assistant.ts", import.meta.url), "utf8"),
  { loader: "ts", format: "esm" },
).code;
const { proposal, hiring, design, recommendation } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
test("role request is distinct from consultation and file tasks", () => {
  for (const s of ["帮我创建两名成员", "招募一个程序员", "需要一名测试工程师"])
    assert(hiring(s));
  for (const s of [
    "如何创建成员？",
    "不要创建成员",
    "帮我创建一个测试文件",
    "推荐什么 API？",
  ])
    assert(!hiring(s));
});
test("profiles have no service or key authority; invalid profiles and duplicates", () => {
  const item = {
    name: "Asuna",
    role: "测试工程师",
    persona: "独立复核与验收",
    provider: "forged",
    model: "attacker",
    key: "private",
  };
  const roles = proposal(JSON.stringify({ members: [item, item] }), ["Asuna"]);
  assert.equal(roles[0].name, "Asuna 2");
  assert.equal(roles[1].name, "Asuna 3");
  assert.equal(roles[0].provider, undefined);
  assert.equal(roles[0].key, undefined);
  assert.equal(roles[0].model, undefined);
  assert.match(roles[0].advice, /推理/);
  assert.match(recommendation("开发工程师"), /长上下文/);
  for (const bad of [
    [],
    Array(6).fill(item),
    [{ ...item, persona: "https://invalid.test" }],
  ])
    assert.throws(() => proposal(JSON.stringify({ members: bad }), []));
});
test("malformed responses get labeled role templates only for known requests", () => {
  const x = design("创建一名开发工程师和一名测试工程师", "oops", []);
  assert(x.local);
  assert.equal(x.hires.length, 2);
  assert.throws(() => design("组建团队", "oops", []));
});

test("API guidance works before binding and never invents a balance", async () => {
  const { apiAdvice } = await import(
    "data:text/javascript;base64," + Buffer.from(js).toString("base64")
  );
  assert.match(apiAdvice("推荐什么 API？"), /Chat Completions/);
  assert.match(apiAdvice("离线开发用什么 API？"), /本机 Ollama/);
  assert.match(apiAdvice("预算有限，推荐开发 API", "ollama"), /共用现有/);
  assert.equal(apiAdvice("写一个 API 单元测试"), "");
});
test("do not clone the assistant persona when a model repeats it", () => {
  const x = design(
    "创建一名开发工程师和一名测试工程师",
    JSON.stringify({
      members: ["开发工程师", "测试工程师"].map((role) => ({
        name: "Asuna",
        role,
        persona: "团队助理",
      })),
    }),
    ["Asuna"],
  );
  assert(x.local);
  assert.notEqual(x.hires[0].persona, x.hires[1].persona);
});
