import test from "node:test";
import assert from "node:assert/strict";
import S from "../desktop/stack.cjs";
const combo = (db = "sqlite3") => ({
  "mono/用户/web/package.json": JSON.stringify({
    dependencies: { vue: "3" },
    devDependencies: { vite: "6" },
  }),
  "mono/用户/web/package-lock.json": "{}",
  "svc/requirements.txt": "Django==5.2.0",
  "svc/manage.py":
    "os.environ.setdefault('DJANGO_SETTINGS_MODULE','x.settings')",
  "svc/x/settings.py":
    "DATABASES={'default':{'ENGINE':'django.db.backends." + db + "'}}",
});
test("discover Vue/Vite and Django service independent of directory names", () => {
  const p = S.detect(combo());
  assert.deepEqual(p.frameworks, ["Vue", "Vite", "Django"]);
  assert.deepEqual(p.db, ["SQLite"]);
  assert.equal(p.entry, "manage.py");
  assert.equal(p.front, "mono/用户/web/");
  assert.ok(p.supported);
});
for (const [driver, db] of [
  ["postgresql", "PostgreSQL"],
  ["mysql", "MySQL"],
  ["mongodb", "MongoDB"],
]) {
  test("classify " + db + " without attaching to an external database", () => {
    const p = S.detect(combo(driver));
    assert.deepEqual(p.db, [db]);
    assert.equal(p.supported, false);
  });
}
const app = {
  "client/package.json": '{"dependencies":{"react":"19","next":"15"}}',
  "client/package-lock.json": "{}",
  "server/requirements.txt": "fastapi==0.115.0",
  "server/core/asgi.py": "import sqlite3\nservice = FastAPI()",
};
test("variable ASGI import detected and multiple API candidates not auto-started", () => {
  const p = S.detect(app);
  assert.equal(p.entry, "core.asgi:service");
  assert.deepEqual(p.frameworks, ["React", "Next.js", "FastAPI"]);
  assert.ok(p.supported);
  assert.equal(
    S.detect({ ...app, "server/other.py": "app=FastAPI()" }).supported,
    false,
  );
});
test("patch scopes, stale approval and missing database evidence", () => {
  const d = { stack: S.detect(app), base: app };
  for (const name of [
    "client/../oops.tsx",
    "client/x.config.js",
    "server/.env",
    "other/secret.py",
  ])
    assert.throws(() =>
      S.patch(
        d,
        JSON.stringify({
          files: [
            { path: name, append: "hello" },
            { path: "server/core/asgi.py", append: "ok" },
          ],
        }),
      ),
    );
  assert.throws(() =>
    S.check({ dev: { run: { ok: true, reload: true }, audits: [] } }),
  );
});
test("model cannot supply executable browser commands or remote addresses", () => {
  const spec = {
    page: "/ready",
    api: "/api/check",
    good: "正常",
    bad: "失败",
    json: { ok: 1 },
    button: "#refresh",
  };
  assert.equal(S.validate(spec), spec);
  for (const x of [
    { page: "https://example.invalid" },
    { button: 'document.querySelector("x")' },
    { api: "//external" },
  ])
    assert.throws(() => S.validate({ ...spec, ...x }));
});
