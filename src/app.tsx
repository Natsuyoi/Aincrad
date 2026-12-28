import { buildTeam, budgets, recommend, isJob, planFor } from "./guide";
import { ProjectTools } from "./project";
import { SquareTerminal } from "lucide-react";
import {
  hiring,
  apiAdvice,
  design,
  persona,
  recommendation,
} from "./assistant";
import { Center, protocols, preset } from "./center";
import { Library } from "lucide-react";
import { MemoryPanel } from "./memory";
import { Workflow } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  PanelLeft,
  PanelRight,
  Settings2,
  Sun,
  Moon,
  Monitor,
  Folder,
  FolderOpen,
  ChevronRight,
  ArrowUp,
  Square,
  Users,
  SlidersHorizontal,
  Trash2,
  X,
  Check,
  Plug,
  ImagePlus,
  Ellipsis,
  Search,
  RotateCcw,
  LoaderCircle,
  ChevronsUpDown,
  FolderPlus,
} from "lucide-react";
import "./theme.css";
import "./rail.css";
import { Rail } from "./rail";
import { useStage } from "./stage";
import type {
  Flow,
  Project,
  Member,
  Provider,
  Msg,
  Thread,
  Layout,
  Doc,
} from "./domain";
function SafetyPanel() {
  const [data, setData] = useState<import("./domain").Safety>(),
    [message, M] = useState(""),
    [busy, B] = useState(false);
  async function change(op: string, key?: string, value?: string | boolean) {
    B(true);
    try {
      const x = await window.desk.safety({ op, key, value });
      setData(x);
      M(x.note);
    } catch (e) {
      M((e as Error).message);
    } finally {
      B(false);
    }
  }
  return (
    <details
      id="safety"
      onToggle={(e) => {
        if (e.currentTarget.open) change("list");
      }}
    >
      <summary>额度、权限与备份</summary>
      {data && (
        <>
          <div className="statusGrid">
            {data.members.map((m) => (
              <div key={m.id}>
                <b title={m.model}>{m.name}</b>
                <span>
                  {m.until && m.until > Date.now()
                    ? m.reason +
                      " · " +
                      new Date(m.until).toLocaleTimeString() +
                      " 后重试"
                    : m.until
                      ? "待下次请求验证"
                      : m.reason || "尚无记录"}
                </span>
              </div>
            ))}
          </div>
          <label>
            工作群备用成员
            <select
              disabled={busy}
              value={String(data.policy.fallback)}
              onChange={(e) => change("set", "fallback", e.target.value)}
            >
              <option value="">等待原服务恢复</option>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.model}
                </option>
              ))}
            </select>
          </label>
          <small>
            仅同群接管，可能跨平台发送任务并计费。状态来自任务请求，不代表余额。
          </small>
          <div className="permit">
            {Object.entries({
              read: "项目读取",
              write: "写入成果",
              run: "终端与测试",
              plugins: "外部扩展",
            }).map(([k, n]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={!!data.policy[k]}
                  onChange={(e) => change("set", k, e.target.checked)}
                />
                {n}
              </label>
            ))}
          </div>
          <div className="choices">
            <button disabled={busy} onClick={() => change("backup")}>
              加密备份
            </button>
            <button disabled={busy} onClick={() => change("restore")}>
              恢复工作区
            </button>
            <button disabled={busy} onClick={() => change("list")}>
              刷新
            </button>
          </div>
          <small>限本机同一账户 · 不含项目文件和浏览器登录</small>
        </>
      )}
      {message && <p>{message}</p>}
    </details>
  );
}
function Extensions() {
  const [items, setItems] = useState<import("./domain").Extension[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function update(op: string, name?: string) {
    setBusy(true);
    setError("");
    try {
      setItems(await window.desk.extensions({ op, name }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      id="extensions"
      onToggle={(e) => {
        if (e.currentTarget.open) update("list");
      }}
    >
      <summary>技能与 MCP 插件</summary>
      <small>根据项目需求自动选择 · 接入后对所有项目可用</small>
      {items.map((x) => (
        <div key={x.kind + x.name} className="extRow">
          <div>
            <small>{x.kind}</small>
            <b>{x.name}</b>
            <small>{x.detail}</small>
          </div>
          {x.external && (
            <button disabled={busy} onClick={() => update("remove", x.name)}>
              移除
            </button>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <button className="outline" disabled={busy} onClick={() => update("add")}>
        <Plus />
        接入 SKILL.md 或 MCP 服务
      </button>
    </details>
  );
}
const api = window.desk,
  uid = () => crypto.randomUUID();
const colors = [
  "#7962cf",
  "#30867e",
  "#ba6942",
  "#3977bc",
  "#c2527c",
  "#586276",
];
const layout = {
  left: 258,
  right: 273,
  showLeft: true,
  showRight: true,
  flip: false,
  theme: "system",
};
const member = (): Member => ({
  id: "",
  name: "",
  role: "",
  persona: "",
  color: colors[0],
  avatar: "",
  model: "",
  provider: "",
});
const provider = (): Provider => ({
  id: "",
  name: "",
  kind: "openai",
  url: "",
  model: "",
});
const initial = (): Doc => ({
  projects: [],
  members: [
    {
      ...member(),
      id: "asuna",
      name: "Asuna",
      role: "助理秘书 · 团队调度",
      persona,
    },
  ],
  threads: [],
  layout,
  project: "",
  thread: "",
});
function Face({ m }: { m?: Member }) {
  return (
    <span className="face" style={{ background: m?.color }}>
      {m?.avatar ? <img src={m.avatar} /> : m?.name.slice(0, 1) || "我"}
    </span>
  );
}
function readable(text?: string) {
  if (!text) return "";
  try {
    const doc = JSON.parse(
      text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1),
    );
    if (
      typeof doc.title === "string" &&
      Array.isArray(doc.items) &&
      doc.items.every((i: unknown) => typeof i === "string")
    )
      return [
        doc.title,
        ...doc.items.map((i: string, k: number) => k + 1 + ". " + i),
      ].join("\n");
  } catch {}
  return text;
}
function Logo() {
  return (
    <svg width="31" height="31" viewBox="0 0 1024 1024">
      <rect width="1024" height="1024" rx="245" fill="#5341b4" />
      <path d="M125 795L442 212H542L329 795Z" fill="white" />
      <path d="M442 212H542L861 795H664Z" fill="#c0bcff" />
      <path
        d="M500 590l34 78 78 34-78 34-34 78-34-78-78-34 78-34Z M776 150l26 61 61 26-61 26-26 61-26-61-61-26 61-26Z"
        fill="#ffe4a3"
      />
    </svg>
  );
}
function App({ doc, providers }: { doc: Doc; providers: Provider[] }) {
  const [tools, openTools] = useState<string | null>(null);
  const [center, showCenter] = useState(false);
  const [d, set] = useState(doc),
    ref = useRef(doc),
    [ps, setPs] = useState(providers);
  const [modal, show] = useState(""),
    [m, M] = useState(member),
    [p, P] = useState(provider),
    [proj, J] = useState<Project>({ id: "", name: "", path: "" });
  const [custom, setCustom] = useState(true);
  const savedCustom = useRef<Provider | null>(null),
    savedPreset = useRef<Provider | null>(null);
  const [quick, quickSet] = useState(false);
  const [bindFirst, setBindFirst] = useState(true);
  const [query, Q] = useState(""),
    [draft, D] = useState(""),
    [ids, I] = useState<string[]>(doc.members.slice(0, 1).map((x) => x.id));
  const [err, E] = useState(""),
    [models, L] = useState<string[]>([]),
    [testing, T] = useState(false),
    [jobs, B] = useState<string[]>([]);
  const [pick, K] = useState(false),
    [fromMember, F] = useState(false);
  const feed = useRef<HTMLDivElement>(null),
    input = useRef<HTMLTextAreaElement>(null);
  const l = d.layout,
    t = d.threads.find((x) => x.id === d.thread),
    project = d.projects.find((x) => x.id === d.project);
  const [choice, chooseUse] = useState(1);
  const [auto, setAuto] = useState<boolean | null>(null);
  const selected = t?.members || ids,
    team = d.members.filter((x) => selected.includes(x.id));
  const [parallel, toggle] = useState(false);
  const group = team.length > 1 && !parallel;
  const [room, Room] = useState({
    title: "",
    members: [] as string[],
    manager: "",
    id: "",
  });
  function openRoom(existing?: Thread) {
    Room({
      id: existing?.id || "",
      title: existing?.title || "",
      members: existing?.members || [...selected],
      manager: existing?.manager || "",
    });
    dialog("room");
  }
  function privateChat(id: string) {
    const prior = d.threads.find(
      (x) =>
        !x.archived &&
        !x.room &&
        x.members.length === 1 &&
        x.members[0] === id &&
        x.project === d.project &&
        !x.messages.some((m) => m.flow),
    );
    jump(d.project, prior?.id || "", [id]);
  }

  const { hint, finish, clear } = useStage(d.thread, d.quiet);
  const [flows, updateFlows] = useState<Flow[]>([]);
  const hasTasks = t?.messages.some((x) => x.flow);
  useEffect(() => {
    if (!hasTasks) return;
    let alive = true,
      timer: number;
    async function refresh() {
      try {
        const rows = await api.flows();
        if (!alive) return;
        const current = rows.filter((f) => f.thread === t?.id);
        updateFlows(current);
        if (current.some((f) => !["已交付", "已取消"].includes(f.status)))
          timer = window.setTimeout(refresh, 1300);
      } catch (e) {
        if (alive) {
          fail(e);
          timer = window.setTimeout(refresh, 5000);
        }
      }
    }
    refresh();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [t?.id, t?.messages.length, hasTasks, center]);
  const progress = flows
    .map((f) => f.status + f.steps.filter((s) => s.text).length)
    .join();
  const locked = jobs.length > 0,
    missing = team.find((x) => !ps.some((y) => y.id === x.provider));
  const follow =
    group &&
    t?.mission &&
    !/^[@＠]|^(补充|更正|改为|改成|调整为|再改|把刚才|在此基础|继续修改|取消上条)/.test(
      draft.trim(),
    )
      ? team.find((x) => x.id === "asuna")
      : undefined;
  const assistant = follow
    ? follow
    : team.length === 1 &&
        team[0]?.id === "asuna" &&
        !t?.room &&
        !t?.messages.some((x) => x.flow)
      ? team[0]
      : undefined;
  const leadService = ps.find((p) => p.id === assistant?.provider);
  const rec = recommend(draft, choice);
  const canAuto =
    assistant &&
    leadService &&
    ["openai", "anthropic", "gemini", "ollama", "codex", "dsh"].includes(
      leadService.kind,
    );
  const dynamic = !!canAuto;
  const personal = !!d.personal && assistant?.provider === d.personal.codex;
  const job =
    !!follow ||
    isJob(draft) ||
    (!/^(?:请|帮我)?(?:记住|记下|记一下|还记得|聊聊|晚安|早安|你好)/.test(
      draft.trim(),
    ) &&
      (/代码|编程|改动|项目|审查|设计|调度|派单|分工|开发|文档|整理|测试|推理|分析|排查|实现|方案|协作|修复|生成|写个|报表|研究|脚本|部署|检查|对比|计算|制作|构建|修改|翻译|工作群|markdown|git\b|debug|build|review|implement|write|create|deploy/i.test(
        draft,
      ) ||
        draft.length > 160));
  const autoRun =
    canAuto && (auto ?? (personal ? job : dynamic || isJob(draft)));
  useEffect(() => setAuto(null), [d.thread]);
  function onboard() {
    source({
      ...preset(rec.kind),
      name: rec.name,
      url: rec.url,
      model: rec.model,
    });
  }
  function adopt(index: number) {
    if (!assistant || !t || !leadService || locked) return;
    const now = ref.current,
      thread = now.threads.find((x) => x.id === t.id),
      msg = thread?.messages[index];
    if (!msg?.hires || msg.joined || msg.member !== assistant.id) return;
    const names = new Set(now.members.map((x) => x.name.trim().toLowerCase()));
    if (msg.hires.some((h) => names.has(h.name.toLowerCase())))
      return E("出现同名成员，请让助理重新生成方案");
    const reuse = ["openai", "ollama", "gemini", "anthropic"].includes(
      leadService.kind,
    );
    const additions = msg.hires.map(({ name, role, persona }, i) => ({
      ...member(),
      name,
      role,
      persona,
      id: uid(),
      color: colors[(now.members.length + i) % colors.length],
      provider: reuse ? assistant.provider : "",
      model: reuse ? assistant.model : "",
    }));
    save({
      members: [...now.members, ...additions],
      threads: now.threads.map((r) =>
        r.id !== t.id
          ? r
          : {
              ...r,
              messages: r.messages.map((item, n) =>
                n === index
                  ? { ...item, joined: additions.map((x) => x.id) }
                  : item,
              ),
            },
      ),
    });
  }
  const fail = (e: unknown) => E(e instanceof Error ? e.message : String(e));
  function save(patch: Partial<Doc>) {
    const next = { ...ref.current, ...patch };
    ref.current = next;
    set(next);
    const result = api.save(next);
    result.catch(fail);
    return result;
  }
  function style(x: Partial<Layout>) {
    save({ layout: { ...ref.current.layout, ...x } });
  }
  function dialog(s = "") {
    if (s !== "source" && s !== "removeProvider") P(provider());
    E("");
    show(s);
    K(false);
  }
  function edit(a: Member) {
    M(a);
    dialog("member");
  }
  function source(a: Provider, back = false) {
    savedCustom.current = null;
    savedPreset.current = null;
    setCustom(a.custom ?? (a.kind === "openai" && !a.url && !a.id));
    quickSet(
      !back &&
        !a.id &&
        a.url === "https://api.deepseek.com" &&
        team.length === 1 &&
        team[0].id === "asuna" &&
        !team[0].provider,
    );
    setBindFirst(true);
    F(back);
    P(a);
    L(a.catalog || []);
    dialog("source");
  }
  function jump(project = "", thread = "", who?: string[]) {
    if (locked) return;
    toggle(false);
    save({ project, thread });
    if (who) I(who);
    else if (t) I(team.map((x) => x.id));
    D("");
    K(false);
    E("");
    input.current?.focus();
  }
  function choose(id: string) {
    const next = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];
    I(next);
    if (t) save({ thread: "" });
  }
  function resize(side: "left" | "right", e: React.PointerEvent) {
    const start = e.clientX,
      width = l[side],
      dir = (side === "left" ? 1 : -1) * (l.flip ? -1 : 1);
    const move = (a: PointerEvent) => {
      const next = Math.min(
        420,
        Math.max(205, width + (a.clientX - start) * dir),
      );
      const changed = {
        ...ref.current,
        layout: { ...ref.current.layout, [side]: next },
      };
      set(changed);
      ref.current = changed;
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      save({});
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [t?.id, t?.messages.length, locked, progress]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        showCenter(false);
        dialog();
        K(false);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function send() {
    if (locked || !draft.trim()) return;
    if (t?.room && team.length < 2) return E("请先补充工作群成员");
    if (!team.length) return E("请选择成员");
    const advice =
      assistant && !follow && !hiring(draft.trim())
        ? apiAdvice(draft.trim(), leadService?.kind)
        : "";
    if (missing && !advice)
      return assistant && !ps.length ? onboard() : edit(missing);
    clear();
    const text = draft.trim(),
      row: Thread = t || {
        id: uid(),
        title: text.slice(0, 48),
        project: d.project,
        members: selected,
        messages: [],
      };
    const runs = team.map((x) => ({ x, id: uid() }));
    B(runs.map((x) => x.id));
    E("");
    K(false);
    function append(msg: Msg) {
      if (msg.role === "assistant" && !msg.error)
        finish({ thread: row.id, stage: "回复" });
      const all = ref.current.threads,
        active = all.find((x) => x.id === row.id) || row;
      return save({
        thread: row.id,
        threads: [
          { ...active, messages: [...active.messages, msg] },
          ...all.filter((x) => x.id !== row.id),
        ],
      });
    }
    try {
      if (
        assistant &&
        autoRun &&
        !advice &&
        (dynamic || !hiring(text) || auto === true)
      ) {
        if (text.length > 4000) throw Error("协作需求最多 4000 字");
        const before = ref.current;
        const mission = dynamic
          ? await api.organize({
              member: assistant.id,
              goal: text,
              thread: row.id,
              id: runs[0].id,
            })
          : undefined;
        if (
          ref.current.thread !== before.thread ||
          ref.current.project !== before.project ||
          ref.current.members.find((x) => x.id === assistant.id)?.provider !==
            assistant.provider
        )
          throw Error("工作区已切换，请重发");
        if (mission?.format === "chat") {
          await append({ role: "user", member: "", name: "我", text });
          await append({
            role: "assistant",
            member: assistant.id,
            name: assistant.name,
            text: mission.answer,
          });
          D("");
          return;
        }
        const prior = ref.current;
        let pid = prior.project,
          projects = prior.projects;
        if (!pid) {
          const folder = await api.folder();
          if (!folder) return;
          pid = uid();
          projects = [...projects, { ...folder, id: pid }];
        }
        if (
          mission?.format === "repo" &&
          !/^(请|帮我|请帮我)?(修改当前项目|修改当前仓库|改造当前项目|在当前项目中修改|修改项目代码)/.test(
            text,
          ) &&
          !window.confirm(
            "Asuna 建议修改 " +
              projects.find((x) => x.id === pid)?.path +
              "。将向当前模型发送源码、运行测试并写回。继续？",
          )
        )
          return;
        const built = buildTeam(prior, assistant, text, uid, pid, mission),
          tr = built.thread;
        try {
          await save({
            projects,
            project: pid,
            members: built.members,
            thread: tr.id,
            threads: [tr, ...prior.threads],
          });
          const actual = await api.dispatch({
            thread: tr.id,
            project: pid,
            members: tr.members,
            goal: text,
          });
          const next = {
            ...ref.current,
            threads: [
              actual,
              ...ref.current.threads.filter((y) => y.id !== tr.id),
            ],
          };
          ref.current = next;
          set(next);
          D("");
          return;
        } catch (e) {
          await save(prior);
          throw e;
        }
      }
      if (group) {
        const thread = await api.dispatch({
          thread: row.id,
          project: row.project,
          members: selected,
          goal: text,
        });
        const next = {
          ...ref.current,
          thread: thread.id,
          threads: [
            thread,
            ...ref.current.threads.filter((z) => z.id !== thread.id),
          ],
        };
        ref.current = next;
        set(next);
        D("");
        return;
      }
      await append({ role: "user", member: "", name: "我", text });
      D("");
      await Promise.all(
        runs.map(async ({ x, id }) => {
          let content = "",
            error = false;
          try {
            const recruit = !personal && !!assistant && hiring(text);
            content =
              (advice &&
                rec.name +
                  " · " +
                  rec.model +
                  "。" +
                  rec.why +
                  "\n" +
                  advice) ||
              (await api.ask({
                id,
                member: x.id,
                thread: row.id,
                text,
                recruit,
              }));
            if (recruit) {
              try {
                const { hires, local } = design(
                  text,
                  content,
                  ref.current.members.map((y) => y.name),
                );
                await append({
                  role: "assistant",
                  name: x.name,
                  member: x.id,
                  text: local
                    ? "模型方案不完整，以下按岗位模板拟定："
                    : "我建议这样分工：",
                  hires,
                });
                return;
              } catch {
                content =
                  "没有生成有效的成员方案。请明确岗位和人数，例如「创建一名开发工程师和一名测试工程师」。";
                error = true;
              }
            }
          } catch (e) {
            content = (e as Error).message;
            error = true;
          }
          await append({
            role: "assistant",
            name: x.name,
            member: x.id,
            text: content,
            error,
          });
        }),
      );
    } catch (e) {
      fail(e);
    } finally {
      B([]);
    }
  }
  function submit() {
    if (modal === "room") {
      if (!room.title.trim() || room.members.length < 2)
        return E("请填写群名并选择至少两位成员");
      const old = d.threads.find((x) => x.id === room.id);
      const changed =
        old &&
        old.members.slice().sort().join(",") !==
          room.members.slice().sort().join(",");
      const item: Thread = {
        ...room,
        room: true,
        title: room.title.trim(),
        id: room.id || uid(),
        project: d.project,
        messages: old?.messages || [],
        contextStart: changed ? old.messages.length : old?.contextStart,
      };
      save({
        thread: item.id,
        threads: [item, ...d.threads.filter((x) => x.id !== item.id)],
      });
      if (!old) D("");
      toggle(false);
    } else if (modal === "project") {
      if (!proj.path || !proj.name.trim()) return E("请选择目录并填写项目名称");
      if (d.projects.some((x) => x.id !== proj.id && x.path === proj.path))
        return E("该目录已加入工作区");
      const x = { ...proj, id: proj.id || uid() };
      if (proj.id)
        save({ projects: d.projects.map((y) => (x.id === y.id ? x : y)) });
      else {
        save({
          projects: [x, ...d.projects.filter((y) => y.id !== x.id)],
          project: x.id,
          thread: "",
        });
        D("");
      }
    } else if (modal === "member") {
      if (!m.name.trim()) return E("请填写成员名称");
      const x = { ...m, id: m.id || uid(), name: m.name.trim() };
      save({
        members: m.id
          ? d.members.map((y) => (y.id === x.id ? x : y))
          : [...d.members, x],
      });
      if (!m.id && !t) I([x.id]);
    }
    dialog();
  }
  const heading: Record<string, string> = {
    room: room.id ? "工作群设置" : "新建工作群",
    member: m.id ? "编辑成员" : "新建成员",
    project: proj.id ? "项目设置" : "添加项目",
    memory: "记忆与知识",
    settings: "工作台设置",
    source: p.id ? "编辑服务" : "连接模型服务",
    removeProject: "移除项目",
    removeMember: "移除成员",
    removeProvider: "移除服务",
  };
  const left = (
    <aside className="left">
      <div className="brand">
        <Logo />
        Aincrad <small>Personal</small>
      </div>
      <button id="new" disabled={locked} onClick={() => jump(d.project)}>
        <Plus />
        新聊天
      </button>
      <button id="newRoom" disabled={locked} onClick={() => openRoom()}>
        <Users />
        新建工作群
      </button>
      <button id="center" disabled={locked} onClick={() => showCenter(true)}>
        <Workflow />
        团队协作
      </button>
      <label className="search">
        <Search />
        <input
          placeholder="搜索项目和会话"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
      <div className="heading">
        项目
        <button
          id="addProject"
          disabled={locked}
          title="添加项目"
          onClick={() => {
            J({ id: "", name: "", path: "" });
            dialog("project");
          }}
        >
          <FolderPlus />
        </button>
      </div>
      <Rail
        d={d}
        query={query}
        locked={locked}
        save={save}
        jump={jump}
        edit={(x) => {
          J(x);
          dialog("project");
        }}
      />{" "}
      <button id="memory" onClick={() => dialog("memory")}>
        <Library />
        记忆与知识
      </button>
      <button id="settings" onClick={() => dialog("settings")}>
        <Settings2 />
        工作台设置
      </button>
      <div className="rail" onPointerDown={(e) => resize("left", e)} />
    </aside>
  );
  const right = (
    <aside className="right">
      <div className="heading">
        团队成员 · {d.members.length + 1}
        <button
          id="addMember"
          title="添加成员"
          disabled={locked}
          onClick={() => edit(member())}
        >
          <Plus />
        </button>
      </div>
      <div className="grow scroll">
        <div className="humanRow">
          <b>我</b>
          <div>
            我<small>CEO · 提出需求与验收</small>
          </div>
        </div>
        {d.members.map((x) => {
          const service = ps.find((y) => y.id === x.provider);
          return (
            <div
              className={
                "row person " + (selected.includes(x.id) ? "active" : "")
              }
              key={x.id}
              draggable={!locked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const a = d.members.find(
                  (y) => y.id === e.dataTransfer.getData("text/plain"),
                );
                if (a && !locked) {
                  const ms = d.members.filter((y) => y !== a);
                  ms.splice(d.members.indexOf(x), 0, a);
                  save({ members: ms });
                }
              }}
            >
              <button
                disabled={locked}
                title={"私聊 · " + x.name}
                onClick={() => privateChat(x.id)}
              >
                <Face m={x} />
                <span>
                  {x.name}
                  <small>
                    {x.role || "成员"} · {x.model || service?.model || "未绑定"}
                  </small>
                </span>
              </button>
              <button
                title={"编辑 " + x.name}
                className="edit"
                disabled={locked}
                onClick={() => edit(x)}
              >
                <Ellipsis />
              </button>
            </div>
          );
        })}
      </div>
      <div className="heading">
        模型服务
        <button
          title="新增服务"
          id="addSource"
          disabled={locked}
          onClick={() => source(provider())}
        >
          <Plus />
        </button>
      </div>
      <div className="scroll sources">
        {ps.map((x) => (
          <button key={x.id} disabled={locked} onClick={() => source(x)}>
            <Plug />
            <span>
              {x.name}
              <small>{x.model}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
        {!ps.length && (
          <button className="outline" onClick={() => source(provider())}>
            连接第一个模型
          </button>
        )}
      </div>
      <div className="rail" onPointerDown={(e) => resize("right", e)} />
    </aside>
  );
  return (
    <div
      className={"shell " + (l.flip ? "flip" : "")}
      data-theme={l.theme}
      style={
        {
          "--left": l.left + "px",
          "--right": l.right + "px",
        } as React.CSSProperties
      }
    >
      {tools !== null && project && (
        <ProjectTools
          id={project.id}
          name={project.name}
          job={tools}
          close={() => openTools(null)}
        />
      )}
      {center && (
        <Center
          doc={d}
          providers={ps}
          close={() => showCenter(false)}
          add={(x) => {
            showCenter(false);
            source(x);
          }}
          openProject={() => {
            showCenter(false);
            J({ name: "", path: "", id: "" });
            dialog("project");
          }}
          openMember={() => {
            showCenter(false);
            edit(member());
          }}
        />
      )}
      {l.showLeft && left}
      <main>
        <header>
          <button
            title="项目栏"
            onClick={() => style({ showLeft: !l.showLeft })}
          >
            <PanelLeft />
          </button>
          <button
            disabled={!project}
            title={project?.path}
            onClick={() => project && api.openFolder(project.id).catch(fail)}
          >
            <FolderOpen />
            <span>{project?.name || "独立会话"}</span>
          </button>
          <ChevronRight />
          <span className="grow">{t?.title || "新聊天"}</span>
          {t && (t.room || team.length > 1) && (
            <button
              disabled={locked}
              id="editRoom"
              title="工作群设置"
              onClick={() => openRoom(t)}
            >
              <Users />
              {team.length}
            </button>
          )}
          {!l.showLeft && (
            <button
              disabled={locked}
              title="团队协作"
              onClick={() => showCenter(true)}
            >
              <Workflow />
            </button>
          )}
          {!l.showLeft && (
            <button title="记忆与知识" onClick={() => dialog("memory")}>
              <Library />
            </button>
          )}
          {project && (
            <button
              id="projectTools"
              title="文件 · 终端 · Git Diff"
              onClick={() => openTools("")}
            >
              <SquareTerminal />
            </button>
          )}
          <button title="设置" onClick={() => dialog("settings")}>
            <SlidersHorizontal />
          </button>
          <button
            title="成员栏"
            onClick={() => style({ showRight: !l.showRight })}
          >
            <PanelRight />
          </button>
        </header>
        <div className="feed scroll" ref={feed}>
          {!t ? (
            <div className="hero">
              <Logo />
              {assistant && !leadService ? (
                <div className="welcome">
                  <h1>我是 {assistant.name}，你的助理</h1>
                  <p>连接本机客户端或 API，Asuna 会按任务组队。</p>
                  <div className="actions">
                    {budgets.map((x, i) => (
                      <button
                        key={x}
                        id={"budget" + i}
                        aria-pressed={rec.budget === i}
                        onClick={() => chooseUse(i)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  <strong>
                    {rec.name} · {rec.model}
                  </strong>
                  <p>{rec.why}</p>
                  <div className="actions">
                    <button className="primary" id="firstApi" onClick={onboard}>
                      <Plug />
                      接入 {rec.name}
                    </button>
                    <button
                      id="localCodex"
                      onClick={() => source(preset("codex"))}
                    >
                      Codex CLI
                    </button>
                    <button id="localDsh" onClick={() => source(preset("dsh"))}>
                      DeepSeek Harness
                    </button>
                    <button onClick={() => source(provider())}>其他 API</button>
                  </div>
                </div>
              ) : (
                <>
                  <h1>{project?.name || "今天想做什么？"}</h1>
                  <div className="actions">
                    <button
                      onClick={() => {
                        J({ id: "", name: "", path: "" });
                        dialog("project");
                      }}
                    >
                      <FolderPlus />
                      添加项目
                    </button>
                    {assistant ? (
                      <button
                        id="recruit"
                        onClick={() => {
                          D("帮我创建一名开发工程师和一名测试工程师");
                          input.current?.focus();
                        }}
                      >
                        <Users />
                        让助理组队
                      </button>
                    ) : (
                      <button onClick={() => edit(member())}>
                        <Users />
                        创建成员
                      </button>
                    )}
                    {assistant ? (
                      <button
                        id="advise"
                        onClick={() => {
                          D("请根据我的任务推荐合适的 API：");
                          input.current?.focus();
                        }}
                      >
                        <Plug />
                        咨询 API
                      </button>
                    ) : (
                      <button onClick={() => source(provider())}>
                        <Plug />
                        连接模型
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            t.messages.map((x, i) => (
              <React.Fragment key={i}>
                <article className={x.error ? "error" : ""}>
                  <Face m={d.members.find((y) => y.id === x.member)} />
                  <div>
                    <b>{x.name}</b>
                    <div className="copy">{x.text}</div>
                    {assistant && !leadService && x.role === "assistant" && (
                      <button className="outline" onClick={onboard}>
                        <Plug />
                        接入 API
                      </button>
                    )}
                    {x.hires && assistant && x.member === assistant.id && (
                      <div className="hire">
                        {x.hires.map((h, k) => {
                          const linked = d.members.find(
                            (y) => y.id === x.joined?.[k],
                          );
                          return (
                            <div key={k}>
                              <b>
                                {h.name === h.role
                                  ? h.role
                                  : h.name + " · " + h.role}
                              </b>
                              <p>{h.persona}</p>
                              <small>{h.advice}</small>
                              {linked && (
                                <button
                                  disabled={locked}
                                  onClick={() => edit(linked)}
                                >
                                  <Plug />
                                  {linked.provider ? "调整模型" : "接入服务"}
                                </button>
                              )}
                            </div>
                          );
                        })}
                        {x.joined ? (
                          <button
                            disabled={
                              locked ||
                              !x.joined.every((id) =>
                                d.members.some(
                                  (y) => y.id === id && y.provider,
                                ),
                              )
                            }
                            onClick={() => {
                              Room({
                                title: "项目协作",
                                id: "",
                                manager: assistant.id,
                                members: [assistant.id, ...x.joined!],
                              });
                              dialog("room");
                            }}
                          >
                            <Users />
                            组建工作群
                          </button>
                        ) : (
                          <>
                            <small>
                              {[
                                "openai",
                                "ollama",
                                "gemini",
                                "anthropic",
                              ].includes(leadService?.kind || "")
                                ? "共用 " +
                                  leadService?.name +
                                  " · 角色记忆独立，调用计入同一服务。"
                                : "成员创建后单独绑定服务，不继承桌宠或 CLI 权限。"}
                            </small>
                            <button
                              className="primary"
                              id="adopt"
                              disabled={locked || !leadService}
                              onClick={() => adopt(i)}
                            >
                              创建 {x.hires.length} 名成员
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </article>
                {x.flow &&
                  (() => {
                    const f = flows.find((y) => y.id === x.flow);
                    if (!f) return <p>正在同步协作…</p>;
                    const plan = f.steps[0],
                      last = f.steps[f.steps.length - 1],
                      pending = f.steps.find((s) => !s.text);
                    const who = (s: Flow["steps"][number]) =>
                      f.people[s.by || s.id];
                    const speaker = f.chat && last.text ? last : plan;
                    const lead = d.members.find(
                      (y) => y.id === (speaker.by || speaker.id),
                    );
                    const status = ["执行中", "排队"].includes(f.status)
                      ? pending
                        ? who(pending) + " · " + pending.name
                        : "正在交付"
                      : f.status;
                    return (
                      <article className="handoff">
                        <Face m={lead || { ...member(), name: who(speaker) }} />
                        <div>
                          <b>{who(speaker)}</b>
                          {f.autoTeam && (
                            <small> · 分角色复核 {f.summary}</small>
                          )}
                          {!(f.chat && f.status === "已交付") && (
                            <span className="phase">{status}</span>
                          )}
                          {f.chat && f.status === "已交付" && (
                            <div className="copy">{last.text}</div>
                          )}
                          {plan.text && f.steps.length > 1 && (
                            <>
                              <div className="copy">
                                {f.steps
                                  .slice(1)
                                  .map((s) => who(s) + " " + s.name)
                                  .join(" · ")}
                              </div>
                              <details>
                                <summary>协作记录</summary>
                                {f.automation && (
                                  <p className="extensionReceipt">
                                    {f.automation.via === "model"
                                      ? who(plan) + " 选择"
                                      : "按规则选择"}{" "}
                                    · Skill {f.automation.skill} · MCP{" "}
                                    {f.automation.plugin} / {f.automation.tool}
                                    {f.automation.checks
                                      ? " · " +
                                        f.automation.checks +
                                        " 项命令行验收通过"
                                      : ""}
                                  </p>
                                )}
                                <p>{f.reason}</p>
                                {f.events
                                  .filter(
                                    (x) =>
                                      x.event.includes("冷却") ||
                                      x.event.includes("额度不足") ||
                                      x.event.includes("暂不可用"),
                                  )
                                  .map((x, i) => (
                                    <small key={i}>{x.event}</small>
                                  ))}
                                {f.events
                                  .filter((x) => x.event.startsWith("返工 "))
                                  .map((x, i) => (
                                    <p key={i}>{x.event}</p>
                                  ))}
                                {f.steps.slice(0, -1).map(
                                  (s) =>
                                    s.text && (
                                      <div key={s.name}>
                                        <b>
                                          {who(s)} · {s.name}{" "}
                                          {f.via?.[s.by || s.id] && (
                                            <small>
                                              {" "}
                                              ·{" "}
                                              {s.actual || f.via[s.by || s.id]}
                                            </small>
                                          )}
                                        </b>
                                        <div className="copy">
                                          {readable(s.text)}
                                        </div>
                                      </div>
                                    ),
                                )}
                              </details>
                            </>
                          )}
                          {f.output && (
                            <>
                              <div className="copy result">
                                {f.output.passed ? (
                                  <>
                                    <div>
                                      已写回 {f.output.files?.length}{" "}
                                      个文件，未提交或推送。
                                    </div>
                                    <div>{f.steps[3]?.text}</div>
                                    <small>
                                      {f.output.passed} 项测试通过 · 已交叉审查
                                      {f.events.some((x) =>
                                        x.event.startsWith("返工 "),
                                      )
                                        ? " · 返工后通过"
                                        : ""}
                                      {f.automation?.checks
                                        ? " · " +
                                          f.automation.checks +
                                          " 项命令行验收通过"
                                        : ""}
                                    </small>
                                    <details>
                                      <summary>文件与写入前摘要</summary>
                                      {f.output.files?.map((n) => (
                                        <div key={n}>{n}</div>
                                      ))}
                                      <p>{last.text}</p>
                                    </details>
                                  </>
                                ) : f.output.tests ? (
                                  <>
                                    {last.text}
                                    <br />
                                    <small>
                                      {f.output.tests} 项测试通过 · 代码已复核
                                    </small>
                                  </>
                                ) : f.output.file.endsWith(".html") ? (
                                  <details>
                                    <summary>查看清单内容</summary>
                                    {readable(last.text)}
                                  </details>
                                ) : (
                                  last.text
                                )}
                              </div>
                              {f.output.passed && (
                                <button
                                  className="outline receipt"
                                  onClick={() => openTools(f.id)}
                                >
                                  Git Diff
                                </button>
                              )}
                              {f.output.tests && (
                                <button
                                  className="primary runTool"
                                  onClick={() => api.preview(f.id).catch(fail)}
                                >
                                  运行工具
                                </button>
                              )}
                              <button
                                className="outline receipt"
                                onClick={() => api.locate(f.id).catch(fail)}
                              >
                                <FolderOpen />
                                查看成果 ·{" "}
                                {f.output.file
                                  .split(/[\\/]/)
                                  .pop()
                                  ?.split(".")
                                  .pop()
                                  ?.toUpperCase()}
                              </button>
                            </>
                          )}
                          {["等待恢复", "暂停"].includes(f.status) && (
                            <small>
                              {f.events.at(-2)?.event} ·{" "}
                              {f.next ? "将自动重试" : "在团队协作中继续"}
                            </small>
                          )}
                          {!["已取消", "已交付"].includes(f.status) && (
                            <button
                              onClick={() =>
                                api
                                  .control({ id: f.id, action: "cancel" })
                                  .catch(fail)
                              }
                            >
                              取消任务
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })()}
              </React.Fragment>
            ))
          )}
          {locked && (
            <p>
              <LoaderCircle className="spin" /> 等待模型响应
            </p>
          )}
        </div>
        {!modal &&
          err &&
          (err.includes("未创建团队") ? (
            <div className="plan-note" role="status">
              <span>{err} 原需求已保留。</span>
              <button disabled={locked || !draft.trim()} onClick={send}>
                重新分工
              </button>
              {!group && (
                <button
                  onClick={() => {
                    E("");
                    setAuto(false);
                    input.current?.focus();
                  }}
                >
                  改为私聊
                </button>
              )}
            </div>
          ) : (
            <div className="error">{err}</div>
          ))}
        <div className={"composer " + (!t ? "lift" : "")}>
          {pick && (
            <div className="picker scroll">
              {d.members.map((x) => (
                <button key={x.id} onClick={() => choose(x.id)}>
                  <Face m={x} />
                  <span>{x.name}</span>
                  {selected.includes(x.id) && <Check />}
                </button>
              ))}
              <button onClick={() => edit(member())}>
                <Plus />
                添加成员
              </button>
            </div>
          )}
          {canAuto && draft.trim() && (
            <button
              id="autoTeam"
              aria-pressed={!!autoRun}
              onClick={() => setAuto(!autoRun)}
            >
              {personal
                ? autoRun
                  ? "工作 · Codex · 自动备用"
                  : "日常 · Harness · 桌宠记忆"
                : autoRun
                  ? dynamic
                    ? "Asuna 自主判断 · " +
                      (ps.some((x) => x.shared && x.id !== assistant?.provider)
                        ? "可跨服务协作"
                        : "共用当前连接") +
                      ""
                    : "✓ 自动组队 · " +
                      planFor(draft).title +
                      " · 同一模型多次调用" +
                      (!project ? " · 发送后选目录" : "")
                  : follow
                    ? "沿用本群 · 切换自主组队"
                    : "私聊 · 切换为组队"}
            </button>
          )}
          {(group || autoRun) &&
            /^(请|帮我|请帮我)?(修改当前项目|修改当前仓库|改造当前项目|在当前项目中修改|修改项目代码)/.test(
              draft.trim(),
            ) && (
              <small title={project?.path}>
                开发 · {project?.name || "发送后选择目录"}
                　将向成员发送源码，运行测试并写回
              </small>
            )}
          {hint && !draft && <small className="tabHint">Tab 填入建议</small>}
          <textarea
            ref={input}
            value={draft}
            onChange={(e) => D(e.target.value)}
            placeholder={
              hint ||
              (assistant && !leadService ? "描述你的需求…" : "输入消息…")
            }
            maxLength={group ? 4000 : 12000}
            onKeyDown={(e) => {
              if (
                e.key === "Tab" &&
                hint &&
                !draft &&
                !e.ctrlKey &&
                !e.altKey &&
                !e.metaKey &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                D(hint);
                return;
              }
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                send();
              }
            }}
          />
          <footer>
            <button
              disabled={locked}
              id="team"
              onClick={() =>
                t && (t.room || team.length > 1) ? openRoom(t) : K(!pick)
              }
            >
              <Users />
              <span>{team.map((x) => x.name).join("、") || "选择成员"}</span>
              <ChevronsUpDown />
            </button>
            <small className="grow">
              {team.length > 1 ? (
                <button
                  id="mode"
                  title="自动分工或并行回答"
                  onClick={() => toggle(!parallel)}
                >
                  {group ? "工作群 · 自动分工" : "并行回答"}
                  <ChevronsUpDown size={14} />
                </button>
              ) : (
                (personal ? "日常 Harness · 工作 Codex" : team[0]?.model) ||
                ps.find((x) => x.id === team[0]?.provider)?.model ||
                "未绑定模型"
              )}
            </small>
            {locked ? (
              <button onClick={() => jobs.forEach((id) => api.stop(id))}>
                <Square />
              </button>
            ) : (
              <button
                id="send"
                disabled={!draft.trim()}
                onClick={send}
                title="发送"
              >
                <ArrowUp />
              </button>
            )}
          </footer>
        </div>
      </main>
      {l.showRight && right}
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) dialog();
          }}
        >
          <section
            role="dialog"
            className={
              modal === "source" && !quick ? "scroll provider-page" : "scroll"
            }
          >
            <header>
              <h2>{heading[modal]}</h2>
              <button title="关闭" onClick={() => dialog()}>
                <X />
              </button>
            </header>
            {modal === "room" && (
              <>
                <label>
                  群名称
                  <input
                    id="roomTitle"
                    maxLength={48}
                    value={room.title}
                    onChange={(e) => Room({ ...room, title: e.target.value })}
                  />
                </label>
                <label>成员 · {room.members.length}</label>
                <div className="roster scroll">
                  {d.members.map((x) => (
                    <button
                      key={x.id}
                      aria-pressed={room.members.includes(x.id)}
                      onClick={() => {
                        const members = room.members.includes(x.id)
                          ? room.members.filter((v) => v !== x.id)
                          : [...room.members, x.id];
                        Room({
                          ...room,
                          members,
                          manager: members.includes(room.manager)
                            ? room.manager
                            : "",
                        });
                      }}
                    >
                      <Face m={x} />
                      <span className="grow">
                        {x.name}
                        <small>{x.role}</small>
                      </span>
                      {room.members.includes(x.id) && <Check />}
                    </button>
                  ))}
                </div>
                <label>
                  调度员
                  <select
                    id="roomManager"
                    value={room.manager}
                    onChange={(e) => Room({ ...room, manager: e.target.value })}
                  >
                    <option value="">自动选择</option>
                    {d.members
                      .filter((x) => room.members.includes(x.id))
                      .map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </label>
                <p>
                  成员变化后不向新团队转发旧消息。进行中的任务仍由原团队完成。
                </p>
              </>
            )}
            {modal === "memory" && (
              <MemoryPanel
                doc={d}
                providers={ps}
                selected={team.length === 1 ? team[0].id : ""}
              />
            )}
            {modal === "settings" && (
              <>
                <label>外观</label>
                <div className="choices">
                  {["system", "light", "dark"].map((v, i) => (
                    <button
                      id={v}
                      key={v}
                      className={l.theme === v ? "active" : ""}
                      onClick={() => style({ theme: v })}
                    >
                      {[<Monitor />, <Sun />, <Moon />][i]}
                      {["跟随系统", "浅色", "深色"][i]}
                    </button>
                  ))}
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={!d.quiet}
                    onChange={(e) => save({ quiet: !e.target.checked })}
                  />{" "}
                  阶段完成提示音
                </label>
                <SafetyPanel />
                <Extensions />
                <label>布局</label>
                <div className="choices">
                  <button id="flip" onClick={() => style({ flip: !l.flip })}>
                    <PanelRight />
                    交换侧栏
                  </button>
                  <button onClick={() => style({ ...layout, theme: l.theme })}>
                    <RotateCcw />
                    恢复布局
                  </button>
                </div>
                <p>
                  拖动侧栏边缘调整宽度，拖动成员调整顺序。布局和外观保存在本机。
                </p>
                <button
                  className="outline"
                  disabled={locked}
                  onClick={() => source(provider())}
                >
                  <Plug />
                  新增模型服务
                </button>
                <label>数据边界</label>
                <p>
                  项目工作群自动分工，向所选成员发送任务和阶段结果，可能产生费用。以「修改当前项目」开头会读取并外发源码、运行测试，审查后写回项目。
                </p>
              </>
            )}
            {modal === "project" && (
              <>
                <button
                  id="folder"
                  className="outline"
                  onClick={async () => {
                    try {
                      const x = await api.folder();
                      if (x)
                        J({ ...proj, path: x.path, name: proj.name || x.name });
                    } catch (e) {
                      fail(e);
                    }
                  }}
                >
                  <FolderOpen />
                  {proj.path || "选择本地目录"}
                </button>
                <label>
                  项目名称
                  <input
                    id="projectName"
                    value={proj.name}
                    maxLength={80}
                    onChange={(e) => J({ ...proj, name: e.target.value })}
                  />
                </label>
                {proj.id && (
                  <button
                    className="danger"
                    onClick={() => dialog("removeProject")}
                  >
                    <Trash2 />
                    移除项目
                  </button>
                )}
              </>
            )}
            {modal === "member" && (
              <>
                <div className="choices">
                  <Face m={m} />
                  <button
                    id="avatar"
                    onClick={async () => {
                      try {
                        const avatar = await api.avatar();
                        if (avatar) M({ ...m, avatar });
                      } catch (e) {
                        fail(e);
                      }
                    }}
                  >
                    <ImagePlus />
                    上传头像
                  </button>
                  {m.avatar && (
                    <button onClick={() => M({ ...m, avatar: "" })}>
                      移除
                    </button>
                  )}
                </div>
                <div className="colors">
                  {colors.map((color) => (
                    <button
                      key={color}
                      style={{ background: color }}
                      onClick={() => M({ ...m, color })}
                    >
                      {m.color === color && <Check />}
                    </button>
                  ))}
                </div>
                <div className="pair">
                  <label>
                    名称
                    <input
                      id="name"
                      maxLength={32}
                      value={m.name}
                      onChange={(e) => M({ ...m, name: e.target.value })}
                    />
                  </label>
                  <label>
                    职责
                    <input
                      id="role"
                      maxLength={40}
                      value={m.role}
                      onChange={(e) => M({ ...m, role: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  人设与工作方式
                  <textarea
                    id="persona"
                    maxLength={6000}
                    value={m.persona}
                    onChange={(e) => M({ ...m, persona: e.target.value })}
                  />
                </label>
                <label>
                  默认连接
                  <select
                    id="binding"
                    value={m.provider}
                    onChange={(e) =>
                      M({
                        ...m,
                        provider: e.target.value,
                        model: "",
                        routed: false,
                        autoPick: false,
                      })
                    }
                  >
                    <option value="">暂不绑定</option>
                    {ps.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · {x.model}
                      </option>
                    ))}
                  </select>
                </label>
                {m.role && m.id !== "asuna" && (
                  <small>{recommendation(m.role)}</small>
                )}
                <button id="connect" onClick={() => source(provider(), true)}>
                  <Plus />
                  新增服务
                </button>
                {m.provider &&
                  m.id !== "asuna" &&
                  !["muse", "asuna"].includes(
                    ps.find((x) => x.id === m.provider)?.kind || "",
                  ) && (
                    <>
                      <label>
                        <input
                          type="checkbox"
                          id="autoPick"
                          checked={!!m.autoPick}
                          onChange={(e) =>
                            M({ ...m, autoPick: e.target.checked })
                          }
                        />
                        私聊时按需选择已授权连接
                      </label>
                      {m.autoPick && (
                        <small>
                          默认连接先判断，切换时只发送本条消息与人设，不附历史。可能多次计费。
                        </small>
                      )}
                    </>
                  )}
                {m.provider &&
                  !["dsh", "muse"].includes(
                    ps.find((x) => x.id === m.provider)?.kind || "",
                  ) && (
                    <label>
                      成员专用模型（留空使用服务默认值）
                      <input
                        value={m.model}
                        onChange={(e) =>
                          M({ ...m, model: e.target.value.trim() })
                        }
                      />
                    </label>
                  )}
                {m.id && m.id !== "asuna" && (
                  <button
                    className="danger"
                    onClick={() => dialog("removeMember")}
                  >
                    <Trash2 />
                    移除成员
                  </button>
                )}
              </>
            )}
            {modal === "source" && quick && (
              <>
                <strong>DeepSeek · {p.model}</strong>
                <p>Asuna 和团队共用此连接，协作会多次调用，按用量计费。</p>
                <label>
                  API Key
                  <input
                    type="password"
                    autoFocus
                    autoComplete="off"
                    value={p.key || ""}
                    onChange={(e) => P({ ...p, key: e.target.value })}
                  />
                </label>
                <button
                  id="advanced"
                  disabled={testing}
                  onClick={() => quickSet(false)}
                >
                  更换模型或接口
                </button>
              </>
            )}
            {modal === "source" && !quick && (
              <div className="provider-content scroll">
                <div
                  className="provider-tabs"
                  role="group"
                  aria-label="接入方式"
                >
                  {[false, true].map((isCustom) => (
                    <button
                      key={String(isCustom)}
                      id={isCustom ? "customApi" : "presets"}
                      aria-pressed={custom === isCustom}
                      disabled={testing || (!!p.id && isCustom !== custom)}
                      onClick={() => {
                        if (isCustom === custom) return;
                        if (p.id) {
                          E(
                            "已有连接请通过新增服务切换接入方式，避免影响已绑定成员。",
                          );
                          return;
                        }
                        if (isCustom) {
                          savedPreset.current = p;
                          P(savedCustom.current || provider());
                        } else {
                          savedCustom.current = p;
                          P(savedPreset.current || preset("codex"));
                        }
                        setCustom(isCustom);
                        L(
                          (isCustom ? savedCustom.current : savedPreset.current)
                            ?.catalog || [],
                        );
                        E("");
                      }}
                    >
                      {isCustom ? "自定义模型 API" : "第三方模型提供商"}
                    </button>
                  ))}
                </div>
                {custom ? (
                  <>
                    <p className="hint">
                      连接中转站、自部署服务或其他兼容 OpenAI / Anthropic
                      协议的接口，需填写 API 地址、协议和模型。
                    </p>
                    <label>
                      Provider ID
                      <input
                        id="providerId"
                        placeholder="acme-gateway"
                        maxLength={48}
                        value={p.providerId || ""}
                        onChange={(e) =>
                          P({ ...p, providerId: e.target.value })
                        }
                      />
                    </label>
                    <p className="hint">
                      以小写字母开头，用于在工作区内唯一标识该提供商。
                    </p>
                  </>
                ) : (
                  <>
                    <p className="hint">
                      选择已登录的本机客户端，或接入模型服务。
                    </p>
                    <label>
                      提供商
                      <select
                        id="kind"
                        value={p.kind}
                        disabled={testing}
                        onChange={(e) => {
                          P({
                            ...preset(e.target.value),
                            id: p.id,
                            clear: true,
                          });
                          L([]);
                          E("");
                        }}
                      >
                        {Object.entries(protocols).map(([id, [name]]) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="hint">{protocols[p.kind]?.[3]}</p>
                  </>
                )}
                <label>
                  显示名称
                  <input
                    id="service"
                    placeholder="显示名称"
                    value={p.name}
                    onChange={(e) => P({ ...p, name: e.target.value })}
                  />
                </label>
                {["codex", "dsh"].includes(p.kind) ? (
                  <>
                    <button
                      className="outline"
                      onClick={async () => {
                        try {
                          const url = await api.executable(p.kind);
                          if (url) P({ ...p, url });
                        } catch (e) {
                          fail(e);
                        }
                      }}
                    >
                      {p.url ||
                        (p.kind === "dsh"
                          ? "选择 DeepSeek Harness.exe"
                          : "选择 codex.exe")}
                    </button>
                    <p>
                      仅选择可信程序。继承本机登录与工具权限；临时目录不是操作系统沙箱。Harness
                      需要桌面版 headless 入口。
                    </p>
                  </>
                ) : p.kind === "muse" ? (
                  <button
                    className="outline"
                    onClick={() => api.muse().catch(fail)}
                  >
                    打开 Muse 登录窗口
                  </button>
                ) : null}
                {!["codex", "dsh", "muse"].includes(p.kind) && (
                  <>
                    <label>
                      API 地址
                      <input
                        id="url"
                        disabled={testing}
                        placeholder="https://gateway.example/v1"
                        value={p.url}
                        onChange={(e) => {
                          P({
                            ...p,
                            url: e.target.value,
                            key: "",
                            clear: true,
                            catalog: [],
                          });
                          L([]);
                          E("");
                        }}
                      />
                    </label>
                    {custom && (
                      <label>
                        API 协议
                        <select
                          id="kind"
                          disabled={testing}
                          value={p.kind}
                          onChange={(e) => {
                            P({
                              ...p,
                              kind: e.target.value,
                              model: "",
                              key: "",
                              clear: true,
                              catalog: [],
                            });
                            L([]);
                            E("");
                          }}
                        >
                          <option value="openai">
                            OpenAI Chat Completions
                          </option>
                          <option value="anthropic">Anthropic Messages</option>
                        </select>
                      </label>
                    )}
                    <label>
                      API 密钥
                      <input
                        type="password"
                        autoComplete="off"
                        disabled={testing}
                        placeholder={
                          p.hasKey && !p.clear
                            ? "已加密保存，留空沿用"
                            : "输入 API 密钥"
                        }
                        value={p.key || ""}
                        onChange={(e) => {
                          P({ ...p, key: e.target.value, catalog: [] });
                          L([]);
                        }}
                      />
                    </label>
                    {p.hasKey && (
                      <label>
                        <input
                          type="checkbox"
                          checked={!!p.clear}
                          onChange={(e) => P({ ...p, clear: e.target.checked })}
                        />
                        清除旧密钥
                      </label>
                    )}
                  </>
                )}
                {!["codex", "dsh", "muse", "asuna"].includes(p.kind) && (
                  <div className="model-catalog">
                    <div>
                      <b>模型目录</b>
                      <button
                        id="test"
                        disabled={testing || !p.url.trim()}
                        onClick={async () => {
                          T(true);
                          E("");
                          try {
                            const names = [
                              ...new Set(
                                await api.models({
                                  ...p,
                                  name:
                                    p.name.trim() || p.providerId || "模型服务",
                                }),
                              ),
                            ];
                            L(names);
                            P((prev) =>
                              prev === p
                                ? {
                                    ...p,
                                    model: p.model || names[0] || "",
                                    catalog: names,
                                  }
                                : prev,
                            );
                          } catch (e) {
                            fail(e);
                          } finally {
                            T(false);
                          }
                        }}
                      >
                        {testing
                          ? "获取中…"
                          : models.length
                            ? "可选模型 · " + models.length + " · 刷新"
                            : "获取可用模型"}
                      </button>
                    </div>
                    {models.length ? (
                      <div className="entries scroll">
                        {models.map((n) => (
                          <button
                            key={n}
                            aria-pressed={p.model === n}
                            onClick={() => P({ ...p, model: n })}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p>暂无可选模型，也可以在下方直接填写模型 ID。</p>
                    )}
                  </div>
                )}
                {!["dsh", "muse"].includes(p.kind) && (
                  <label>
                    默认模型
                    <input
                      id="model"
                      placeholder="输入模型 ID"
                      list="available"
                      value={p.model}
                      onChange={(e) => P({ ...p, model: e.target.value })}
                    />
                  </label>
                )}
                <datalist id="available">
                  {models.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
                {!fromMember &&
                  !p.id &&
                  team.length === 1 &&
                  !team[0].provider && (
                    <label>
                      <input
                        type="checkbox"
                        checked={bindFirst}
                        onChange={(e) => setBindFirst(e.target.checked)}
                      />
                      同时绑定给 {team[0].name}
                    </label>
                  )}
                {!["muse", "asuna"].includes(p.kind) && (
                  <>
                    <label>
                      <input
                        type="checkbox"
                        id="shared"
                        checked={!!p.shared}
                        onChange={(e) => P({ ...p, shared: e.target.checked })}
                      />
                      允许 Asuna 和成员按需选用
                    </label>
                    {p.shared && (
                      <>
                        <input
                          id="ability"
                          maxLength={100}
                          placeholder="擅长的任务（可选）"
                          value={p.skill || ""}
                          onChange={(e) => P({ ...p, skill: e.target.value })}
                        />
                        <small>
                          可接收任务及相关项目内容，可能消耗此连接的额度。
                        </small>
                      </>
                    )}
                  </>
                )}
                {p.id && (
                  <button
                    className="danger"
                    onClick={() => dialog("removeProvider")}
                  >
                    <Trash2 />
                    移除服务
                  </button>
                )}
              </div>
            )}
            {modal.startsWith("remove") && (
              <p>
                确认移除？不会删除磁盘目录或历史消息。移除项目后，会话归入独立会话。
              </p>
            )}
            {err && <div className="error">{err}</div>}
            {modal !== "settings" && modal !== "memory" && (
              <footer>
                <button
                  onClick={() =>
                    dialog(modal === "source" && fromMember ? "member" : "")
                  }
                >
                  取消
                </button>
                <button
                  className="primary"
                  id="save"
                  disabled={locked || testing}
                  onClick={async () => {
                    try {
                      if (modal === "source") {
                        if (
                          /^https:\/\/api\.deepseek\.com(?:\/v1)?\/?$/.test(
                            p.url,
                          )
                        ) {
                          T(true);
                          try {
                            const names = await api.models(p);
                            if (!names.includes(p.model))
                              throw Error("请选择此账户可用的模型");
                          } finally {
                            T(false);
                          }
                        }
                        if (custom && !p.name.trim())
                          throw Error("请填写显示名称");
                        const result = await api.provider({
                          ...p,
                          custom,
                          catalog: models,
                          name: p.name.trim() || protocols[p.kind][0],
                        });
                        setPs(result.list);
                        if (fromMember) {
                          M({
                            ...m,
                            provider: result.id,
                            model: "",
                            autoPick: false,
                            routed: false,
                          });
                          dialog("member");
                        } else {
                          if (
                            bindFirst &&
                            !p.id &&
                            team.length === 1 &&
                            !team[0].provider
                          )
                            await save({
                              members: ref.current.members.map((x) =>
                                x.id === team[0].id
                                  ? { ...x, provider: result.id }
                                  : x,
                              ),
                            });
                          dialog();
                        }
                        P(provider());
                        return;
                      }
                      if (modal === "removeProvider") {
                        setPs(await api.remove(p.id));
                        dialog();
                        return;
                      }
                      if (modal === "removeMember") {
                        await save({
                          members: d.members.filter((x) => x.id !== m.id),
                          threads: d.threads.map((x) => ({
                            ...x,
                            members: x.members.filter((id) => id !== m.id),
                            manager: x.manager === m.id ? "" : x.manager,
                            contextStart: x.members.includes(m.id)
                              ? x.messages.length
                              : x.contextStart,
                            room: x.room || x.members.length > 1,
                          })),
                        });
                        I(ids.filter((id) => id !== m.id));
                        dialog();
                        return;
                      }
                      if (modal === "removeProject") {
                        await save({
                          projects: d.projects.filter((x) => x.id !== proj.id),
                          threads: d.threads.map((x) =>
                            x.project === proj.id ? { ...x, project: "" } : x,
                          ),
                          project: d.project === proj.id ? "" : d.project,
                        });
                        dialog();
                        return;
                      }
                      submit();
                    } catch (e) {
                      fail(e);
                    }
                  }}
                >
                  {modal === "source" && quick
                    ? testing
                      ? "正在验证…"
                      : "验证并连接 Asuna"
                    : modal.startsWith("remove")
                      ? "确认移除"
                      : "保存"}
                </button>
              </footer>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
api
  .load()
  .then(async ({ doc, providers }) => {
    const data = doc || initial();
    if (!doc) await api.save(data);
    createRoot(document.getElementById("root")!).render(
      <App doc={data} providers={providers} />,
    );
  })
  .catch((e) => {
    document.getElementById("root")!.textContent =
      "无法打开本地工作区：" + e.message;
  });
