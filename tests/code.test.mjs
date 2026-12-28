import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assign,
  cases,
  source,
  repair,
  deliver,
  prompt,
} from "../desktop/code.cjs";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
function job() {
  const roster = {};
  for (const kind of ["muse", "asuna", "dsh", "codex"])
    roster[kind] = { name: kind, kind };
  return {
    manager: "asuna",
    goal: "网页工具 <script>",
    roster,
    steps: ["拆解", "执行", "测试", "审查", "定稿"].map((name) => ({ name })),
    tests: [["a", "a"]],
  };
}
test("dispatch honors pet choices, prevents self review and hides draft from test designer", () => {
  const j = job();
  const task = {
    author: "dsh",
    tester: "codex",
    reviewer: "Muse",
    why: "skills",
    plan: "build",
  };
  assign(j, JSON.stringify(task));
  assert.equal(j.route, "model");
  assert.deepEqual(
    j.steps.slice(1, 4).map((x) => x.id),
    ["dsh", "codex", "muse"],
  );
  j.steps[1].source = "hidden";
  assert(!prompt(j, j.steps[2]).includes("hidden"));
  task.reviewer = task.author;
  assign(j, JSON.stringify(task));
  assert.equal(j.route, "rules");
  assert.notEqual(j.steps[1].id, j.steps[3].id);
});
test("rejects invalid tests, I/O and incompatible generated code", () => {
  assert.throws(() => cases('[["a","b"],["a","b"],["b","b"],["c","b"]]'));
  assert.throws(() => source("function solve(input){fetch(input)}"));
  assert.throws(() => source("throw Error()"));
});
test("after review rejection invalidate prior pass and keep independent tests", () => {
  const j = job();
  j.passed = "x";
  j.steps[3].museTag = "old";
  j.steps[1].text = "old";
  repair(j, "fix");
  assert(!j.steps[3].museTag && !j.passed && !j.steps[1].text);
  assert.equal(j.tests.length, 1);
  repair(j, "fix");
  assert.throws(() => repair(j, "fix"));
});
test("only ship tested reviewed code; never overwrite edits", () => {
  const j = job();
  j.id = "demo";
  j.folder = mkdtempSync(join(tmpdir(), "tool-"));
  const code = (j.steps[1].source = source(
    "function solve(input){return input}",
  ));
  assert.throws(() => deliver(j));
  j.passed = createHash("sha256").update(code).digest("hex");
  j.steps[3].text = "退回";
  assert.throws(() => deliver(j));
  j.steps[3].text = "通过：符合要求";
  const { file } = deliver(j);
  assert(readFileSync(file, "utf8").includes("&lt;script&gt;"));
  writeFileSync(file, "edit");
  assert.throws(() => deliver(j));
  assert.equal(readFileSync(file, "utf8"), "edit");
});

test("independent arbitration keeps all inputs and rejects incomplete references", async () => {
  const { reconcile } = await import("../desktop/code.cjs");
  const rows = [
    ["unchanged", "A"],
    ["1000", "1:000"],
  ];
  assert.deepEqual(reconcile(rows, ["1000"], '["16:40"]'), [
    ["unchanged", "A"],
    ["1000", "16:40"],
  ]);
  assert.throws(() => reconcile(rows, ["1000"], "[]"));
});
