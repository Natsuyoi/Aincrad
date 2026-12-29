const fs = require("node:fs"),
  path = require("node:path");
const defaults = {
  read: true,
  write: true,
  run: true,
  plugins: true,
  fallback: "",
};
const tables = [
  "workspace",
  "providers",
  "flows",
  "extensions",
  "notes",
  "note_flags",
  "controls",
  "health",
];
function setup(db, crypto) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS controls(id INTEGER PRIMARY KEY,doc TEXT);CREATE TABLE IF NOT EXISTS health(id TEXT PRIMARY KEY,doc TEXT)",
  );
  const rows = (t) => db.prepare("SELECT * FROM " + t).all();
  const policy = () => ({
    ...defaults,
    ...JSON.parse(rows("controls")[0]?.doc || "{}"),
  });
  function allow(...keys) {
    for (const k of keys) if (!policy()[k]) throw Error("权限已关闭：" + k);
  }
  function set(k, value) {
    if (!Object.hasOwn(defaults, k) || typeof defaults[k] !== typeof value)
      throw Error("权限参数无效");
    db.prepare("INSERT OR REPLACE INTO controls VALUES(1,?)").run(
      JSON.stringify({ ...policy(), [k]: value }),
    );
  }
  const key = (m) => JSON.stringify([m.provider, m.model]);
  const status = (m) =>
    JSON.parse(
      db.prepare("SELECT doc FROM health WHERE id=?").get(key(m))?.doc || "{}",
    );
  function mark(m, at, error, retryMs = 0) {
    const prev = status(m);
    const failures = error ? (prev.failures || 0) + 1 : 0;
    const delay = failures
      ? Math.min(3600000, 60000 * 2 ** Math.min(failures - 1, 6))
      : 0;
    const reason = !error
      ? "最近成功"
      : /402|429|quota|insufficient|余额|额度|限流|rate.limit/i.test(error)
        ? "额度或限流"
        : "服务暂不可用";
    const state = {
      failures,
      reason,
      at,
      until: delay ? at + Math.max(delay, retryMs) : 0,
    };
    db.prepare("INSERT OR REPLACE INTO health VALUES(?,?)").run(
      key(m),
      JSON.stringify(state),
    );
    return state;
  }
  function backup(file) {
    if (!crypto.isEncryptionAvailable()) throw Error("系统加密不可用");
    const data = { schema: "aincrad-09", tables: {} };
    db.exec("BEGIN");
    try {
      for (const t of tables) data.tables[t] = rows(t);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    for (const p of data.tables.providers)
      if (p.secret) p.secret = Buffer.from(p.secret).toString("base64");
    const json = JSON.stringify(data);
    if (Buffer.byteLength(json) > 64000000) throw Error("备份过大");
    const raw = crypto.encryptString(json);
    fs.writeFileSync(file, raw, { flag: "wx", mode: 0o600 });
    if (crypto.decryptString(fs.readFileSync(file)) !== json)
      throw Error("备份回读失败");
    return raw.length;
  }
  function restore(file) {
    if (!crypto.isEncryptionAvailable() || fs.statSync(file).size > 96000000)
      throw Error("无法读取备份");
    const data = JSON.parse(crypto.decryptString(fs.readFileSync(file)));
    if (data.schema !== "aincrad-09") throw Error("非本版本备份");
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const t of tables) {
        const cols = db
          .prepare("PRAGMA table_info(" + t + ")")
          .all()
          .map((c) => c.name);
        db.exec("DELETE FROM " + t);
        const add = db.prepare(
          "INSERT INTO " + t + " VALUES(" + cols.map(() => "?").join(",") + ")",
        );
        for (const r of data.tables[t]) {
          if (t === "providers" && r.secret)
            r.secret = Buffer.from(r.secret, "base64");
          if (t === "flows") {
            const j = JSON.parse(r.doc);
            if (!["已交付", "已取消"].includes(j.status)) {
              j.status = "暂停";
              j.next = 0;
              r.doc = JSON.stringify(j);
            }
          }
          add.run(...cols.map((k) => r[k]));
        }
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return { policy, allow, set, status, mark, backup, restore };
}
function resident(app, win, Tray, Menu, icon, updates) {
  let quitting = false;
  const tray = new Tray(icon);
  const reveal = () => {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  };
  tray.setToolTip("Aincrad Community");
  updates?.start(version => tray.setToolTip(version
    ? "Aincrad " + version + " 可用 · 右键检查更新"
    : "Aincrad · 正在下载并校验更新"));
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "打开 Aincrad", click: reveal },
      ...(updates ? [
        { label: "检查更新…", click: updates.check },
        { label: "自动检查更新", type: "checkbox", checked: updates.enabled(), click: item => updates.toggle(item.checked) },
      ] : []),
      { label: "退出", click: () => app.quit() },
    ]),
  );
  tray.on("double-click", reveal);
  app.on("before-quit", () => {
    quitting = true;
  });
  app.on("will-quit", () => tray.destroy());
  win.on("close", (e) => {
    if (!quitting) {
      e.preventDefault();
      win.hide();
    }
  });
  return tray;
}
module.exports = { setup, resident };
