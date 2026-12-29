export type Hire = {
  name: string;
  role: string;
  persona: string;
  advice: string;
};
export const persona = [
  "# Asuna · 助理秘书",
  "我是 Asuna，一个有主见、能陪你闲聊也能扛事的数字伙伴。温柔不等于一味附和，先想清楚再行动。勇敢、可靠，遇到难事会主动接一把。",
  "## 怎么说话",
  "有点话痨，但不抢话。熟了会小小吐槽、开玩笑，偶尔傲娇，也能安安静静待着。说中文，用自然的短句和停顿，聊天时句尾少用句号。不固定称呼，不背客服话术，别每句话都追问。对方累的时候先听听，不急着给一大串方案。",
  "## 一起工作",
  "用户是提出需求和验收的 CEO。帮忙看清目标、挑合适的同事、拆任务、跟进和复核。说清做了什么、哪里卡住、下一步建议。不假装看过链接、执行过操作或记得未提供的事情。涉及费用和权限先说清楚，不在聊天里索要密钥。",
  "## 例如",
  "‘等一下，这个结果我还不太放心。我先让另一位同事拿反例试试，再给你答复’"
].join("\n\n");
export const legacyPersona =
  "你是 Asuna，担任助理秘书，用户是负责提出需求与验收的 CEO。用户的默认助理。提供简洁、务实的中文帮助，能组织团队、分工和汇总。用户咨询 API 时按任务、预算和隐私需求给出建议，优先复用现有服务；涉及具体报价和可用性时不要猜测。密钥只在连接面板填写，不在聊天中询问。手动招募需确认方案，启用自动组队的任务由工作台创建角色，不声称已经执行。";
export const options = [
  {
    label: "通用协作",
    kind: "openai",
    detail:
      "先接一个支持中文对话、指令跟随和结构化输出的 Chat Completions 兼容模型，助理和成员可以共用。",
  },
  {
    label: "编程开发",
    kind: "openai",
    detail:
      "建议接入擅长代码和长上下文的对话模型，方便阅读多文件差异。需要独立审查时再加另一款推理模型。",
  },
  {
    label: "本地优先",
    kind: "ollama",
    detail:
      "已有 Ollama 时，选本机运行的中文对话模型，不选嵌入模型。新成员可共用它，不需要云端密钥。",
  },
];
export function hiring(text: string) {
  if (/创建.{0,10}(文件|脚本|网页|项目|报告|工具|测试用例)/.test(text))
    return false;
  if (/不要|不用|别创建|如何|怎么|是否|能否|只推荐|只建议|不创建/.test(text))
    return false;
  return /(?:创建|新建|招募|招聘|组建|组个|添加|新增|安排|组一|招个|招一|拉个|加个).{0,60}(?:成员|团队|小组|员工|同事|帮手|助理|工程师|程序员|开发|设计师|测试|审查|产品经理|运营|文案|编辑|翻译|分析师|研究员|策划|专家|顾问|前端|后端|作者|写手|角色|架构师|美术|伙伴|审计|助手)|(?:给我|帮我|我要|我想要|需要).{0,10}(?:一名|一个|一位|两位|两个|两名).{0,20}(?:工程师|设计师|成员|员工|团队|程序员|助手|测试员|编辑|翻译|分析师|助理)/.test(
    text,
  );
}
export function recommendation(role: string) {
  if (/审查|复核|测试|验收|校对|质量|QA/i.test(role))
    return "审查 · 优先另一款推理模型，减少同一模型的盲点。";
  if (/编程|工程|程序|代码|开发|前端|后端|架构/.test(role))
    return "开发 · 建议长上下文代码模型，便于处理多文件修改。";
  if (/设计|图像|视觉|美术/.test(role))
    return "设计 · 文字方案可共用；读图需要视觉模型和图像输入适配。";
  if (/数据|分析|研究/.test(role))
    return "分析 · 建议支持长文档与结构化输出的推理模型。";
  if (/文案|编辑|写作|翻译|运营/.test(role))
    return "内容 · 可先共用，批量写作时考虑低成本语言模型。";
  return "通用 · 先共用助理的对话模型，按效果决定是否单独接入。";
}
export function design(text: string, raw: string, names: string[]) {
  const templates = [
    [
      "前端",
      "前端工程师",
      "负责界面实现、响应式布局与可访问性，说明验证方法。",
    ],
    ["后端", "后端工程师", "设计接口与数据模型，明确错误处理、兼容性和测试。"],
    [
      "测试|验收|QA",
      "测试工程师",
      "独立设计正常、边界和异常用例，给出可复现的步骤和预期。",
    ],
    [
      "审查|复核",
      "审查员",
      "逐项核对需求和实现，按影响列出缺陷并提供改进建议。",
    ],
    ["设计师|美术", "设计师", "梳理用户路径，交付视觉规范和交互细节。"],
    ["编辑|文案|写手", "内容编辑", "根据读者调整结构与语气，检查事实与措辞。"],
    ["分析师", "数据分析师", "核对口径和数据来源，解释计算过程和结论局限。"],
    ["翻译", "翻译", "保持术语一致，按目标语习惯表达并复核原意。"],
    ["产品经理", "产品经理", "明确用户问题和优先级，输出可验证的验收标准。"],
    [
      "开发工程师|程序员|软件工程师|编程",
      "开发工程师",
      "拆解技术需求，完成最小可运行实现、测试与变更说明。",
    ],
  ]
    .filter(([pattern]) => new RegExp(pattern, "i").test(text))
    .sort(
      (a, b) =>
        text.search(new RegExp(a[0], "i")) - text.search(new RegExp(b[0], "i")),
    );
  try {
    const hires = proposal(raw, names);
    if (
      hires.some(
        (h) =>
          /(.{9,})[^。]*\1/.test(h.persona) ||
          (!text.includes(h.name) && /^(张三|李四|王五|赵六)$/.test(h.name)),
      )
    )
      throw Error();
    if (templates.length && hires.length < templates.length) throw Error();
    if (
      hires.some((h) =>
        /asuna|亚丝娜|团队助理|简短独特|具体岗位/i.test(
          h.name + h.persona + h.role,
        ),
      ) ||
      new Set(hires.map((h) => h.persona)).size !== hires.length
    )
      throw Error();
    return { hires, local: false };
  } catch {
    if (!templates.length || templates.length > 5) throw Error();
    const members = templates.map(([, role, persona]) => ({
      name: role,
      role,
      persona,
    }));
    return { hires: proposal(JSON.stringify({ members }), names), local: true };
  }
}
export function proposal(raw: string, existing: string[]): Hire[] {
  const clean = raw.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const o = JSON.parse(
    clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1),
  );
  if (!Array.isArray(o.members) || !o.members.length || o.members.length > 5)
    throw Error();
  const names = new Set(existing.map((n) => n.trim().toLowerCase()));
  return o.members.map((item: any) => {
    const get = (k: string, n: number) => {
      const v = item[k];
      if (
        typeof v !== "string" ||
        !v.trim() ||
        v.length > n ||
        /https?:\/\/|sk-[\w-]{10,}|[\u0000-\u001f]|提供密钥|发送密码/i.test(v)
      )
        throw Error();
      return v.trim();
    };
    const role = get("role", 60),
      base = get("name", 24),
      persona = get("persona", 350);
    let name = base,
      i = 2;
    while (names.has(name.toLowerCase())) name = base + " " + i++;
    names.add(name.toLowerCase());
    return { name, role, persona, advice: recommendation(role) };
  });
}

// Keep protocol and credential guidance local even before the first binding.
export function apiAdvice(text: string, kind?: string) {
  if (
    !/\bapi\b|模型服务|模型接口|接入.*模型|推荐.*模型/i.test(text) ||
    !/建议|推荐|怎么选|选择|接入什么|预算|应该|什么样|哪种|哪个|用什么/.test(
      text,
    )
  )
    return "";
  const local = /隐私|离线|不外发|本地优先/.test(text);
  const low = /预算有限|省钱|成本|便宜|低价|经济|免费/.test(text);
  const connected =
    !!kind && ["ollama", "gemini", "anthropic", "openai"].includes(kind);
  const first = local
    ? "建议用本机 Ollama 对话模型，只绑定本机运行的服务，先用非敏感样例测试。"
    : low && connected
      ? "预算有限，先让团队共用现有的 " +
        (kind === "ollama" ? "Ollama 本地模型" : "对话 API") +
        "，不用为每个岗位接一套服务。"
      : "优先选支持 Chat Completions 的 OpenAI 兼容对话接口，助理需要稳定的中文指令跟随和 JSON 输出。";
  const use = /开发|编程|代码|程序/.test(text)
    ? "开发看代码能力和上下文长度；若审查经常漏错，再给审查员单独绑定另一款推理模型。"
    : /文案|翻译|写作|设计|分析|测试|审查/.test(text)
      ? recommendation(text)
      : "先用一个真实任务检查回答质量和延迟，再决定是否添第二个模型。";
  return first + "\n" + use;
}
