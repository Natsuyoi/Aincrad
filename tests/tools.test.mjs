import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import T from "../desktop/tools.cjs";
import P from "../desktop/project.cjs";
import store from "../desktop/store.cjs";
const work = () => ({
  goal: "检查命令行格式",
  dev: {
    base: {
      "cli.mjs": "console.log('ok')",
      "README.md": "$ node cli.mjs 3 => ok\n",
    },
  },
});
test("MCP actual process, contextual choice, fallback and executable acceptance", async () => {
  const menu = await T.catalog({});
  const j = work();
  await T.select(j, '{"skill":"cli","tool":"cli_contract"}', {}, menu);
  assert.equal(j.automation.via, "model");
  assert.match(j.dev.guidance, /node cli\.mjs 3/);
  assert.equal(T.verify(j), undefined);
  assert.equal(j.automation.checks, 1);
  j.dev.edits = { "cli.mjs": "console.log('bad')" };
  assert.match(T.verify(j), /未通过/);
  j.goal = "修复边界问题";
  await T.select(j, '{"tool":"fake","skill":"fake"}', {}, menu);
  assert.equal(j.automation.via, "rules");
  assert.equal(j.automation.tool, "test_inventory");
});
test("SKILL.md and independent CJS MCP service: persist, call, pin and remove", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-test-"));
  const dbfile = path.join(dir, "db.sqlite");
  let db = store.create(dbfile, {});
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const skill = path.join(dir, "SKILL.md"),
    plugin = path.join(dir, "audit.cjs");
  const raw =
    "---\nname: time-format\ndescription: 验证时间显示\n---\n检查分钟进位";
  fs.writeFileSync(skill, raw);
  await T.install(db, skill, P.hash(raw));
  await assert.rejects(T.install(db, skill, P.hash(raw)), /重复/);
  assert.throws(() => T.parseSkill(raw.replace("time-format", "../escape")));
  const source =
    'const rl=require("node:readline").createInterface({input:process.stdin})\nlet ready=false\nrl.on("line",s=>{\n const {id,method,params}=JSON.parse(s)\n if(method==="notifications/initialized"){ready=true;return}\n let result\n if(method==="initialize") result={protocolVersion:"2025-06-18",capabilities:{tools:{}},serverInfo:{name:"audit",version:"1"}}\n else if(ready&&method==="tools/list") result={tools:[{name:"count_files",inputSchema:{type:"object",properties:{files:{type:"object"}},required:["files"]}}]}\n else if(ready&&method==="tools/call"&&params.name==="count_files")result={content:[{type:"text",text:"files:"+Object.keys(params.arguments.files).length}]}\n console.log(JSON.stringify({jsonrpc:"2.0",id,result}))\n})';
  fs.writeFileSync(plugin, source);
  await T.install(db, plugin, P.hash(source));
  db.close();
  db = store.create(dbfile, {});
  const j = work(),
    menu = await T.catalog(db),
    reply = '{"tool":"count_files","skill":"time-format"}';
  await T.select(j, reply, db, menu);
  assert.match(j.dev.guidance, /检查分钟进位/);
  assert.match(j.dev.guidance, /files:2/);
  assert.equal(j.automation.plugin, "audit");
  fs.appendFileSync(plugin, "\n");
  await assert.rejects(T.select(j, reply, db, menu), /已变化/);
  db.uninstall("audit");
  db.uninstall("time-format");
  assert.deepEqual(db.addons(), []);
});
