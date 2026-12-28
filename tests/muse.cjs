const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
let clicks = 0,
  reply = "",
  sent = "";
class Area {
  get value() {
    return sent;
  }
  set value(v) {
    sent = v;
  }
  dispatchEvent() {}
}
const box = new Area(),
  chat = { innerText: "", querySelectorAll: () => [{ innerText: reply }] };
const send = {
  getAttribute: () => "发送",
  getClientRects: () => [1],
  click: () => clicks++,
};
const ctx = {
  location: { origin: "https://muse.ai", pathname: "/" },
  HTMLTextAreaElement: Area,
  Event: class {},
  document: {
    querySelector: (q) =>
      q.startsWith("#") ? chat : q.startsWith("textarea") ? box : null,
    querySelectorAll: () => [send],
  },
};
const fn = vm.runInNewContext(
  "(" + require("../desktop/muse-page.cjs").toString() + ")",
  ctx,
);
const tag = "AS000000abcd",
  run = (op) => fn({ op, tag, prompt: "测试 " + tag });
ctx.location.origin = "https://invalid.test";
assert.equal(run("stage"), "login");
ctx.location.origin = "https://muse.ai";
sent = "草稿";
assert.equal(run("stage"), "busy");
assert.equal(sent, "草稿");
sent = "";
assert.equal(run("probe"), "ready");
assert.equal(run("stage"), "staged");
assert.equal(run("check"), "matched");
assert.equal(run("send"), "sent");
assert.equal(clicks, 1);
sent = "";
chat.innerText = tag;
assert.equal(run("stage"), "busy");
reply = "AS1111111111 无关完毕";
assert.equal(run("read"), "");
reply = tag + " 半段";
assert.equal(run("read"), "");
reply = tag + " 完整回复完毕";
assert.equal(run("read"), reply);
reply = tag + "：通过：已核实完毕。";
assert.equal(run("read"), tag + " 通过：已核实完毕");
console.log(
  "PASS offline only: origin, draft, stage, guarded send, duplicate, mismatch, partial, exact",
);
