const fs = require("node:fs"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const escape = (x) =>
  x
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function checklist(text, id) {
  const parsed = JSON.parse(
    text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1),
  );
  const { title, items } = parsed;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    !Array.isArray(items) ||
    items.length < 3 ||
    items.length > 60 ||
    items.some((x) => typeof x !== "string" || !x.trim()) ||
    new Set(items).size !== items.length
  )
    throw Error("检查表结构未通过");
  return (
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';script-src \'unsafe-inline\';base-uri \'none\'"><title>' +
    escape(title) +
    "</title>" +
    `
<style>body{margin:6vh auto;padding:0 24px;max-width:760px;font:16px/1.7 system-ui;color:#232539;background:#f6f7fb}small{font-weight:700;letter-spacing:.15em;color:#6754af}h1{font-size:30px;line-height:1.3}label{display:flex;gap:14px;background:white;border:1px solid #e0e3ee;border-radius:13px;padding:14px;margin:10px 0;cursor:pointer;overflow-wrap:anywhere}input{width:19px;flex:none;accent-color:#6551bc}label:has(:checked){color:#667582;text-decoration:line-through;background:#eff8f5}progress{width:100%;accent-color:#6854bc}button{padding:10px 20px;border:0;border-radius:12px;margin:12px 12px 20px 0;background:#5544aa;color:white;cursor:pointer}@media print{button{display:none}body{background:white;margin:0}label{break-inside:avoid}}</style>
<small>AINCRAD / CHECKLIST</small><h1>${escape(title)}</h1><output></output><progress max="${items.length}"></progress>
${items.map((x) => '<label><input type="checkbox">' + escape(x) + "</label>").join("")}
<button id="print">打印</button><button id="reset">重置</button><span id="warn"></span>
<script>
const boxes=Array.from(document.querySelectorAll('input')),key='aincrad-${id}';
function update(){const data=boxes.map(b=>b.checked),n=data.filter(Boolean).length;document.querySelector('output').value=n+' / '+boxes.length;document.querySelector('progress').value=n;try{localStorage.setItem(key,JSON.stringify(data))}catch{document.querySelector('#warn').textContent='浏览器禁止本地保存'}}
try{const old=JSON.parse(localStorage.getItem(key)||'[]');boxes.forEach((b,i)=>b.checked=!!old[i])}catch{}
document.onchange=update;document.querySelector('#print').onclick=()=>window.print();document.querySelector('#reset').onclick=()=>{if(confirm('清空所有勾选？')){boxes.forEach(b=>b.checked=false);update()}};update()
</script></html>`
  );
}
function deliver(j) {
  const text = j.steps.at(-1).text;
  const html = j.format === "checklist";
  const content = html ? checklist(text, j.id) : text;
  const file = path.join(
    j.folder,
    "Aincrad-" + j.id + (html ? ".html" : ".md"),
  );
  try {
    fs.writeFileSync(file, content, { flag: "wx" });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  if (fs.readFileSync(file, "utf8") !== content)
    throw Error("目标文件不同，未覆盖");
  return {
    file,
    bytes: Buffer.byteLength(content),
    sha256: createHash("sha256").update(content).digest("hex"),
  };
}
module.exports = { checklist, deliver };
