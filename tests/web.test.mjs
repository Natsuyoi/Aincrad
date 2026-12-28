import { test } from "node:test";
import assert from "node:assert/strict";
import W from "../desktop/web.cjs";
import P from "../desktop/project.cjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const rows = [
  { input: "x", title: "x", status: 201 },
  { input: " x", status: 409 },
  { input: "", status: 400 },
  { input: "y", title: "y", status: 201 },
];
const draft = {
  "rules.py": "def normalize(title):\n return title\n",
  "form.js": "ReactDOM",
  "board.js": "Vue",
};
test("browser cases require success, rejection and duplicates", () => {
  assert.equal(W.cases(rows).length, 4);
  assert.throws(() => W.cases(rows.filter((x) => x.status === 201)));
  assert.throws(() => W.cases([...rows, { input: "abc", status: 500 }]));
});
test("model cannot replace runner, requests to remote services rejected", () => {
  const patch = W.patch(
    JSON.stringify({ ...draft, "server.py": "replacement" }),
    rows,
  );
  assert.equal(patch["server.py"], undefined);
  assert.deepEqual(JSON.parse(patch["acceptance.json"]), rows);
  assert.throws(() =>
    W.patch(
      JSON.stringify({
        ...draft,
        "board.js": 'Vue; fetch("https://example.invalid")',
      }),
      rows,
    ),
  );
});
test("updated server, stale approval, missing persistence block delivery", (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "web-unit-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  for (const n of W.assets)
    fs.copyFileSync(path.join("desktop", "kit", n), path.join(folder, n));
  for (const [n, s] of Object.entries(draft))
    fs.writeFileSync(path.join(folder, n), s);
  const edits = W.patch(JSON.stringify(draft), rows),
    hash = P.hash(JSON.stringify(edits));
  const j = {
    folder,
    dev: {
      edits,
      rows,
      run: {
        hash,
        ok: true,
        reload: true,
        count: rows.length,
        seal: P.hash(JSON.stringify(rows)),
      },
      audits: [{ hash, via: "b", original: "a", action: "通过" }],
    },
  };
  W.check(j);
  j.dev.run.reload = false;
  assert.throws(() => W.check(j));
  j.dev.run.reload = true;
  edits["rules.py"] += " ";
  assert.throws(() => W.check(j));
  edits["rules.py"] = draft["rules.py"];
  fs.appendFileSync(path.join(folder, "server.py"), " ");
  assert.throws(() => W.check(j));
});
test("same-source review is not cross review", async () => {
  const j = { goal: "a", dev: { rows, run: { count: 4 } } };
  await assert.rejects(
    W.audit(
      j,
      { actual: "x" },
      "通过",
      async () => ({ via: "x", text: '{"verdict":"通过","why":"ok"}' }),
      () => {},
    ),
  );
});
