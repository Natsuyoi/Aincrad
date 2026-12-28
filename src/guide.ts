import type { Doc, Member, Thread } from "./domain";
export const budgets = ["仅本地", "低成本", "质量优先"];
export function recommend(task: string, preference = 1) {
  const dev =
    /编程|程序|代码|开发|工程|技术|脚本|软件|重构|修复|测试|项目|发布|审查|分析|研究|推理/i.test(
      task,
    );
  const offline =
    /离线|本地优先|不能外发|不出网|不外传|不联网|仅本地|隐私|零预算|不花钱|免费|(?:^|[^\d.])0\s*元/.test(
      task,
    );
  const budget = offline
    ? 0
    : /低成本|省钱|便宜|预算有限|经济/.test(task)
      ? 1
      : /质量优先|预算充足|效果优先/.test(task)
        ? 2
        : preference;
  if (!budget)
    return {
      budget,
      kind: "ollama",
      name: "Ollama",
      url: "http://127.0.0.1:11434",
      model: "qwen3:8b",
      why: "不产生云端 API 费。需先安装本地模型，也可在连接时选择已安装的对话模型。",
    };
  const pro = budget === 2 && dev;
  return {
    budget,
    kind: "openai",
    name: "DeepSeek",
    url: "https://api.deepseek.com",
    model: pro ? "deepseek-v4-pro" : "deepseek-flash",
    why: pro
      ? "适合多步分析、代码与复核。多轮调用成本高于 Flash，按实际用量计费。"
      : dev
        ? "先用 Flash 拆解与验证需求，复杂任务再考虑升级。按用量计费。"
        : "适合文案、整理和日常协作。一个密钥即可组队，按用量计费。",
  };
}
export function planFor(task: string) {
  const coding = /编程|修改当前|代码|程序|脚本|工具|网页|开发|修复|重构/.test(
    task,
  );
  const qa = /检查表|清单|验收|发布/.test(task);
  const analysis = /调研|研究|分析|数据/.test(task);
  const roles = coding
    ? [
        ["开发工程师", "编写最小实现，遵守接口，处理边界和错误。"],
        ["测试工程师", "独立设计正常、边界与异常测试，不改代码。"],
        ["代码审查员", "复核实现、回归风险与测试证据，发现缺陷要给出反例。"],
      ]
    : qa
      ? [
          [
            "验收策划",
            "把目标拆成可操作、可逐项勾选的验收动作，清楚描述预期。",
          ],
          ["质量审查员", "独立检查遗漏、重复及不可验证项，指出具体问题。"],
        ]
      : analysis
        ? [
            ["研究分析师", "分清数据、假设和结论，不编造来源。"],
            ["事实复核员", "检查数据依据、计算与局限，不接受虚构证据。"],
          ]
        : [
            ["内容编辑", "依据目标和受众组织完整可交付文稿。"],
            ["审校员", "独立核对要求、事实与表达，指出具体修订位置。"],
          ];
  return {
    title: coding ? "开发组" : qa ? "验收组" : analysis ? "研究组" : "创作组",
    roles,
  };
}
export function isJob(text: string) {
  return (
    !/^(不要|别|如何|怎么|能否|是否|只问|咨询|解释)|[?？]$/.test(text.trim()) &&
    /^(请|请你|请帮我|帮我|给我|麻烦|为我|我要|帮忙|请为我|请给我|帮我做一个)?(修改当前|改造当前|修改项目代码|在当前项目中修改|撰写|写一|制作|做一|生成|输出|交付|开发|编写|设计|整理|组队完成|自动组队|组织团队)/.test(
      text.trim(),
    )
  );
}
export function buildTeam(
  doc: Doc,
  lead: Member,
  task: string,
  id: () => string,
  project: string,
  mission?: import("./domain").Mission,
) {
  const plan = mission || planFor(task),
    roster = [...doc.members];
  const ids = [lead.id];
  for (const [i, [role, persona]] of plan.roles.entries()) {
    const link = mission?.connections?.[i];
    const provider = link?.id || lead.provider,
      model = provider === lead.provider ? lead.model : link?.model || "";
    let m = roster.find(
      (x) =>
        x.autoRole === role &&
        x.provider === provider &&
        !!x.routed === (provider !== lead.provider) &&
        x.model === model &&
        x.role === role &&
        x.persona === persona,
    );
    if (!m) {
      let name = role,
        k = 2;
      while (roster.some((x) => x.name === name)) name = role + " " + k++;
      m = {
        id: id(),
        name,
        role,
        autoRole: role,
        persona,
        model,
        provider,
        routed: provider !== lead.provider,
        avatar: "",
        color: ["#177e79", "#b05835", "#4569af"][i],
      };
      roster.push(m);
    }
    ids.push(m.id);
  }
  const thread: Thread = {
    id: id(),
    room: true,
    autoTeam: true,
    mission: mission
      ? {
          ...mission,
          author: ids[1],
          reviewer: ids[ids.length - 1],
          tester: ids.length === 4 ? ids[2] : undefined,
        }
      : undefined,
    manager: lead.id,
    title: plan.title + " · " + task.slice(0, 20),
    members: ids,
    project,
    messages: [],
  };
  return { members: roster, thread };
}
