const {context}=require("./providers.cjs");

// Only read the service already bound by the user. Do not transmit histories or credentials in the prompt.
async function recruit(db,agent,{role,service}) {
  const lead=db.state().members.find(m=>m.id==="asuna");
  if(!lead || typeof role!=="string" || !role.trim() || role.length>40) throw Error("请先选择岗位");
  if(!db.list().some(x=>x.id===service))throw Error("请先接入模型服务");
  const {p,key}=db.get(service);
  const prompt="作为团队助理，为以下岗位写一个独立的、有生活感的同事。参考你的交流方式，不复制你的身份、称呼或私人信息。只返回 JSON 对象，name 是简短姓名，persona 是 100 至 500 字的 Markdown 文档，含性格、说话习惯、工作方式、一句对话示例。岗位："+role;
  const options=db.list().filter(x=>x.id===service||x.shared);
  const hints=options.map((x,index)=>({index,kind:x.kind,model:x.model,skill:x.skill||""}));
  const reply=await agent({...p,model:service===lead.provider&&lead.model||p.model},key,
    context(lead,[],prompt+"\n按岗位与模型能力为新成员选择服务。用 JSON 字段 serviceIndex 返回索引，可选："+JSON.stringify(hints)),AbortSignal.timeout(90000));
  let draft;
  try {draft=JSON.parse(reply.slice(reply.indexOf("{"),reply.lastIndexOf("}")+1));}catch{}
  if(typeof draft?.name!=="string"||!draft.name.trim()||typeof draft.persona!=="string"||draft.persona.trim().length<40)
    throw Error("没有收到完整的人设文档，请重新生成或手动编写。");
  return {name:draft.name.trim().slice(0,32),persona:draft.persona.trim().slice(0,6000),
    provider:Number.isInteger(draft.serviceIndex)?options[draft.serviceIndex]?.id||service:service};
}
function transfer(db,before,after){
  const pool=before?.vault||[];
  for(const m of after.members){
    if(!m.inherit || before?.members.some(x=>x.id===m.id))continue;
    if(!pool.some(a=>a.id===m.inherit)||after.vault?.some(a=>a.id===m.inherit)||before.members.some(a=>a.id===m.inherit))
      throw Error("这份记忆已接入其他成员");
    for(const table of ["notes","note_flags"])
      db.prepare("UPDATE "+table+" SET owner=? WHERE scope='person' AND owner=?").run(m.id,m.inherit);
  }
}
module.exports={recruit,transfer};
