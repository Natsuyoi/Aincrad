import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import P from "../desktop/project.cjs";
import Dev from "../desktop/develop.cjs";
import { execFileSync } from "node:child_process";
function project(t) {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-check-repo-"));
  t.after(() => fs.rmSync(r, { recursive: true, force: true, maxRetries: 3 }));
  P.write(r, "src/a.mjs", undefined, "export const a=1;\n");
  P.write(
    r,
    "a.test.mjs",
    undefined,
    'import test from "node:test";import {a} from "./src/a.mjs";test("valid",()=>{if(a<1)throw Error()})\n',
  );
  const git = (...args) =>
    execFileSync(
      "git",
      ["-c", "core.autocrlf=false", "-c", "core.hooksPath=NUL", ...args],
      { cwd: r },
    );
  git("init", "-q");
  git("add", ".");
  git(
    "-c",
    "commit.gpgsign=false",
    "-c",
    "user.name=Test",
    "-c",
    "user.email=t@example.invalid",
    "commit",
    "-qm",
    "base",
  );
  return r;
}
test("reject traversal, secrets, stale saves, shell and changes to existing tests", (t) => {
  const r = project(t);
  for (const n of [
    "../a.js",
    ".git/a.js",
    "private/a.json",
    "token.json",
    "NUL.txt",
    "x\\a.js",
  ])
    assert.throws(() => P.guard(r, n, true));
  assert.throws(() => P.write(r, "src/a.mjs", "wrong", "edited"));
  assert.throws(() => P.terminal(r, "node src/a.mjs & whoami"));
  assert.throws(
    () =>
      P.patch(
        '{"files":[{"path":"a.test.mjs","content":"skip"}]}',
        P.snapshot(r),
      ),
    /原有测试/,
  );
  assert(P.terminal(r, "node --test").ok);
});
test("baseline, failure, review gate, review rejection, delivery and rollback", (t) => {
  const r = project(t);
  const j = {
    folder: r,
    dev: Dev.start(r),
    steps: [
      {},
      {},
      { by: "writer", name: "执行" },
      { name: "审查", by: "reviewer" },
    ],
  };
  const submit = (x) =>
    Dev.accept(
      j,
      j.steps[2],
      JSON.stringify({
        files: [
          { path: "src/a.mjs", content: "export const a=" + x + ";\n" },
          {
            path: "new.test.mjs",
            content:
              'import test from "node:test";import {a} from "./src/a.mjs";test("new",()=>{if(a!==2)throw Error()})\n',
          },
        ],
      }),
    );
  assert.equal(submit(0), null);
  assert(submit(2));
  assert.throws(() => Dev.deliver(j));
  assert.equal(Dev.accept(j, j.steps[3], "退回：修改"), null);
  assert(submit(2));
  assert.match(j.dev.diff, /new\.test\.mjs/);
  j.steps[2].by = "writer";
  j.steps[3].by = "writer";
  j.steps[3].text = Dev.accept(j, j.steps[3], "通过：符合需求");
  assert.throws(() => Dev.deliver(j));
  j.steps[3].by = "reviewer";
  assert.equal(Dev.deliver(j).passed, 2);
  assert(P.terminal(r, "git diff").stdout.includes("+export const a=2"));
  P.apply(j, true);
  assert.deepEqual(P.snapshot(r), j.dev.base);
  assert.equal(P.clean(r), j.dev.head);
  P.write(r, "note.txt", undefined, "concurrent");
  assert.throws(() => P.apply(j));
  assert.deepEqual(P.snapshot(r), j.dev.base);
});
