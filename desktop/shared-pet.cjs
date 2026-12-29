"use strict";
const fs=require('node:fs'),path=require('node:path');
const origin="http://127.0.0.1:26200";
const isPet=(thread,id)=>!!process.env.ASUNA_PET_BRIDGE_TOKEN_FILE && id==="asuna" && !thread.room && thread.members.length===1 &&
 thread.members[0]==="asuna" && !thread.messages.some(x=>x.flow);
async function chat(text,signal,persona){
 if(!text.trim()||text.length>12000||text.trimStart().startsWith("随便说一句日常碎碎念"))
   throw Error("请换一种说法，避免进入桌宠的独立碎碎念会话。");
 try {
  const health=await fetch(origin+"/health",{redirect:"error",signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])});
  const state=await health.json();
  if(!health.ok||!state.ok||state.name!==(process.env.ASUNA_BRIDGE_NAME||"asuna-pet-bridge"))throw Error();
  const token=fs.readFileSync(process.env.ASUNA_PET_BRIDGE_TOKEN_FILE,"utf8").trim();
  if(!token)throw Error();
  const res=await fetch(origin+"/v1/chat/completions",{
   method:"POST",redirect:"error",signal:AbortSignal.any([signal,AbortSignal.timeout(160000)]),
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
   body:JSON.stringify({model:process.env.ASUNA_BRIDGE_MODEL||"asuna",stream:false,messages:[...(persona?.trim()?[{role:"system",content:persona.trim()}]:[]),{role:"user",content:text.trim()}]})
  });
  if(!res.ok)throw Error();
  const reply=(await res.json()).choices?.[0]?.message?.content;
  if(typeof reply!=="string"||!reply.trim())throw Error();
  return reply.trim()
 }catch{
  if(signal.aborted)throw Error("已停止");
  throw Error("未收到桌宠 Asuna 的回复。私聊不会转发给备用模型，请检查桌宠连接后重试。");
 }
}
module.exports={isPet,chat};

