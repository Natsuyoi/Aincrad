const http = require("node:http"),
  { randomUUID } = require("node:crypto");
async function local(cli, p, messages, signal, entry) {
  const id = randomUUID(),
    model = p.localReview ? p.model : process.env.AINCRAD_DSH_MODEL,
    content = messages.at(-1).content;
  let served = false, pending;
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
      pending??=invoke(entry,messages,signal)
      const msg={role:'assistant',content:await pending}
      if(!msg.content)throw Error()
      const usage={prompt_tokens:0,completion_tokens:0,total_tokens:0}
      const created=Math.floor(Date.now()/1000)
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
        ? require("node:path").join(desktop, "local-review.yml")
        : undefined,
    });
    if (!served) throw Error("暂不可用：本地服务未就绪");
    return text;
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
const {desktop,invoke}=require('./adapters.cjs')
module.exports=(p,entry,messages,signal)=>{
 if(entry?.p.kind!=='openai')throw Error('不可用')
 return local(require(require('path').join(desktop,'plugins.cjs')).cli,{...p,localReview:true,model:entry.p.model},messages,signal,entry)
}
