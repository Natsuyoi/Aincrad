const { randomBytes } = require("node:crypto");
const page = require("./muse-page.cjs");
let win,
  busy = false;
function connect(show = false) {
  const { BrowserWindow } = require("electron");
  if (!win || win.isDestroyed()) {
    win = new BrowserWindow({
      title: "Aincrad · Muse",
      show: false,
      width: 970,
      height: 760,
      autoHideMenuBar: true,
      webPreferences: {
        partition: "persist:aincrad-muse",
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });
    const w = win.webContents;
    const safe = (x) => {
      try {
        const u = new URL(x);
        return (
          u.protocol === "https:" &&
          !u.port &&
          [
            "muse.ai",
            "www.muse.ai",
            "auth.muse.ai",
            "auth.meta.com",
            "accountscenter.meta.com",
            "accountscenter.facebook.com",
            "www.facebook.com",
            "www.instagram.com",
            "accounts.google.com",
          ].includes(u.hostname)
        );
      } catch {
        return false;
      }
    };
    for (const e of ["will-navigate", "will-redirect"])
      w.on(e, (ev, url) => {
        if (!safe(url)) ev.preventDefault();
      });
    w.session.setPermissionRequestHandler((_w, _p, cb) => cb(false));
    w.setWindowOpenHandler(({ url }) => {
      if (safe(url)) w.loadURL(url).catch(() => {});
      return { action: "deny" };
    });
    win.loadURL("https://muse.ai/").catch(() => {});
  }
  if (show) {
    win.show();
    win.focus();
  }
  return win.webContents;
}
function close() {
  if (win && !win.isDestroyed()) win.destroy();
}
async function ask(messages, signal, ctx) {
  if (busy) throw Error("Muse 繁忙");
  busy = true;
  const step = ctx?.step || {},
    save = ctx?.save || (() => {});
  const tag = step.museTag || "AS" + randomBytes(5).toString("hex");
  const prompt =
    "Aincrad 独立请求。回执编号 " +
    tag +
    "。只用纯文本单段回答，不调用工具。" +
    messages
      .map((x) => x.content)
      .join(" ")
      .slice(-9000) +
    " 回答以 " +
    tag +
    " 加空格开头，末尾写完毕。编号、结论、依据、完毕必须在同一段，不加标点后缀。";
  try {
    if (process.env.AINCRAD_TEAM && process.env.AINCRAD_MUSE_HOST)
      return await require("./local.cjs").muse(prompt, tag, step, save, signal);
    const w = connect();
    const run = async (op) => {
      if (signal.aborted) throw Error("已停止");
      if (w.isDestroyed() || w.getURL() !== "https://muse.ai/") return "login";
      return w.executeJavaScript(
        "(" +
          page.toString() +
          ")(" +
          JSON.stringify({ op, tag, prompt }) +
          ")",
      );
    };
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 1600));
      const state = await run("probe");
      if (state === "login" && i > 6) throw Error("Muse 未登录");
      if (step.museTag) {
        const ans = await run("read");
        if (ans?.startsWith(tag + " ") && ans.endsWith("完毕")) {
          const content = ans.slice(tag.length + 1, -2).trim();
          if (!content) continue;
          if (/^(额度|积分|余额|quota|429)/i.test(content)) {
            delete step.museTag;
            save();
            throw Error("额度不足");
          }
          return content;
        }
        continue;
      }
      if (state !== "ready") continue;
      if ((await run("stage")) !== "staged") continue;
      await new Promise((r) => setTimeout(r, 850));
      if ((await run("check")) !== "matched") throw Error("Muse 草稿未确认");
      step.museTag = tag;
      save();
      if ((await run("send")) !== "sent")
        throw Error("Muse 已发送待回执，超时");
    }
    throw Error(step.museTag ? "已发送待回执，超时" : "Muse 离线");
  } finally {
    busy = false;
  }
}
module.exports = { ask, connect, close };
