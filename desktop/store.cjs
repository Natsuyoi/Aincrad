const { DatabaseSync } = require("node:sqlite");
const { randomUUID } = require("node:crypto");
const { endpoint } = require("./providers.cjs");
function create(file, crypto, approved = new Set()) {
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, doc TEXT NOT NULL); CREATE TABLE IF NOT EXISTS providers (id TEXT PRIMARY KEY, doc TEXT NOT NULL, secret BLOB)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS flows (id TEXT PRIMARY KEY, doc TEXT NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS extensions (name TEXT PRIMARY KEY,doc TEXT NOT NULL)",
  );
  const state = () =>
    JSON.parse(
      db.prepare("SELECT doc FROM workspace WHERE id=1").get()?.doc || "null",
    );
  const list = () =>
    db
      .prepare(
        "SELECT doc,secret IS NOT NULL AS hasKey FROM providers ORDER BY rowid",
      )
      .all()
      .map((x) => ({ ...JSON.parse(x.doc), hasKey: !!x.hasKey }));
  function read(id) {
    const row = db.prepare("SELECT * FROM providers WHERE id=?").get(id);
    if (!row) throw Error("服务不存在");
    return { p: JSON.parse(row.doc), secret: row.secret };
  }
  function draft(x) {
    const alias = String(x.providerId || "").trim();
    if (alias && !/^[a-z][a-z0-9_-]{0,47}$/.test(alias))
      throw Error(
        "Provider ID 请用小写字母开头，只用小写字母、数字、下划线或短横线，最长 48 位。",
      );
    if (alias && list().some((y) => y.providerId === alias && y.id !== x.id))
      throw Error("此 Provider ID 已被占用，请换一个。");
    const p = {
      providerId: alias,
      custom: !!x.custom,
      catalog: Array.isArray(x.catalog)
        ? [
            ...new Set(
              x.catalog.filter((v) => typeof v === "string" && v.length <= 240),
            ),
          ].slice(0, 500)
        : [],
      id: x.id || randomUUID(),
      kind: x.kind,
      name: x.name.trim(),
      shared: x.shared === true && require("./routes.cjs").enabled.has(x.kind),
      skill: typeof x.skill === "string" ? x.skill.trim().slice(0, 100) : "",
      url: ["codex", "dsh"].includes(x.kind)
        ? x.url
        : x.kind === "muse"
          ? "https://muse.ai"
          : endpoint(x.url.trim()),
      model: x.model.trim(),
    };
    if (
      ![
        "ollama",
        "openai",
        "gemini",
        "anthropic",
        "codex",
        "dsh",
        "muse",
        "asuna",
      ].includes(p.kind) ||
      !p.name
    )
      throw Error("请填写服务名称和协议");
    const old = x.id ? read(x.id) : null;
    if (
      ["codex", "dsh"].includes(p.kind) &&
      !(old?.p.url === p.url && old.p.kind === p.kind) &&
      !approved.has(p.kind + ":" + p.url)
    )
      throw Error("请通过系统对话框选择程序");
    if (
      p.kind === "asuna" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(p.url).hostname)
    )
      throw Error("桌宠桥仅限本机");
    if (["codex", "dsh", "muse"].includes(p.kind) && x.key)
      throw Error("本插件不接收密钥");
    if (
      old?.secret &&
      (old.p.url !== p.url || old.p.kind !== p.kind) &&
      !x.key &&
      !x.clear
    )
      throw Error("地址或协议已变化，请重新输入密钥或勾选清除");
    return {
      p,
      key:
        x.key?.trim() ||
        (!x.clear && old?.secret
          ? crypto.decryptString(Buffer.from(old.secret))
          : ""),
    };
  }
  return {
    addons: () =>
      db
        .prepare("SELECT doc FROM extensions ORDER BY name")
        .all()
        .map((x) => JSON.parse(x.doc)),
    install: (x) =>
      db
        .prepare("INSERT INTO extensions(name,doc) VALUES(?,?)")
        .run(x.name, JSON.stringify(x)),
    uninstall: (name) =>
      db.prepare("DELETE FROM extensions WHERE name=?").run(name),
    guard: require("./resilience.cjs").setup(db, crypto),
    memory: require("./memory.cjs").createMemory(db, state),
    atomic(fn) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const value = fn();
        db.exec("COMMIT");
        return value;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    deleteFlow:id=>db.prepare("DELETE FROM flows WHERE id=?").run(id),
    jobs: () =>
      db
        .prepare("SELECT doc FROM flows ORDER BY rowid DESC")
        .all()
        .map((x) => JSON.parse(x.doc)),
    putJob: (j) =>
      db
        .prepare(
          "INSERT INTO flows(id,doc) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET doc=excluded.doc",
        )
        .run(j.id, JSON.stringify(j)),
    state,
    list,
    draft,
    close: () => db.close(),
    save: (doc) => {
      db.prepare("INSERT OR REPLACE INTO workspace VALUES(1,?)").run(
        JSON.stringify(doc),
      );
    },
    get: (id) => {
      const { p, secret } = read(id);
      return {
        p,
        key: secret ? crypto.decryptString(Buffer.from(secret)) : "",
      };
    },
    provider(x) {
      if (x.custom && !x.providerId?.trim())
        throw Error("请填写 Provider ID，例如 acme-gateway。");
      const { p, key } = draft(x);
      if (!p.model) throw Error("请选择或填写模型名称");
      if (
        key &&
        (!crypto.isEncryptionAvailable() ||
          (process.platform === "linux" &&
            crypto.getSelectedStorageBackend?.() === "basic_text"))
      )
        throw Error("系统密钥库不可用，未保存密钥");
      db.prepare("INSERT OR REPLACE INTO providers VALUES(?,?,?)").run(
        p.id,
        JSON.stringify(p),
        key ? crypto.encryptString(key) : null,
      );
      return { id: p.id, list: list() };
    },
    remove(id) {
      if (state()?.members.some((m) => m.provider === id))
        throw Error("还有成员使用此服务，请先更换绑定");
      db.prepare("DELETE FROM providers WHERE id=?").run(id);
      return list();
    },
  };
}
module.exports = { create };
