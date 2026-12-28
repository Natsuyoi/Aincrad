const { context, endpoint } = require("./providers.cjs");
const { invoke } = require("./plugins.cjs");
const routes = require("./routes.cjs");
function parse(raw, options) {
  const body = String(raw)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
  const first = body.indexOf("{"),
    last = body.lastIndexOf("}");
  let p;
  try {
    if (first < 0 || last <= first) throw Error();
    p = JSON.parse(body.slice(first, last + 1));
  } catch {
    throw Error("模型没有返回完整的 JSON 计划");
  }
  if (p && typeof p === "object" && !p.format && p.mission?.format)
    p = p.mission;
  if (typeof p?.format !== "string") throw Error("缺少交付类型");
  if (typeof p.format === "string") p.format = p.format.toLowerCase().trim();
  const str = (x, n, field = "计划") => {
    if (typeof x !== "string" || !x.trim() || x.length > n)
      throw Error(field + "缺失或过长");
    return x.trim();
  };
  if (p.format === "chat")
    return { format: "chat", answer: str(p.answer, 4000) };
  if (!["repo", "code", "checklist", "markdown"].includes(p.format))
    throw Error("不支持的交付类型");
  const needs = ["repo", "code"].includes(p.format)
    ? ["author", "tester", "reviewer"]
    : ["author", "reviewer"];
  const roles = needs.map((key) => {
    const x = p[key] ?? p.roles?.[key],
      label = { author: "执行", tester: "测试", reviewer: "审查" }[key];
    if (!x || typeof x !== "object") throw Error("缺少" + label + "岗位");
    return [
      str(x.role ?? x.name, 36, label + "岗位名"),
      str(x.task ?? x.responsibility, 480, label + "职责"),
    ];
  });
  if (
    new Set(
      roles.map((r) => r[0].normalize("NFKC").toLowerCase().replace(/\s/g, "")),
    ).size !== roles.length ||
    roles.some((r) => /^asuna$|[\r\n@]/i.test(r[0]))
  )
    throw Error("岗位重名或与 Asuna 冲突");
  return {
    title: str(p.title, 36, "团队名"),
    format: p.format,
    roles,
    ...(options
      ? { connections: needs.map((k) => routes.choose(options, p[k].service)) }
      : {}),
    why: str(p.why, 300, "分工理由"),
    plan: str(p.plan, 600, "验收条件"),
  };
}
async function organize(db, { goal, member, id, thread }, jobs, call = invoke) {
  const doc = db.state(),
    m = doc.members.find((x) => x.id === member);
  if (
    m?.id !== "asuna" ||
    !m.provider ||
    typeof goal !== "string" ||
    !goal.trim() ||
    goal.length > 4000 ||
    jobs.has(id)
  )
    throw Error("请检查需求与助理连接");
  const { p, key } = db.get(m.provider);
  if (!routes.enabled.has(p.kind)) throw Error("此连接不支持调度");
  const options = routes.pool(db, m, p);
  const t = doc.threads.find((x) => x.id === thread);
  const history =
    !doc.personal &&
    t &&
    !t.room &&
    t.members.length === 1 &&
    t.members[0] === member
      ? t.messages.slice(-4).map((x) => ({
          role: x.role,
          member: x.member,
          text: x.text.slice(0, 800),
        }))
      : [];
  const prompt =
    '此轮你是 Asuna，自主判断是聊天还是明确委托。只返回一个 JSON 对象。咨询、问题、意图不清、不支持的操作请直接用 {"format":"chat","answer":"回答或澄清问题"}，不假称已执行。明确委托则自行根据业务难点设计团队，不要套通用职位名。format 为 repo（修改已有 Node.js 多文件仓库）、code（新建单输入 JS 网页工具）、checklist（交互清单）或 markdown（文档）。返回 title 团队名、why 分工理由、plan 可验证验收条件，均为短字符串；author、reviewer 各是 {"role":"本任务特有的专业角色名","task":"该成员具体职责、输入输出和风险"}，代码任务另需 tester 对象。角色名不能相同，审查必须独立。不可指定路径或权限。用户消息：' +
    JSON.stringify(goal) +
    routes.instructions(options);
  let reason = "",
    origin = "";
  const repository =
    /^(请|帮我|请帮我)?(修改当前项目|修改当前仓库|改造当前项目|在当前项目中修改|修改项目代码)/.test(
      goal.trim(),
    );
  const tries = doc.personal && repository ? 3 : 2;
  const required = repository
    ? '\n用户已明确委托修改现有仓库，format 必须是 repo。返回结构：{"format":"repo","title":"小组名称","why":"分工依据","plan":"可测试的要求","author":{"role":"具体开发岗位","task":"职责"},"tester":{"role":"具体验收岗位","task":"职责"},"reviewer":{"role":"具体复核岗位","task":"职责"}}。三个岗位须各不相同。'
    : "";
  const diagnostics = [];
  const c = new AbortController();
  jobs.set(id, c);
  try {
    for (let i = 0; i < tries; i++) {
      const raw = await call(
        {
          ...p,
          model: m.model || p.model,
          planning: true,
          replan: i >= 2,
          onOrigin: (x) => {
            origin = x;
          },
          teamPlan: options.map((o) => o.slot),
        },
        key,
        context(
          m,
          history,
          prompt +
            required +
            (i
              ? "\n上次计划未通过校验：" +
                reason +
                "。重建单个 JSON，必须包含 format、title、why、plan；author 与 reviewer 须是不同岗位的对象，各自包含 role、task。代码任务另需 tester。连接只用已授权编号，或省略 service。不要解释。"
              : ""),
        ),
        c.signal,
      );
      if (c.signal.aborted) throw Error("已取消");
      try {
        const plan = parse(raw, options);
        if (repository && plan.format !== "repo")
          throw Error("当前项目变更须按 repo 拆分开发、验收和审查");
        if (origin) plan.plannedBy = origin;
        if (diagnostics.length) plan.repairs = diagnostics;
        return plan;
      } catch (e) {
        reason = e.message;
        diagnostics.push({ source: origin || p.kind, reason });
        if (i === tries - 1) throw Error("未创建团队：" + reason + "。");
      }
    }
  } finally {
    jobs.delete(id);
  }
}
async function balance(p, key) {
  if (
    p.kind !== "openai" ||
    !/^https:\/\/api\.deepseek\.com(\/v1)?$/.test(endpoint(p.url))
  )
    return;
  if (!key) throw Error("请填写 DeepSeek API Key");
  const r = await fetch("https://api.deepseek.com/user/balance", {
    headers: { Authorization: "Bearer " + key },
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("DeepSeek 余额检查失败 HTTP " + r.status);
  if ((await r.json()).is_available !== true)
    throw Error("DeepSeek 余额不足 · 密钥有效，请补充余额后重试，需求已保留。");
}
module.exports = { parse, organize, balance };
