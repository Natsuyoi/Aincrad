const rl = require("node:readline").createInterface({ input: process.stdin });
const tools = ["cli_contract", "module_map", "test_inventory"].map(
  (name, i) => ({
    name,
    description: [
      "分析命令行参数和 README 验收示例",
      "定位模块、依赖与导出",
      "梳理已有回归测试覆盖",
    ][i],
    inputSchema: {
      type: "object",
      properties: {
        files: { type: "object", additionalProperties: { type: "string" } },
      },
      required: ["files"],
    },
  }),
);
let ready = false,
  started = false;
function call(name, { files }) {
  const entries = Object.entries(files);
  if (name === "cli_contract")
    return JSON.stringify({
      entry:
        files["cli.mjs"] ||
        entries.find(([, v]) => v.includes("process.argv"))?.[0],
      examples: files["README.md"]?.match(/^[$] node .+$/gm) || [],
    });
  if (name === "module_map")
    return entries
      .map(
        ([n, s]) =>
          n +
          ": " +
          (s.match(/^(?:import|export) [^\n]{1,110}/gm) || []).join(";"),
      )
      .join("\n");
  if (name === "test_inventory")
    return (
      entries
        .filter(([n]) => n.includes(".test."))
        .map(
          ([n, s]) =>
            n + ": " + (s.match(/(?:test|it)\(["'][^"']+/g) || []).join(";"),
        )
        .join("\n") || "未发现 .test. 测试文件"
    );
  throw Error();
}
rl.on("line", (line) => {
  let x;
  try {
    x = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = x;
  const send = (body) =>
    console.log(JSON.stringify({ jsonrpc: "2.0", id, ...body }));
  if (id == null) {
    if (method === "notifications/initialized") ready = started;
    return;
  }
  try {
    if (method === "initialize") {
      started = true;
      return send({
        result: {
          protocolVersion: "2025-06-18",
          serverInfo: { name: "aincrad-project", version: "0.8.0" },
          capabilities: { tools: {} },
        },
      });
    }
    if (method === "ping") return send({ result: {} });
    if (ready && method === "tools/list") return send({ result: { tools } });
    if (ready && method === "tools/call")
      return send({
        result: {
          content: [
            {
              type: "text",
              text: call(params.name, params.arguments).slice(0, 1300),
            },
          ],
        },
      });
    send({ error: { code: -32601, message: "Unavailable" } });
  } catch {
    send({ error: { code: -32602, message: "Invalid arguments" } });
  }
});
