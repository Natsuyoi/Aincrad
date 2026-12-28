import { test } from "node:test";
import assert from "node:assert/strict";
import routes from "../desktop/routes.cjs";
import { parse } from "../desktop/organize.cjs";
import { create } from "../desktop/store.cjs";
import { engine } from "../desktop/workflow.cjs";
const p = {
  id: "base",
  kind: "codex",
  model: "default",
  url: "C:/private/path",
};
const m = {
  id: "x",
  provider: p.id,
  autoPick: true,
  persona: "x",
  name: "Alex",
  role: "dev",
};
const alt = {
  id: "api",
  kind: "openai",
  model: "fast",
  shared: true,
  skill: "校对",
  url: "https://example.invalid",
  key: "NEVER-EXPOSE",
};
const db = {
  list: () => [
    p,
    alt,
    { ...alt, id: "other", shared: false },
    { ...alt, id: "x", kind: "muse" },
  ],
  state: () => ({ members: [m] }),
  get: (id) => ({ p: { ...alt, id } }),
};
test("only consented aliases; no addresses or keys", () => {
  const a = routes.pool(db, m, p);
  assert.equal(a.length, 2);
  assert.equal(routes.choose(a, "S1").id, "api");
  assert.doesNotMatch(
    routes.instructions(a),
    /private|example|NEVER|other|muse/,
  );
  assert.throws(() => routes.choose(a, "https://example.org"));
  assert.throws(() => routes.validate(db, { ...a[1], model: "changed" }));
  assert.equal(
    routes.pool(
      { ...db, guard: { status: () => ({ until: Date.now() + 10000 }) } },
      m,
      p,
    ).length,
    1,
  );
});
test("private auto selects authorized service, respects fixed and revoked bindings", async () => {
  const run = (user, call) =>
    routes.pick(db, user, p, "", "hello", new AbortController().signal, call);
  assert.equal((await run(m, async () => '{"service":"S1"}')).p.id, "api");
  assert.equal(
    await run({ ...m, autoPick: false }, () => assert.fail()),
    undefined,
  );
  await assert.rejects(run(m, async () => '{"service":"S99"}'));
  try {
    await assert.rejects(
      run(m, async () => {
        alt.shared = false;
        return '{"service":"S1"}';
      }),
    );
  } finally {
    alt.shared = true;
  }
});
test("per-role connections follow duties not member order", () => {
  const o = {
    format: "markdown",
    title: "demo",
    plan: "verify",
    why: "proof",
    author: { role: "writer", task: "author", service: "S1" },
    reviewer: { role: "review", task: "quality", service: "S0" },
  };
  const options = routes.pool(db, m, p);
  assert.deepEqual(
    parse(JSON.stringify(o), options).connections.map((x) => x.kind),
    ["openai", "codex"],
  );
  o.author.service = "S55";
  assert.throws(() => parse(JSON.stringify(o), options));
});
test("unsharing blocks queued calls before dispatch, even in an existing mission", async (t) => {
  const db = create(":memory:", {});
  t.after(() => db.close());
  const add = (name, shared) =>
    db.provider({
      name,
      kind: "openai",
      model: "m",
      url: "https://example.org",
      shared,
    }).id;
  const l = add("main", false),
    a = add("api", true);
  const members = ["asuna", "review", "writer"].map((id) => ({
    id,
    name: id,
    role: id,
    persona: id,
    provider: id === "writer" ? a : l,
    routed: id === "writer",
  }));
  const ids = members.map((x) => x.id),
    thread = {
      id: "room",
      room: true,
      manager: "asuna",
      members: ids,
      autoTeam: true,
      messages: [],
      project: "",
      mission: {
        author: "writer",
        reviewer: "review",
        format: "markdown",
        connections: [a, l].map((id) => ({ id, model: "m", kind: "openai" })),
      },
    };
  db.save({ members, threads: [thread], projects: [] });
  const seen = [];
  const e = engine(db, async (p) => {
    seen.push(p.id);
    return "ok";
  });
  const cfg = { thread: "room", members: ids, project: "", goal: "写一份方案" };
  e.dispatch(cfg);
  db.provider({ ...db.get(a).p, shared: false });
  await e.tick();
  await e.tick();
  assert.deepEqual(seen, [l]);
  assert.equal(db.jobs()[0].status, "暂停");
});
