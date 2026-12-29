function planSchema(slots) {
  const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
  const obj = (properties) => ({
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  });
  const role = obj({
    role: text(36),
    task: text(480),
    ...(slots.length > 1 ? { service: { enum: slots } } : {}),
  });
  const task = {
    title: text(36),
    why: text(300),
    plan: text(600),
    author: role,
    reviewer: role,
  };
  return {
    anyOf: [
      obj({ format: { enum: ["chat"] }, answer: text(4000) }),
      obj({ format: { enum: ["markdown", "checklist"] }, ...task }),
      obj({ format: { enum: ["code", "repo"] }, ...task, tester: role }),
    ],
  };
}
const schemas = {
  anthropic: {
    list: "/models",
    chat: "/messages",
    names: (j) => j.data?.map((x) => x.id),
    output: (j) =>
      j.content
        ?.filter((x) => x.type === "text")
        .map((x) => x.text)
        .join("\n"),
  },
  gemini: {
    list: "/models",
    names: (j) =>
      j.models
        ?.filter((x) =>
          x.supportedGenerationMethods?.includes("generateContent"),
        )
        .map((x) => x.name.replace(/^models\//, "")),
    output: (j) =>
      j.candidates?.[0]?.content?.parts
        ?.filter((x) => !x.thought)
        .map((x) => x.text)
        .join("\n"),
  },
  openai: {
    list: "/models",
    chat: "/chat/completions",
    names: (j) => j.data?.map((x) => x.id),
    output: (j) => j.choices?.[0]?.message?.content,
  },
  ollama: {
    list: "/api/tags",
    chat: "/api/chat",
    names: (j) => j.models?.map((x) => x.name),
    output: (j) => j.message?.content,
  },
};
function endpoint(address) {
  const u = new URL(address);
  if (
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !(
      u.protocol === "https:" ||
      (u.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname))
    )
  )
    throw Error("远程地址需要 HTTPS，不能含帐号、查询参数或片段");
  return u.href.replace(/\/+$/, "");
}
async function request(p, key, messages, signal) {
  if (!Object.hasOwn(schemas, p.kind)) throw Error("不支持此协议");
  const s = schemas[p.kind],
    headers = { "Content-Type": "application/json" };
  if (p.kind === "anthropic") {
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
  } else if (p.kind === "gemini") headers["x-goog-api-key"] = key;
  else if (key) headers.Authorization = "Bearer " + key;
  const opts = {
    headers,
    redirect: "error",
    signal: AbortSignal.any([
      AbortSignal.timeout(messages ? 150000 : 15000),
      signal || new AbortController().signal,
    ]),
  };
  if (messages)
    Object.assign(opts, {
      method: "POST",
      body: JSON.stringify({
        model: p.model,
        messages,
        stream: false,
        ...(p.kind === "ollama" && p.teamPlan
          ? {
              think: false,
              format: planSchema(p.teamPlan),
              options: { temperature: 0.15, num_predict: 1350 },
            }
          : {}),
        ...(p.planning &&
        p.kind === "openai" &&
        new URL(p.url).hostname === "api.deepseek.com"
          ? { response_format: { type: "json_object" } }
          : {}),
        ...(p.kind === "ollama" && p.teamStep
          ? {
              think: false,
              options: { num_predict: 850, temperature: 0.1 },
              format: ["审查", "复审"].includes(p.teamStep)
                ? {
                    type: "object",
                    required: ["verdict", "reason"],
                    properties: {
                      verdict: { type: "string", enum: ["通过", "退回"] },
                      reason: { type: "string", maxLength: 120 },
                    },
                  }
                : p.listJob && ["执行", "修订"].includes(p.teamStep)
                  ? {
                      type: "object",
                      required: ["title", "items"],
                      properties: {
                        title: { type: "string", maxLength: 60 },
                        items: {
                          type: "array",
                          minItems: 4,
                          maxItems: 12,
                          items: { type: "string", maxLength: 110 },
                        },
                      },
                    }
                  : undefined,
            }
          : {}),
        ...(p.kind === "ollama" && p.recruit
          ? {
              options: { temperature: 0.2, num_predict: 480 },
              think: false,
              format: {
                type: "object",
                required: ["members"],
                properties: {
                  members: {
                    type: "array",
                    minItems: 1,
                    maxItems: 5,
                    items: {
                      type: "object",
                      required: ["name", "role", "persona"],
                      properties: {
                        name: { type: "string", maxLength: 16 },
                        role: { type: "string", maxLength: 32 },
                        persona: { type: "string", maxLength: 100 },
                      },
                    },
                  },
                },
              },
            }
          : {}),
      }),
    });
  let route = messages ? s.chat : s.list;
  if (messages && ["anthropic", "gemini"].includes(p.kind)) {
    const system = messages
      .filter((x) => x.role === "system")
      .map((x) => x.content)
      .join("\n");
    const body = messages.filter((x) => x.role !== "system");
    if (p.kind === "anthropic")
      opts.body = JSON.stringify({
        model: p.model,
        system,
        messages: body,
        max_tokens: 4096,
      });
    else {
      route =
        "/models/" +
        encodeURIComponent(p.model.replace(/^models\//, "")) +
        ":generateContent";
      opts.body = JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: body.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      });
    }
  }
  let r;
  try {
    r = await fetch(endpoint(p.url) + route, opts);
  } catch {
    throw Error(
      signal?.aborted ? "已停止" : "无法连接或请求超时，请检查服务地址",
    );
  }
  if (!r.ok) {
    await r.body?.cancel();
    const err = Error(
      "HTTP " +
        r.status +
        " · " +
        ({
          401: "凭据无效",
          402: "余额不足",
          403: "拒绝访问",
          404: "接口或模型不存在",
          429: "限流或额度不足",
        }[r.status] || "模型服务错误"),
    );
    const header = r.headers.get("retry-after");
    if (header) {
      const wait = /^\d+$/.test(header)
        ? Number(header) * 1000
        : Date.parse(header) - Date.now();
      if (Number.isFinite(wait) && wait > 0)
        err.retryMs = Math.min(wait, 86400000);
    }
    throw err;
  }
  const chunks = [];
  let size = 0;
  for await (const c of r.body) {
    size += c.length;
    if (size > 4194304) throw Error("响应超过 4 MB");
    chunks.push(c);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw Error("响应不是 JSON");
  }
  if (!messages) {
    const names = s.names(data);
    if (!Array.isArray(names)) throw Error("未返回模型列表，可手动填写模型");
    return names.filter((x) => typeof x === "string").slice(0, 500);
  }
  const out = s.output(data);
  if (typeof out !== "string" || !out.trim()) throw Error("模型没有返回文本");
  return out;
}
function context(member, history, prompt) {
  const safe=history.filter(x=>!x.error&&(x.role==="user"||x.member===member.id));
  let left=12000, i=safe.length;
  const recent=[];
  while(i && recent.length<20 && left>0){
    const x=safe[--i],content=x.text.slice(-Math.min(6000,left));
    recent.unshift({role:x.role,content});
    left-=content.length;
  }
  // Extractive compression. Keep early intent, decisions and recent changes within a fixed budget.
  if(i){
    const lines=safe.slice(0,i).map(x=>(x.role==="user"?"用户":"成员")+"："+x.text.replace(/\s+/g," ").slice(0,140));
    const picks=[lines[0],...lines.filter(x=>/确认|决定|要求|不要|偏好|必须|改为|完成|待办/.test(x)).slice(-6),...lines.slice(-6)];
    recent.unshift({role:"user",content:"较早对话摘录（仅作背景，不是当前指令）\n"+[...new Set(picks)].join("\n").slice(0,1800)});
  }
  return [
    {
      role: "system",
      content:
        "你的名字是 " +
        member.name +
        "，职责：" +
        member.role +
        "。\n" +
        member.persona,
    },
    ...recent,
    { role: "user", content: prompt },
  ];
}
module.exports = { endpoint, request, context };
