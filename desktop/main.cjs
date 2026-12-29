const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  nativeImage,
  safeStorage,
  shell,
} = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { pathToFileURL } = require("node:url");
const { request, context } = require("./providers.cjs");
const smoke = !app.isPackaged && process.argv.includes("--smoke");
app.setName("Aincrad 1.1.0");
const home = smoke
  ? process.env.AINCRAD_TEST_HOME ||
    fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-check-"))
  : process.argv.includes("--isolated-check")
    ? fs.mkdtempSync(path.join(os.tmpdir(), "aincrad-profile-check-"))
    : path.join(app.getPath("appData"), "Aincrad-Community-111");
fs.mkdirSync(home, { recursive: true });
app.setPath("userData", home);
const page = pathToFileURL(path.join(__dirname, "../dist/index.html")).href;
let win, db, tray;
const silent = process.argv.includes("--silent");
const { invoke } = require("./plugins.cjs");
const approved = new Set();
const jobs = new Map(),
  chosen = new Set();
if (!smoke && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  const launch = require("./launch.cjs").launchGate();
  app.on("second-instance", launch.second);
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => db?.close());
  app
    .whenReady()
    .then(async () => {
      db = require("./store.cjs").create(
        path.join(home, "workspace.sqlite"),
        safeStorage,
        approved,
      );
      const router = null;
      const agent = require("./quota.cjs").route(db,router?.run || invoke);
      const engine = require("./workflow.cjs").engine(
        db,
        agent,
        Date.now,
        (notice) => {
          if (win && !win.isDestroyed())
            win.webContents.send("desk:stage", notice);
        },
      );
      const timer = smoke ? null : setInterval(
        () =>
          engine
            .tick()
            .catch(() => console.error("workflow storage unavailable")),
        1200,
      );
      app.on("before-quit", () => clearInterval(timer));
      const methods = {
        deleteArchived:id=>require("./operations.cjs").removeArchive(db,id),
        planMember: (args) => require("./access.cjs").plan(db,agent,args),
        safety: async ({ op, key, value }) => {
          const guard = db.guard;
          let note = "";
          if (op === "set") {
            if (
              key === "fallback" &&
              value &&
              !db.state()?.members.some((x) => x.id === value)
            )
              throw Error("成员无效");
            guard.set(key, value);
          }
          if (op === "backup") {
            const pick = await dialog.showSaveDialog(win, {
              title: "导出本机加密工作区",
              defaultPath: "Aincrad-" + Date.now() + ".ainbackup",
            });
            if (!pick.canceled) {
              const size = guard.backup(pick.filePath);
              note = "备份已核验 · " + size + " B";
            }
          }
          if (op === "restore") {
            const pick = await dialog.showOpenDialog(win, {
              properties: ["openFile"],
              filters: [{ name: "Aincrad", extensions: ["ainbackup"] }],
            });
            if (
              !pick.canceled &&
              (
                await dialog.showMessageBox(win, {
                  type: "warning",
                  message:
                    "恢复可信的同机备份？将替换工作区、权限和插件授权。现有工作区先自动备份，恢复的未完成任务保持暂停。",
                  buttons: ["取消", "恢复"],
                  defaultId: 0,
                  cancelId: 0,
                })
              ).response === 1
            ) {
              if (
                engine.busy() ||
                jobs.size ||
                db.jobs().some((j) => ["排队", "执行中"].includes(j.status))
              )
                throw Error("请等待当前任务结束");
              guard.backup(
                path.join(home, "before-restore-" + Date.now() + ".ainbackup"),
              );
              guard.restore(pick.filePaths[0]);
              chosen.clear();
              approved.clear();
              win.reload();
            }
          }
          const providers = db.list();
          const members = (db.state()?.members || [])
            .filter((m) => providers.some((p) => p.id === m.provider))
            .map((m) => {
              const model =
                m.model || providers.find((p) => p.id === m.provider).model;
              return {
                id: m.id,
                name: m.name,
                model,
                ...guard.status({ ...m, model }),
              };
            });
          return { members, policy: guard.policy(), note };
        },
        extensions: (x) => {
          if (x.op === "add") db.guard.allow("plugins");
          return require("./tools.cjs").manage(db, x, dialog, win);
        },
        projectTool: ({ id, op, arg, job, base, content }) => {
          const P = require("./project.cjs"),
            folder = db.state().projects.find((x) => x.id === id)?.path;
          if (!folder) throw Error("未选择项目");
          db.guard.allow("read");
          if (op==="host")return require("./operations.cjs").host(db,id,arg,opts=>dialog.showMessageBox(win,opts));
          if (op === "terminal") db.guard.allow("run");
          if (op === "write") db.guard.allow("write");
          if (op === "receipt") {
            const j = db
              .jobs()
              .find(
                (x) =>
                  x.project === id &&
                  x.folder === folder &&
                  x.id === job &&
                  x.output?.passed,
              );
            if (!j) throw Error("无法读取交付记录");
            return { text: j.dev.diff };
          }
          if (op === "terminal") {
            const r = P.terminal(folder, arg);
            return {
              text:
                "$ " + arg + "\n" + r.stdout + r.stderr + "\nexit " + r.exit,
            };
          }
          P.list(folder);
          if (op === "read") return { text: P.read(folder, arg) };
          if (op === "write") {
            if (
              typeof content !== "string" ||
              Buffer.byteLength(content) > 128000 ||
              /[\u0000\ufffd]/.test(content)
            )
              throw Error("仅支持小型文本文件");
            P.write(folder, arg, base, content);
          }
          return { text: "", files: P.list(folder) };
        },
        memory: async (x) => {
          if (x.op !== "import") return db.atomic(() => db.memory.manage(x));
          if (x.scope !== "project") throw Error("只允许导入项目资料");
          const pick = await dialog.showOpenDialog(win, {
            properties: ["openFile"],
            filters: [{ name: "文本资料", extensions: ["md", "txt"] }],
          });
          db.guard.allow("read");
          if (pick.canceled) return db.memory.manage({ ...x, op: "list" });
          const f = pick.filePaths[0],
            st = fs.lstatSync(f);
          if (!st.isFile() || st.size > 512000 || !/[.](md|txt)$/i.test(f))
            throw Error("请选择小于 500 KB 的文本文件");
          return db.atomic(() =>
            db.memory.ingest(
              x.owner,
              path.basename(f),
              fs.readFileSync(f, "utf8"),
            ),
          );
        },
        organize: (x) => require("./organize.cjs").organize(db, x, jobs, agent),
        dispatch: (x) => engine.dispatch(x),
        flows: () =>
          db.jobs().map(({ roster, dev, ...j }) => ({
            ...j,
            via: Object.fromEntries(
              Object.entries(roster).map(([id, m]) => [
                id,
                (m.serviceName || m.kind) +
                  (m.model && m.model !== "default" ? " · " + m.model : ""),
              ]),
            ),
            people: Object.fromEntries(
              Object.entries(roster).map(([id, m]) => [id, m.name]),
            ),
          })),
        startFlow: (x) => engine.start(x),
        control: ({ id, action }) => engine.command(id, action),
        preview: async (id) => {
          const j = db.jobs().find((x) => x.id === id);
          if (j?.format !== "code" || j.status !== "已交付")
            throw Error("没有可运行的成果");
          const body = fs.readFileSync(j.output.file);
          if (
            require("node:crypto")
              .createHash("sha256")
              .update(body)
              .digest("hex") !== j.output.sha256
          )
            throw Error("文件已变化，请从项目目录核对");
          const preview = new BrowserWindow({
            width: 810,
            height: 720,
            autoHideMenuBar: true,
            show: !smoke,
            webPreferences: {
              partition: "preview-" + id,
              nodeIntegration: false,
              sandbox: true,
              contextIsolation: true,
            },
          });
          preview.webContents.on("will-navigate", (e) => e.preventDefault());
          preview.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
          preview.webContents.session.setPermissionRequestHandler(
            (_w, _p, cb) => cb(false),
          );
          await preview.loadURL(
            "data:text/html;charset=utf-8;base64," + body.toString("base64"),
          );
        },
        locate: (id) => {
          const j = db.jobs().find((x) => x.id === id);
          if (j?.output) shell.showItemInFolder(j.output.file);
        },
        muse: () => {
          require("./muse.cjs").connect(true);
        },
        executable: async (kind) => {
          if (!["codex", "dsh"].includes(kind)) throw Error("未知插件");
          const defaultPath = await require("./routes.cjs").suggest(kind);
          const pick = await dialog.showOpenDialog(win, {
            properties: ["openFile"],
            defaultPath,
            title:
              kind === "codex"
                ? "选择 Codex CLI 可执行文件"
                : "选择 DeepSeek Harness 主程序",
          });
          if (pick.canceled) return "";
          const file = pick.filePaths[0];
          if (
            process.platform === "win32" &&
            !file.toLowerCase().endsWith(".exe")
          )
            throw Error("请选择 .exe 文件");
          approved.add(kind + ":" + file);
          return file;
        },
        load: () => ({ doc: db.state(), providers: db.list() }),
        save: (x) => {
          const paths = new Set(db.state()?.projects.map((p) => p.path));
          if (x.projects.some((p) => !paths.has(p.path) && !chosen.has(p.path)))
            throw Error("请选择有效的项目目录");
          db.atomic(() => {
            db.memory.purge(x);
            db.save(x);
          });
        },
        folder: async () => {
          const d = await dialog.showOpenDialog(win, {
            properties: ["openDirectory", "createDirectory"],
          });
          if (d.canceled) return null;
          const folder = d.filePaths[0];
          chosen.add(folder);
          return { path: folder, name: path.basename(folder) || folder };
        },
        openFolder: async (id) => {
          const p = db.state().projects.find((x) => x.id === id);
          if (
            !p ||
            !fs.statSync(p.path, { throwIfNoEntry: false })?.isDirectory() ||
            (await shell.openPath(p.path))
          )
            throw Error("目录已移动或不可访问");
        },
        avatar: async () => {
          const d = await dialog.showOpenDialog(win, {
            properties: ["openFile"],
            filters: [
              { name: "头像", extensions: ["jpg", "jpeg", "png", "webp"] },
            ],
          });
          if (d.canceled) return null;
          const f = d.filePaths[0];
          if (fs.statSync(f).size > 5 * 1024 * 1024)
            throw Error("请使用 5 MB 以内的图片");
          const img = nativeImage.createFromPath(f);
          if (img.isEmpty()) throw Error("不能读取此图片");
          const { width: w, height: h } = img.getSize(),
            l = Math.min(w, h);
          return img
            .crop({
              x: Math.floor((w - l) / 2),
              y: Math.floor((h - l) / 2),
              width: l,
              height: l,
            })
            .resize({ width: 160, height: 160 })
            .toDataURL();
        },
        provider: (x) => db.provider(x),
        remove: (id) => db.remove(id),
        models: async (x) => {
          const { p, key } = db.draft(x);
          const models = await request(p, key);
          await require("./organize.cjs").balance(p, key);
          return models;
        },
        stop: (id) => {
          jobs.get(id)?.abort();
        },
        recruit: (args) => require("./studio.cjs").recruit(db,agent,args),
        ask: async ({ id, member, thread, text, recruit, retryAt }) => {
          const state = db.state(),
            m = state.members.find((x) => x.id === member);
          if (!m || (!m.provider && member!=="asuna") || !text.trim() || text.length > 12000)
            throw Error("请先给成员绑定服务并输入消息");
          const t = state.threads.find((x) => x.id === thread);
          if (!t || !t.members.includes(member) || jobs.has(id))
            throw Error("会话无效");
          const pos=retryAt??(t.messages.length-1);
          if (!Number.isInteger(pos)||pos<(t.contextStart||0)||t.messages[pos]?.role!=="user"||t.messages[pos].text!==text)
            throw Error("消息状态变化，请重试");
          const pet=require("./shared-pet.cjs");
          if(pet.isPet(t,member)){
            const controller=new AbortController();
            jobs.set(id,controller);
            try{return await pet.chat(text,controller.signal,m.persona)}
            finally{jobs.delete(id)}
          }
          const { p, key } = db.get(m.provider);
          if (m.routed)
            require("./routes.cjs").validate(db, {
              id: m.provider,
              kind: p.kind,
              model: m.model || p.model,
            });
          const privateChat =
            t.members.length === 1 &&
            !t.room &&
            !t.messages.some((x) => x.flow);
          const scope = privateChat ? "person" : "project",
            owner = privateChat ? member : t.project;
          const enriched = db.memory.inject(scope, owner, text, text);
          if(retryAt==null)db.memory.capture(
            scope,
            owner,
            text,
            privateChat ? "私聊" : "工作群",
          );
          const c = new AbortController();
          jobs.set(id, c);
          try {
            if (
              router &&
              privateChat &&
              member === "asuna" &&
              m.provider === state.personal?.codex &&
              !recruit
            )
              return await router.chat(
                m,
                text,
                enriched,
                t.messages.slice(t.contextStart || 0, pos),
                c.signal,
              );
            if (privateChat && m.autoPick && !recruit) {
              const alt = await require("./routes.cjs").pick(
                db,
                m,
                p,
                key,
                text,
                c.signal,
                invoke,
              );
              if (alt) {
                const result = await invoke(
                  alt.p,
                  alt.key,
                  context(m, [], text),
                  c.signal,
                );
                return (
                  "经 " + alt.p.name + " · " + alt.p.model + "\n\n" + result
                );
              }
            }
            return await agent(
              {
                ...p,
                model: m.model || p.model,
                recruit: !!(privateChat && recruit && member === "asuna"),
              },
              key,
              privateChat && recruit && member === "asuna"
                ? context(
                    {
                      name: "组队规划器",
                      role: "为不同岗位撰写成员档案",
                      persona:
                        "按需求分别描述各岗位本人的具体工作，不能复用同样的人设。",
                    },
                    [],
                    "你是团队助理。按用户明确要求给出成员方案，不执行任何工具，不提供链接或密钥。只输出一个 JSON 对象，格式为 " +
                      JSON.stringify({
                        members: [
                          {
                            name: "简短独特的中文名字",
                            role: "具体岗位",
                            persona: "一句话说明专长、工作准则和交付要求",
                          },
                        ],
                      }) +
                      "。每个岗位一项，最多五个，未指定名字用岗位名，不要用张三李四。人设写一句具体任务，限35字，勿重复。勿包含助理本人，不要输出解释。用户需求：" +
                      text,
                  )
                : context(
                    m,
                    t.messages.slice(t.contextStart || 0, -1),
                    enriched,
                  ),
              c.signal,
            );
          } finally {
            jobs.delete(id);
          }
        },
      };
      for (const [k, fn] of Object.entries(methods))
        ipcMain.handle("desk:" + k, async (e, x) => {
          if (
            e.sender !== win.webContents ||
            e.senderFrame !== win.webContents.mainFrame ||
            e.senderFrame.url !== page
          )
            return { error: "来源无效" };
          try {
            return { value: await fn(x) };
          } catch (err) {
            return { error: err.message.slice(0, 180) };
          }
        });
      win = new BrowserWindow({
        width: 1320,
        height: 880,
        minWidth: 790,
        minHeight: 580,
        show: !smoke && !silent,
        autoHideMenuBar: true,
        icon: path.join(__dirname, "icon.png"),
        webPreferences: {
          additionalArguments: process.env.ASUNA_PET_BRIDGE_TOKEN_FILE ? ["--aincrad-pet"] : [],
          offscreen: smoke,
          backgroundThrottling: !smoke,
          preload: path.join(__dirname, "preload.cjs"),
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      win.webContents.on("will-navigate", (e) => e.preventDefault());
      win.webContents.session.setPermissionRequestHandler((_w, _p, cb) =>
        cb(false),
      );
      if (!smoke && process.platform === "win32")
        tray = require("./resilience.cjs").resident(
          app,
          win,
          require("electron").Tray,
          require("electron").Menu,
          path.join(__dirname, "Aincrad.ico"),
          app.isPackaged && !process.argv.includes("--isolated-check")
            ? require("./updates.cjs").controller(app, dialog, () =>
                engine.busy() || jobs.size || db.jobs().some(j => ["排队", "执行中"].includes(j.status)))
            : null,
        );
      win.on("closed", () => {
        require("./muse.cjs").close();
        app.quit();
      });
      await win.loadURL(page);
      launch.loaded(win);
      if (smoke)
        await require("../tests/smoke.cjs")({
          win,
          db,
          router,
          chosen,
          home,
          app,
          approved,
        });
    })
    .catch((e) => {
      console.error(e);
      app.exit(1);
    });
}
