import React, { useState, useEffect } from "react";
import { X, Play, Plus, Save } from "lucide-react";
export function ProjectTools({
  id,
  name,
  job,
  close,
}: {
  id: string;
  name: string;
  job: string;
  close: () => void;
}) {
  const [host,H]=useState(false);
  const [tab, T] = useState(job ? 2 : 0),
    [names, N] = useState<string[]>([]),
    [file, F] = useState(""),
    [base, B] = useState<string | undefined>(),
    [content, C] = useState(""),
    [output, O] = useState(""),
    [cmd, K] = useState("node --test"),
    [error, E] = useState(""),
    [busy, S] = useState(false);
  const changed = content !== (base ?? ""),
    leave = () => !changed || confirm("放弃未保存的修改？");
  async function act(op: string, arg = "") {
    S(true);
    E("");
    try {
      const v = await window.desk.projectTool({
        id,
        op,
        arg,
        job,
        base,
        content,
      });
      if (op === "list") N(v.files || []);
      else if (op === "read") {
        F(arg);
        B(v.text);
        C(v.text);
      } else if (op === "write") {
        B(content);
        N(v.files || []);
      } else O(v.text);
    } catch (e) {
      E((e as Error).message);
    } finally {
      S(false);
    }
  }
  useEffect(() => {
    if (tab === 0) act("list");
    if (tab === 2) act(job ? "receipt" : "terminal", "git diff");
  }, [tab]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && leave()) close();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [changed]);
  return (
    <div className="shade">
      <section className="center scroll tools">
        <header>
          <b>{name} · 开发</b>
          <button onClick={() => leave() && close()}>
            <X />
          </button>
        </header>
        <nav>
          {["文件", "终端", "Git Diff"].map((x, i) => (
            <button
              key={i}
              disabled={busy}
              className={tab === i ? "active" : ""}
              onClick={() => {
                if (i !== tab) {
                  O("");
                  E("");
                  T(i);
                }
              }}
            >
              {x}
            </button>
          ))}
        </nav>
        {error && <p role="alert">{error}</p>}
        {tab === 0 ? (
          <>
            <div className="toolrow">
              <select
                disabled={busy}
                value={base === undefined ? "" : file}
                onChange={(e) => leave() && act("read", e.target.value)}
              >
                <option value="" disabled>
                  选择文件
                </option>
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <button
                disabled={busy}
                onClick={() => {
                  if (leave()) {
                    F("");
                    B(undefined);
                    C("");
                  }
                }}
              >
                <Plus />
                新建
              </button>
              <button
                className="primary"
                disabled={!file || !changed || busy}
                onClick={() => act("write", file)}
              >
                <Save />
                {changed ? "保存" : "未修改"}
              </button>
            </div>
            {base === undefined && (
              <input
                aria-label="相对路径"
                placeholder="src/example.mjs"
                value={file}
                onChange={(e) => F(e.target.value)}
              />
            )}
            <textarea
              spellCheck={false}
              disabled={busy}
              aria-label="文件内容"
              value={content}
              onChange={(e) => C(e.target.value)}
            />
          </>
        ) : (
          <>
            <div className="toolrow">
              {tab === 2 && job && (
                <button disabled={busy} onClick={() => act("receipt")}>
                  交付差异
                </button>
              )}
              {(tab === 1
                ? ["node --test", "git status", "git log"]
                : ["git diff", "git status"]
              ).map((x) => (
                <button
                  key={x}
                  disabled={busy}
                  onClick={() => {
                    K(x);
                    act("terminal", x);
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
            <pre>
              {busy
                ? "运行中…"
                : output
                  ? output.split("\n").map((l, i) => (
                      <span
                        key={i}
                        style={{
                          color: l.startsWith("+")
                            ? "#239669"
                            : l.startsWith("-")
                              ? "var(--danger)"
                              : undefined,
                        }}
                      >
                        {l + "\n"}
                      </span>
                    ))
                  : "支持 Git 查询、Node 测试和脚本运行"}
            </pre>
            {tab === 1 && (
              <><label className="localMode"><input disabled={busy} type="checkbox" checked={host} onChange={e=>{H(e.target.checked);K("");O("")}}/>本机 PowerShell · 每条命令需确认</label>
              <form
                className="toolrow"
                onSubmit={(e) => {
                  e.preventDefault();
                  if(cmd.trim())act(host?"host":"terminal",cmd);
                }}
              >
                <input
                  placeholder={host?"在当前项目目录运行本机命令":"输入项目命令"} value={cmd}
                  onChange={(e) => K(e.target.value)}
                  aria-label="命令"
                />
                <button disabled={busy} className="primary">
                  <Play />
                  运行
                </button>
              </form></>
            )}
          </>
        )}
        <small>
          仅使用可信 Git
          仓库。群内以「修改当前项目」开头，源码与差异将发给协作成员。
        </small>
      </section>
    </div>
  );
}
