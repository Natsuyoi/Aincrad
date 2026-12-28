import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { endpoint, context, request } from "../desktop/providers.cjs";
test("reject unsafe endpoints", () => {
  for (const x of [
    "file:///test",
    "http://example.com",
    "https://user:pass@example.com",
    "https://example.com/?token=x",
  ])
    assert.throws(() => endpoint(x));
  assert.equal(endpoint("http://127.0.0.1:11434/"), "http://127.0.0.1:11434");
});
test("context isolates peers and excludes failed replies", () => {
  const c = context(
    { id: "a", name: "Nova", persona: "用中文", role: "助手" },
    [
      { role: "assistant", member: "b", text: "peer" },
      { role: "assistant", member: "a", text: "bad", error: true },
    ],
    "hello",
  );
  assert.equal(c.length, 2);
  assert.match(c[0].content, /用中文/);
});
test("two protocols, bearer auth, no redirects, limits and abort", async (t) => {
  const s = createServer(async (req, res) => {
    if (req.url === "/redirect/models") {
      res.writeHead(302, { Location: "/models" });
      return res.end();
    }
    if (req.headers.authorization !== "Bearer test") {
      res.writeHead(401);
      return res.end();
    }
    let data = "";
    for await (const x of req) data += x;
    if (data && JSON.parse(data).model !== "test") {
      res.writeHead(429);
      return res.end();
    }
    res.end(
      JSON.stringify(
        {
          "/models": { data: [{ id: "test" }] },
          "/api/tags": { models: [{ name: "test" }] },
          "/chat/completions": { choices: [{ message: { content: "OK" } }] },
          "/api/chat": { message: { content: "OK" } },
        }[req.url],
      ),
    );
  });
  await new Promise((done) => s.listen(0, "127.0.0.1", done));
  t.after(() => s.close());
  for (const kind of ["openai", "ollama"]) {
    const p = {
      kind,
      url: "http://127.0.0.1:" + s.address().port,
      model: "test",
    };
    assert.deepEqual(await request(p, "test"), ["test"]);
    assert.equal(await request(p, "test", []), "OK");
    await assert.rejects(request(p, "invalid"), /401/);
    await assert.rejects(request({ ...p, model: "limit" }, "test", []), /429/);
    await assert.rejects(request(p, "test", [], AbortSignal.abort()), /已停止/);
    if (kind === "openai")
      await assert.rejects(request({ ...p, url: p.url + "/redirect" }, "test"));
  }
});
