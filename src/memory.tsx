import React, { useState, useEffect, useRef } from "react";
import type { Doc, Note, Provider } from "./domain";
import { Pin, Pencil, Trash2, Plus, Upload } from "lucide-react";
export function MemoryPanel({
  doc,
  providers,
  selected,
}: {
  doc: Doc;
  providers: Provider[];
  selected: string;
}) {
  const [scope, setScope] = useState(
    selected || !doc.project ? "person" : "project",
  );
  const [person, who] = useState(
    selected ||
      doc.members.find((m) =>
        providers.some((p) => p.kind === "asuna" && p.id === m.provider),
      )?.id ||
      doc.members[0]?.id ||
      "",
  );
  const [project, where] = useState(doc.project || doc.projects[0]?.id || "");
  const privateMode = scope === "person",
    owner = privateMode ? person : project;
  const [status, set] = useState<{ enabled: boolean; items: Note[] }>({
    enabled: false,
    items: [],
  });
  const [query, Q] = useState(""),
    [draft, D] = useState(""),
    [edit, E] = useState(""),
    [err, fail] = useState(""),
    [confirm, C] = useState("");
  const seq = useRef(0);
  const pet =
    privateMode &&
    providers.some(
      (p) =>
        p.kind === "asuna" &&
        p.id === doc.members.find((m) => m.id === owner)?.provider,
    );
  async function act(op: string, id?: string, pin?: boolean) {
    const n = ++seq.current;
    fail("");
    C("");
    try {
      const result = await window.desk.memory({
        op,
        scope,
        owner,
        id,
        pin,
        body: draft,
        active: !status.enabled,
      });
      if (n !== seq.current) return;
      set(result);
      if (op !== "pin") {
        E("");
        D("");
      }
    } catch (e) {
      if (n === seq.current) fail((e as Error).message);
    }
  }
  useEffect(() => {
    seq.current++;
    set({ enabled: false, items: [] });
    Q("");
    D("");
    E("");
    C("");
    fail("");
    if (owner) act("list");
  }, [scope, owner]);
  const rows = status.items.filter((r) =>
    (r.body + r.kind + r.source).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="notes">
      <div className="choices">
        {["person", "project"].map((s, i) => (
          <button
            key={s}
            id={"scope-" + s}
            className={scope === s ? "active" : ""}
            onClick={() => setScope(s)}
          >
            {i ? "项目知识" : "成员记忆"}
          </button>
        ))}
      </div>
      <div className="actions">
        <select
          aria-label="记忆归属"
          id="noteOwner"
          value={owner}
          onChange={(e) => (privateMode ? who : where)(e.target.value)}
        >
          {(privateMode ? doc.members : doc.projects).map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        {owner && (
          <button
            title="暂停或恢复自动记录与检索"
            onClick={() => act("toggle")}
          >
            {status.enabled ? "已启用" : "已暂停"}
          </button>
        )}
      </div>
      {!owner ? (
        <p>{privateMode ? "先添加一位成员" : "先添加一个项目"}</p>
      ) : (
        <>
          <p>
            {pet
              ? "沿用桌宠会话与人设。本地操作不清除桥端历史。"
              : privateMode
                ? "仅在这位成员的私聊中检索。"
                : "项目内各群共享。相关片段会发送给参与任务的模型。"}
          </p>
          <div className="actions">
            <input
              aria-label="搜索记忆"
              placeholder="搜索…"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <button
              title="新增"
              id="addNote"
              onClick={() => {
                E("+");
                D("");
              }}
            >
              <Plus />
            </button>
            {!privateMode && (
              <button
                title="导入 TXT / Markdown，同名文件替换"
                id="importNote"
                onClick={() => act("import")}
              >
                <Upload />
              </button>
            )}
          </div>
          {edit && (
            <>
              <textarea
                autoFocus
                value={draft}
                maxLength={1600}
                onChange={(e) => D(e.target.value)}
              />
              <div className="actions">
                <button onClick={() => E("")}>取消</button>
                <button
                  className="primary"
                  disabled={!draft.trim()}
                  onClick={() => act(edit === "+" ? "add" : "edit", edit)}
                >
                  保存
                </button>
              </div>
            </>
          )}
          {err && <p className="error">{err}</p>}
          <div className="noteList scroll">
            {rows.map((r) => (
              <div className="entry" key={r.id}>
                <div className="actions">
                  <small className="grow">
                    {r.kind} · {r.source} ·{" "}
                    {new Date(r.at).toLocaleDateString()}
                  </small>
                  <button
                    className={r.pin ? "active" : ""}
                    title={r.pin ? "取消置顶" : "置顶并优先召回"}
                    onClick={() => act("pin", r.id, !r.pin)}
                  >
                    <Pin />
                  </button>
                  <button
                    title="编辑"
                    onClick={() => {
                      E(r.id);
                      D(r.body);
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="删除"
                    onClick={() =>
                      confirm === r.id ? act("remove", r.id) : C(r.id)
                    }
                  >
                    {confirm === r.id ? "确认删除" : <Trash2 />}
                  </button>
                </div>
                <div>{r.body}</div>
              </div>
            ))}
            {!rows.length && <p>{query ? "没有匹配记录" : "暂无记录"}</p>}
          </div>
          <footer>
            <small>本地共 {status.items.length} 条</small>
            {!!status.items.length && (
              <button
                className="danger"
                onClick={() => (confirm === "all" ? act("clear") : C("all"))}
              >
                {confirm === "all" ? "再次点击确认" : "清空当前范围"}
              </button>
            )}
          </footer>
        </>
      )}
    </div>
  );
}
