const { dialog, nativeTheme, safeStorage } = require("electron");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
module.exports = async ({ win, db, home, app }) => {
  const live = process.env.AINCRAD_TEST_MODEL;
  const out = path.join(__dirname, "../artifacts");
  fs.mkdirSync(out, { recursive: true });
  const page = win.webContents,
    run = (x) => page.executeJavaScript(x);
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const wait = async (x, n = 100) => {
    while (n--) {
      if (await run(x)) return;
      await pause(100);
    }
    throw Error(
      "timeout " +
        x +
        " " +
        (await run("document.querySelector('.error')?.innerText")),
    );
  };
  const click = async (sel) => {
    await wait("!!document.querySelector(" + JSON.stringify(sel) + ")");
    await run("document.querySelector(" + JSON.stringify(sel) + ").click()");
    await pause(120);
  };
  const fill = async (sel, value) => {
    await run(
      "((x,v)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(x),'value').set.call(x,v);x.dispatchEvent(new Event(x.tagName==='SELECT'?'change':'input',{bubbles:true}))})(document.querySelector(" +
        JSON.stringify(sel) +
        ")," +
        JSON.stringify(value) +
        ")",
    );
    await pause(100);
  };
  const snap = async (name) => {
    await pause(300);
    await page.capturePage();
    await pause(300);
    fs.writeFileSync(
      path.join(out, name + ".png"),
      (await page.capturePage()).resize({ width: 1040 }).toPNG(),
    );
  };
  await wait("!!document.querySelector('.hero')");
  assert.equal(db.state().layout.theme, "system");
  if (
    safeStorage.isEncryptionAvailable() &&
    (process.platform !== "linux" ||
      safeStorage.getSelectedStorageBackend() !== "basic_text")
  ) {
    const probe = {
      kind: "openai",
      url: "https://example.org/v1",
      name: "probe",
      model: "test",
      key: "ephemeral-test-value",
    };
    const { id, list } = db.provider(probe);
    assert(!JSON.stringify(list).includes(probe.key));
    assert.equal(db.get(id).key, probe.key);
    assert.throws(() =>
      db.draft({ ...probe, id, key: "", url: "https://example.net/v1" }),
    );
    db.remove(id);
    console.log("PASS OS secret roundtrip and endpoint isolation");
  }
  nativeTheme.themeSource = "light";
  await snap("light");
  await click("#settings");
  await click("#dark");
  await click("#flip");
  await click("section header button");
  await snap("dark");
  await click("#settings");
  await click("#flip");
  await click("#light");
  await click("section header button");
  const folder = path.join(home, "demo");
  fs.mkdirSync(folder);
  dialog.showOpenDialog = async (_, options) => ({
    canceled: false,
    filePaths: [
      options.filters ? path.join(__dirname, "../desktop/icon.png") : folder,
    ],
  });
  await click("#addProject");
  await click("#folder");
  await fill("#projectName", "设计实验室");
  await click("#save");
  assert.equal(db.state().projects[0].path, folder);
  const mock = http.createServer(async (req, res) => {
    let data = "";
    for await (const buf of req) data += buf;
    const name = live || "sandbox";
    if (req.url === "/models")
      return res.end(JSON.stringify({ data: [{ id: name }] }));
    const body = JSON.parse(data);
    res.end(
      JSON.stringify({
        choices: [
          {
            message: {
              content: body.messages[0].content.includes("短句")
                ? "persona-ok"
                : "default-ok",
            },
          },
        ],
      }),
    );
  });
  await new Promise((done) => mock.listen(0, "127.0.0.1", done));
  await click("#addMember");
  await fill("#name", "Mira");
  await fill("#role", "编辑");
  await fill("#persona", "请用短句回答。");
  await click("#avatar");
  await snap("member");
  await click("#connect");
  if (!live) await fill("#providerId", "sandbox");
  else await click("#presets");
  if (live) await fill("#kind", "ollama");
  else {
    await fill("#service", "Sandbox");
    await fill("#url", "http://127.0.0.1:" + mock.address().port);
  }
  await click("#test");
  await wait("document.querySelector('#model').value.length>0");
  await fill("#model", live || "sandbox");
  await click("#save");
  await click("#save");
  const m = db.state().members.at(-1);
  assert.equal(m.name, "Mira");
  assert(m.avatar.startsWith("data:image/"));
  assert(m.provider);
  await snap("project");
  await fill("textarea", "请只回复：连接成功");
  await click("#send");
  await wait('document.querySelectorAll("article").length===2', 1600);
  const t = db.state().threads[0];
  assert.equal(t.project, db.state().projects[0].id);
  const a = t.messages[1];
  assert(!a.error, a.text);
  assert(a.text.length > 0);
  if (!live) assert.equal(a.text, "persona-ok");
  console.log(
    "PASS",
    live ? "Ollama live" : "compatible mock",
    a.text.slice(0, 50),
  );
  await snap("chat");
  await click("#new");
  await click(".edit");
  await fill("#binding", m.provider);
  await click("#save");
  await click("#team");
  await click(".picker button");
  await click("#team");
  if (!live) {
    if (await run("!!document.querySelector('#mode')")) await click("#mode");
    await fill("textarea", "parallel");
    await click("#send");
    await wait('document.querySelectorAll("article").length===3');
    assert.equal(
      new Set(
        db
          .state()
          .threads[0].messages.slice(1)
          .map((x) => x.member),
      ).size,
      2,
    );
    console.log("PASS parallel");
  }
  if (!live) {
    await click("#center");
    await click("#nav-plugins");
    await snap("plugins");
    await click("#nav-workflow");
    assert.equal(await run("document.querySelector('.adjust').open"), false);
    assert.ok(
      (await run("document.querySelectorAll('.assignments .face').length")) >=
        2,
    );
    await click(".adjust summary");
    await wait("document.querySelector('#format').offsetWidth>0");
    await click(".adjust summary");
    await fill("#goal", "整理本周进展，给团队一份简短的验收说明。");
    await snap("team");
    await click("#startFlow");
    await wait(
      "document.querySelector('.events')?.textContent.includes('已写入')",
      200,
    );
    assert.equal(db.jobs()[0].status, "已交付");
    await snap("flow");
    await click("section header button");
    console.log("PASS workflow via renderer / SQLite / disk");
  }
  mock.close();
  const loaded = new Promise((done) => page.once("did-finish-load", done));
  page.reload();
  await loaded;
  await click(".thread");
  await wait("!!document.querySelector('article')");
  assert.equal(await run("document.querySelectorAll('.person img').length"), 1);
  assert.equal(
    await run("document.querySelector('article .copy').textContent"),
    db.state().threads[0].messages[0].text,
  );
  assert.equal(
    await run("document.querySelector('.shell').dataset.theme"),
    "light",
  );
  assert.equal(await run("document.querySelectorAll('.person').length"), 2);
  console.log(
    "PASS persistence, project, native image crop, persona, themes, sidebars",
  );
  await click(".sources button");
  await click(".danger");
  await click("#save");
  await wait("!!document.querySelector('.error')");
  assert.equal(db.list().length, 1);
  console.log("PASS in-use service protected");
  app.exit(0);
};
