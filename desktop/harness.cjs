const http = require("node:http"),
  { randomUUID } = require("node:crypto");
async function local(cli, p, messages, signal, checkpoint) {
  const id = randomUUID(),
    model = p.localReview ? p.model : process.env.AINCRAD_DSH_MODEL,
    content = messages.at(-1).content;
  let served = false;
  const server = http.createServer(async (req, res) => {
    try {
      if (
        req.method !== "POST" ||
        req.url !== "/v1/chat/completions" ||
        req.headers.authorization !== "Bearer " + id
      )
        return res.writeHead(403).end();
      let data = "";
      for await (const x of req) {
        data += x;
        if (data.length > 2000000) throw Error();
      }
      const payload = JSON.parse(data);
      if (
        payload.model !== model ||
        !JSON.stringify(payload.messages).includes(
          JSON.stringify(content.slice(0, 36)).slice(1, -1),
        )
      )
        throw Error();
      const task = checkpoint?.step.name === "测试";
      const body = {
        model,
        stream: false,
        think: false,
        messages: [{ role: "user", content }],
        options: { num_ctx: 8192, num_predict: 1050, temperature: 0.1 },
      };
      const review = p.localReview && checkpoint?.step.name === "审查";
      if (review) {
        const first = content.includes("首轮审查请");
        body.format = {
          type: "object",
          properties: {
            reason: { type: "string", minLength: 8, maxLength: 220 },
            decision: {
              type: "string",
              enum: first ? ["补测", "退回"] : ["通过", "退回"],
            },
          },
          required: ["reason", "decision"],
          additionalProperties: false,
        };
        if (first || checkpoint.auditInput) {
          body.format.properties.input = {
            type: "string",
            minLength: 1,
            maxLength: 48,
          };
          body.format.properties.expected = {
            type: "string",
            minLength: 1,
            maxLength: 48,
          };
          body.format.required.push("input", "expected");
          if (checkpoint.auditInput)
            body.format.properties.input = {
              type: "string",
              enum: [checkpoint.auditInput],
            };
        }
        body.messages[0].content +=
          "\n请以 JSON 输出，reason 写具体输入及预期结果或核验依据，decision 填" +
          (first
            ? "补测或退回，input 和 expected 分别写一个最小新例子的具体输入与预期输出"
            : "通过或退回") +
          "，理由限80字，输入示例最多3个数，不列长序列，不复述代码。";
        if (checkpoint.auditInput)
          body.messages[0].content +=
            "另需独立核算指定CLI单参数：" +
            JSON.stringify(checkpoint.auditInput) +
            "，input 只填此参数，expected 只填对应的标准输出，禁止填解释。";
      }
      if (task)
        body.format = {
          type: "array",
          minItems: 6,
          maxItems: 9,
          items: {
            type: "array",
            items: { type: "string" },
            minItems: 2,
            maxItems: 2,
          },
        };
      const r = await fetch("http://127.0.0.1:11434/api/chat", {
        redirect: "error",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.any([AbortSignal.timeout(140000), signal]),
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      const msg = { role: "assistant", content: result.message.content },
        created = Math.floor(Date.now() / 1000);
      if (review) {
        const obj = JSON.parse(msg.content);
        if (
          !["通过", "退回", "补测"].includes(obj.decision) ||
          typeof obj.reason !== "string" ||
          obj.reason.trim().length < 8
        )
          throw Error();
        checkpoint.step.claim = {
          input: obj.input,
          expected: obj.expected,
          decision: obj.decision,
        };
        msg.content =
          obj.decision +
          "：" +
          obj.reason +
          (obj.input && obj.expected
            ? " 输入：" + obj.input + "；预期：" + obj.expected
            : "");
      }
      const usage = {
        prompt_tokens: result.prompt_eval_count || 0,
        completion_tokens: result.eval_count || 0,
      };
      usage.total_tokens = usage.prompt_tokens + usage.completion_tokens;
      const meta = { model, id: "chatcmpl-" + randomUUID(), created };
      const packet = (delta, stop) =>
        "data: " +
        JSON.stringify({
          ...meta,
          object: "chat.completion.chunk",
          choices: [{ index: 0, delta, finish_reason: stop ? "stop" : null }],
          usage: stop ? usage : undefined,
        }) +
        "\n\n";
      served = true;
      if (payload.stream)
        res
          .writeHead(200, { "Content-Type": "text/event-stream" })
          .end(packet(msg, false) + packet({}, true) + "data: [DONE]\n\n");
      else
        res.writeHead(200, { "Content-Type": "application/json" }).end(
          JSON.stringify({
            ...meta,
            object: "chat.completion",
            choices: [{ index: 0, message: msg, finish_reason: "stop" }],
            usage,
          }),
        );
    } catch {
      res.writeHead(502).end();
    }
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  try {
    const text = await cli(p, messages, signal, {
      url: "http://127.0.0.1:" + server.address().port + "/v1",
      id,
      patch: p.localReview
        ? require("node:path").join(__dirname, "local-review.yml")
        : undefined,
    });
    if (!served) throw Error("暂不可用：本地服务未就绪");
    if (checkpoint)
      checkpoint.step.backend = "DeepSeek Harness / Ollama / " + model;
    return text;
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
module.exports = { local };
