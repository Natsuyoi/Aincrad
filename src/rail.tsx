import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Ellipsis,
  Folder,
  FolderOpen,
  GitFork,
  MessageCirclePlus,
  PanelRightOpen,
  PencilLine,
  Pin,
  PinOff,
  X,
} from "lucide-react";
import type { Doc, Project, Thread, Flow } from "./domain";

type Props = {
  d: Doc;
  query: string;
  locked: boolean;
  save: (p: Partial<Doc>) => Promise<unknown>;
  jump: (p: string, t?: string, ids?: string[]) => void;
  edit: (p: Project) => void;
};
type Pop = {
  id: string;
  x: number;
  y: number;
  mode: "menu" | "rename" | "status";
};
export function Rail({ d, query, locked, save, jump, edit }: Props) {
  const [pop, setPop] = useState<Pop | null>(null),
    [archive, setArchive] = useState(false),
    [name, setName] = useState(""),
    [flows, setFlows] = useState<Flow[]>([]),
    [note, setNote] = useState("");
  const current = d.threads.find((a) => a.id === pop?.id);
  const menu = useRef<HTMLDivElement>(null);
  function close() {
    setPop(null);
    setNote("");
  }
  function change(a: Thread, patch: Partial<Thread>) {
    const leaving = patch.archived && a.id === d.thread;
    save({
      threads: d.threads.map((b) => (a.id === b.id ? { ...b, ...patch } : b)),
      ...(leaving ? { thread: "" } : {}),
    });
    close();
  }
  function rename() {
    if (!current || !pop) return;
    setName(current.title);
    setPop({ ...pop, mode: "rename" });
  }
  function fork() {
    if (!current || locked) return;
    const id = crypto.randomUUID();
    const row = {
      ...current,
      id,
      title: current.title.slice(0, 42) + " · 分支",
      pinned: false,
      archived: false,
      messages: current.messages.map(({ flow, hires, joined, ...m }) => m),
    };
    save({
      threads: [row, ...d.threads],
      collapsed: { ...d.collapsed, [row.project]: false },
    });
    jump(row.project, id);
    setArchive(false);
    close();
  }
  useEffect(() => {
    if (!pop) return;
    const outside = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
      if (locked || pop.mode !== "menu" || !current) return;
      if (e.ctrlKey && e.altKey && e.code === "KeyG") {
        e.preventDefault();
        rename();
      }
      if (e.ctrlKey && e.altKey && e.code === "KeyF") {
        e.preventDefault();
        fork();
      }
      if (e.ctrlKey && e.shiftKey && e.code === "KeyA") {
        e.preventDefault();
        change(current, { archived: !current.archived });
      }
    };
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key, true);
    };
  }, [pop, locked, d]);
  useEffect(() => {
    if (!pop || pop.mode !== "status") return;
    let live = true;
    const load = () =>
      window.desk
        .flows()
        .then((f) => {
          if (live) setFlows(f.filter((x) => x.thread === pop.id));
        })
        .catch(() => {
          if (live) setNote("暂时无法读取任务");
        });
    load();
    const timer = setInterval(load, 1600);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [pop]);
  function row(a: Thread) {
    const pin = () => change(a, { pinned: !a.pinned });
    const hide = () => change(a, { archived: !a.archived });
    return (
      <div
        key={a.id}
        className={
          "navLine conversation " + (a.id === d.thread ? "active" : "")
        }
      >
        <button
          className="thread"
          disabled={locked}
          title={a.title}
          onClick={() => jump(a.project, a.id)}
        >
          {a.pinned && <Pin size={12} />}
          <span>{a.title}</span>
        </button>
        <div className="reveal">
          <button
            title="会话菜单"
            aria-expanded={pop?.id === a.id}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setFlows([]);
              setNote("");
              setPop({
                mode: "menu",
                id: a.id,
                x: Math.max(10, Math.min(innerWidth - 278, r.right - 100)),
                y: Math.max(10, Math.min(innerHeight - 304, r.bottom + 4)),
              });
            }}
          >
            <Ellipsis />
          </button>
          <button
            disabled={locked}
            title={a.archived ? "恢复会话" : "归档会话"}
            onClick={hide}
          >
            {a.archived ? <ArchiveRestore /> : <Archive />}
          </button>
          <button
            disabled={locked}
            title={a.pinned ? "取消置顶" : "置顶会话"}
            onClick={pin}
          >
            {a.pinned ? <PinOff /> : <Pin />}
          </button>
        </div>
      </div>
    );
  }
  function project(x: Project) {
    const q = query.trim().toLowerCase(),
      all = d.threads.filter((t) => t.project === x.id && !t.archived);
    const match = x.name.toLowerCase().includes(q),
      items = all
        .filter((t) => match || t.title.toLowerCase().includes(q))
        .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
    if (!match && !items.length) return null;
    const open = !!q || !d.collapsed?.[x.id];
    function expand(v: boolean) {
      save({ collapsed: { ...d.collapsed, [x.id]: !v } });
    }
    return (
      <div className="project" key={x.id}>
        <div
          className={
            "navLine projectHead " +
            (d.project === x.id && !d.thread ? "active" : "")
          }
        >
          <button
            className="folderBtn"
            aria-expanded={open}
            title={x.path || x.name}
            onClick={() => {
              expand(!open);
            }}
          >
            {open ? <FolderOpen /> : <Folder />}
            <span>{x.name}</span>
          </button>
          <div className="reveal">
            {x.id && (
              <button
                title="重命名项目"
                disabled={locked}
                onClick={() => edit(x)}
              >
                <PencilLine />
              </button>
            )}
            <button
              title="新建会话"
              disabled={locked}
              onClick={() => {
                expand(true);
                jump(
                  x.id,
                  "",
                  d.members.some((m) => m.id === "asuna")
                    ? ["asuna"]
                    : d.members.slice(0, 1).map((m) => m.id),
                );
              }}
            >
              <MessageCirclePlus />
            </button>
          </div>
        </div>
        {open && items.map(row)}
      </div>
    );
  }
  const old = d.threads.filter((t) => t.archived);
  return (
    <>
      <div className="grow scroll tree">
        {d.projects.map(project)}
        {project({ id: "", name: "独立会话", path: "" })}
        {!!old.length && (
          <>
            <button
              className="archiveToggle"
              aria-expanded={archive}
              onClick={() => setArchive(!archive)}
            >
              <Archive />
              已归档 · {old.length}
            </button>
            {archive &&
              old
                .filter((t) =>
                  t.title.toLowerCase().includes(query.toLowerCase()),
                )
                .map(row)}
          </>
        )}
      </div>
      {current && pop && (
        <div
          className="navPop"
          ref={menu}
          role="dialog"
          aria-label="会话操作"
          style={{ left: pop.x, top: pop.y }}
        >
          {pop.mode === "menu" ? (
            <>
              <button
                disabled={locked}
                onClick={() => change(current, { pinned: !current.pinned })}
              >
                <Pin />
                {current.pinned ? "取消置顶" : "置顶会话"}
              </button>
              <button onClick={() => setPop({ ...pop, mode: "status" })}>
                <PanelRightOpen />
                打开状态栏
              </button>
              <button disabled={locked} onClick={rename}>
                <PencilLine />
                重命名<small>Ctrl + Alt + G</small>
              </button>
              <button disabled={locked} onClick={fork}>
                <GitFork />
                分支会话<small>Ctrl + Alt + F</small>
              </button>
              <button
                disabled={locked}
                onClick={() => change(current, { archived: !current.archived })}
              >
                <Archive />
                {current.archived ? "恢复会话" : "归档会话"}
                <small>Ctrl + Shift + A</small>
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(current.id);
                    setNote("已复制");
                  } catch {
                    setNote(current.id);
                  }
                }}
              >
                <Copy />
                复制 Session ID
              </button>
            </>
          ) : pop.mode === "rename" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) change(current, { title: name.trim() });
              }}
            >
              <input
                autoFocus
                aria-label="会话名称"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
              <button disabled={!name.trim() || locked} title="保存名称">
                <Check />
              </button>
            </form>
          ) : (
            <>
              <button onClick={close}>
                <X />
                会话状态
              </button>
              <strong>{current.title}</strong>
              <small>
                {current.messages.length} 条消息 · {current.members.length} 位
                AI
              </small>
              {!flows.length && <p>暂无协作任务</p>}
              {flows.map((f) => (
                <div key={f.id} className="navProgress">
                  <b>{f.status}</b>
                  <small>{f.goal}</small>
                  {f.steps.map((s, i) => (
                    <p key={i}>
                      {s.text ? "✓" : "·"} {s.name}　
                      {s.actual || f.people[s.id]}
                    </p>
                  ))}
                </div>
              ))}
            </>
          )}
          {note && <small>{note}</small>}
        </div>
      )}
    </>
  );
}
