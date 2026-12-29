import { rank } from "../desktop/dispatch.cjs";
import React, { useState, useEffect } from "react";
import {
  X,
  Workflow,
  Plug,
  ArrowRight,
  FolderOpen,
  CheckCircle2,
  Plus,
  ChevronRight,
} from "lucide-react";
import type { Doc, Provider, Flow } from "./domain";
import "./center.css";
const desk = window.desk;
export const protocols: Record<string, [string, string, string, string]> = {
  openai: ["OpenAI", "https://api.openai.com/v1", "", "Chat Completions"],
  ollama: ["Ollama", "http://127.0.0.1:11434", "", "本地模型 · 无需云账号"],
  anthropic: ["Anthropic", "https://api.anthropic.com/v1", "", "Messages API"],
  gemini: [
    "Gemini",
    "https://generativelanguage.googleapis.com/v1beta",
    "",
    "Generate Content API",
  ],
  codex: [
    "Codex CLI",
    "",
    "default",
    "选择已登录的 Codex 可执行文件 · 只读模式",
  ],
  dsh: [
    "DeepSeek Harness",
    "",
    "default",
    "选择已安装的 Harness 桌面主程序，沿用其账号与默认模型",
  ],
  muse: ["Muse", "https://muse.ai", "web", "独立登录空间 · 通过网页发送请求"],
  asuna: [
    "Asuna 桌宠",
    "http://127.0.0.1:26200/v1",
    "asuna-bridge",
    "本地桌宠会话 · 向桥接服务发送当前消息",
  ],
};
export function preset(kind: string): Provider {
  const [name, url, model] = protocols[kind];
  return { kind, name, url, model, id: "" };
}
export function Center({
  doc,
  providers,
  close,
  add,
  openProject,
  openMember,
}: {
  doc: Doc;
  providers: Provider[];
  close: () => void;
  add: (x: Provider) => void;
  openProject: () => void;
  openMember: () => void;
}) {
  const [tab, view] = useState("workflow"),
    [rows, update] = useState<Flow[]>([]),
    [focus, select] = useState("");
  const [error, fail] = useState(""),
    [sending, busy] = useState(false);
  const members = doc.members.filter((m) =>
    providers.some((p) => p.id === m.provider),
  );
  const group = doc.threads.find((t) => t.id === doc.thread);
  const team = members.filter((m) => group?.members.includes(m.id));
  const ready = team.length ? team : members;
  const initial = rank("", ready);
  const [manual, choose] = useState(false);
  const [x, set] = useState({
    project: group?.project || doc.project || doc.projects[0]?.id || "",
    goal: "",
    format: "markdown",
    ...initial,
    backup: "",
    brief: true,
    review: !!initial.reviewer,
  });
  const roles = [
    ...(x.brief || x.review
      ? [{ id: x.manager, label: x.brief ? "统筹" : "定稿" }]
      : []),
    { id: x.author, label: "执行" },
    ...(x.review ? [{ id: x.reviewer, label: "复核" }] : []),
    ...(x.backup ? [{ id: x.backup, label: "备用" }] : []),
  ];
  const issue =
    !x.brief && !x.review
      ? "请保留拆解或复核"
      : x.review && x.author === x.reviewer
        ? "执行和复核需由不同成员负责"
        : x.backup && roles.slice(0, -1).some((r) => r.id === x.backup)
          ? "请另选备用成员"
          : roles.some((r) => !r.id)
            ? "请补全分工"
            : "";
  const current = rows.find((r) => r.id === focus) || rows[0];
  const refresh = () =>
    desk
      .flows()
      .then(update)
      .catch((e) => fail(e.message));
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2200);
    return () => clearInterval(id);
  }, []);
  const person = (
    key: "manager" | "author" | "reviewer" | "backup",
    label: string,
  ) => (
    <label>
      {label}
      <select
        value={x[key]}
        id={key}
        onChange={(e) => {
          choose(true);
          set({ ...x, [key]: e.target.value });
        }}
      >
        <option value="">
          {key === "backup" ? "不跨服务切换" : "选择成员"}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} · {providers.find((p) => p.id === m.provider)?.name}
          </option>
        ))}
      </select>
    </label>
  );
  async function start() {
    if (sending) return;
    busy(true);
    fail("");
    try {
      const id = await desk.startFlow(x);
      select(id);
      set({ ...x, goal: "" });
      await refresh();
      view("jobs");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      busy(false);
    }
  }
  async function action(action: string) {
    try {
      await desk.control({ id: current.id, action });
      await refresh();
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <div className="shade">
      <section className="center scroll">
        <header>
          <h2>团队协作</h2>
          <button onClick={close} aria-label="关闭">
            <X />
          </button>
        </header>
        <nav>
          {[
            ["workflow", "新建协作"],
            ["jobs", "任务与成果"],
            ["plugins", "接入服务"],
          ].map(([id, label]) => (
            <button
              id={"nav-" + id}
              className={tab === id ? "active" : ""}
              key={id}
              onClick={() => {
                view(id);
                fail("");
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        {tab === "plugins" && (
          <>
            <h3>可选插件</h3>
            <p>只在添加并选用服务后调用。不会自动导入旧版凭据或记忆。</p>
            {["plugins", "api"].map((type, i) => (
              <React.Fragment key={type}>
                {i === 1 && <h3>模型接口</h3>}
                <div className="catalog">
                  {Object.entries(protocols)
                    .slice(i === 0 ? 4 : 0, i === 0 ? 8 : 4)
                    .map(([key, [name, , , hint]]) => (
                      <button
                        key={key}
                        id={"plugin-" + key}
                        onClick={() => add(preset(key))}
                      >
                        <Plug />
                        <div>
                          <b>{name}</b>
                          <small>{hint}</small>
                        </div>
                        <Plus />
                      </button>
                    ))}
                </div>
              </React.Fragment>
            ))}
          </>
        )}
        {tab === "workflow" && (
          <>
            <div className="briefbox">
              <textarea
                aria-label="协作需求"
                id="goal"
                maxLength={4000}
                value={x.goal}
                placeholder="今天一起做什么？"
                onChange={(e) =>
                  set({
                    ...x,
                    ...(manual ? {} : rank(e.target.value, ready)),
                    goal: e.target.value,
                  })
                }
              />
              <div className="briefbar">
                <FolderOpen size={17} />
                {doc.projects.length ? (
                  <select
                    aria-label="项目"
                    title={doc.projects.find((p) => p.id === x.project)?.path}
                    id="flowProject"
                    value={x.project}
                    onChange={(e) => set({ ...x, project: e.target.value })}
                  >
                    {doc.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <button onClick={openProject}>选择项目</button>
                )}
                <small>{x.format === "markdown" ? "文档" : "检查表"}</small>
              </div>
            </div>
            <div className="teamtitle">
              <b>本次分工</b>
              <button onClick={openMember}>
                <Plus size={15} />
                成员
              </button>
            </div>
            {members.length ? (
              <div className="assignments">
                {roles.map((r) => {
                  const m = members.find((m) => m.id === r.id);
                  return (
                    <div key={r.label}>
                      <span className="face" style={{ background: m?.color }}>
                        {m?.avatar ? (
                          <img src={m.avatar} alt="" />
                        ) : (
                          m?.name.slice(0, 1) || "?"
                        )}
                      </span>
                      <div>
                        <small>{r.label}</small>
                        <b title={m?.name}>{m?.name || "待选择"}</b>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <button className="outline" onClick={openMember}>
                添加第一位成员
              </button>
            )}
            <details className="adjust">
              <summary>调整分工与交付</summary>
              <div className="pair">
                <label>
                  交付格式
                  <select
                    id="format"
                    value={x.format}
                    onChange={(e) => set({ ...x, format: e.target.value })}
                  >
                    <option value="markdown">Markdown 文档</option>
                    <option value="checklist">离线交互检查表 · HTML</option>
                  </select>
                </label>
              </div>
              <div className="pair">
                {" "}
                {person("manager", "调度员 · 拆解与定稿")}
                {person("author", "执行成员")}
                {x.review && person("reviewer", "独立审查成员")}
                {person("backup", "授权备用成员")}
              </div>
              <div className="choices">
                <label>
                  <input
                    type="checkbox"
                    checked={x.brief}
                    onChange={(e) => set({ ...x, brief: e.target.checked })}
                  />
                  需求拆解
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={x.review}
                    onChange={(e) => set({ ...x, review: e.target.checked })}
                  />
                  交叉审查与定稿
                </label>
              </div>
              <p>
                只向所选成员发送需求与阶段结果。限流时可由指定备用成员接管。关闭应用后，任务下次启动时继续。
              </p>
            </details>
            {members.length > 0 && issue && <p className="error">{issue}</p>}
            <footer>
              <small>调用所选服务可能产生费用</small>
              <button
                id="startFlow"
                className="primary"
                disabled={
                  sending ||
                  !!issue ||
                  x.goal.trim().length < 3 ||
                  !x.project ||
                  !members.length
                }
                onClick={start}
              >
                开始协作
                <ArrowRight />
              </button>
            </footer>
          </>
        )}
        {tab === "jobs" &&
          (!current ? (
            <p>尚未创建任务。</p>
          ) : (
            <>
              <select
                aria-label="查看任务"
                value={current.id}
                onChange={(e) => select(e.target.value)}
              >
                {rows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.status} · {r.goal.slice(0, 65)}
                  </option>
                ))}
              </select>
              <h3>{current.goal}</h3>
              {current.steps.map((step) => (
                <details key={step.name}>
                  <summary>
                    {step.name} · {current.people[step.by || step.id]}{" "}
                    {step.text ? "✓" : ""}
                  </summary>
                  <div className="copy">{step.text || "尚未完成"}</div>
                </details>
              ))}
              <details>
                <summary>运行记录</summary>
                <div className="events scroll">
                  {current.events.map((e, i) => (
                    <p key={i}>
                      {new Date(e.at).toLocaleTimeString()}　{e.event}
                    </p>
                  ))}
                </div>
              </details>
              {current.next && current.status === "等待恢复" ? (
                <p>下次重试：{new Date(current.next).toLocaleString()}</p>
              ) : null}
              {current.output ? (
                <>
                  <button
                    className="outline"
                    onClick={() => desk.locate(current.id)}
                  >
                    <FolderOpen />
                    查看成果
                  </button>
                </>
              ) : (
                !["已取消", "已交付"].includes(current.status) && (
                  <footer>
                    <button onClick={() => action("cancel")}>取消任务</button>
                    {["等待恢复", "暂停"].includes(current.status) && (
                      <button onClick={() => action("resume")}>立即继续</button>
                    )}
                  </footer>
                )
              )}
            </>
          ))}
        {error && <p className="error">{error}</p>}
      </section>
    </div>
  );
}
