"use strict";
const path=require("node:path"), fs=require("node:fs"), {execFile}=require("node:child_process");
function removeArchive(db,id){
 return db.atomic(()=>{
  const doc=db.state(),row=doc.threads.find(t=>t.id===id);
  if(!id||!row?.archived)throw Error("仅可删除已归档会话");
  const jobs=db.jobs(),linked=jobs.filter(j=>j.thread===id);
  const ids=new Set(linked.map(j=>j.id));
  if(linked.some(j=>!["已交付","已取消"].includes(j.status)))throw Error("请先完成或取消会话中的任务");
  if(jobs.some(j=>j.thread!==id&&Array.isArray(j.parents)&&j.parents.some(x=>ids.has(x)))||doc.threads.some(t=>t.id!==id&&t.messages.some(m=>ids.has(m.flow))))throw Error("其他会话仍在引用此记录，暂不能删除");
  doc.threads=doc.threads.filter(t=>t.id!==id);
  if(doc.thread===id)doc.thread="";
  for(const j of linked)db.deleteFlow(j.id);
  db.save(doc);return doc
 })
}
async function host(db,id,command,confirm){
 if(process.platform!=="win32")throw Error("当前仅支持 Windows PowerShell");
 if(typeof command!=="string"||!command.trim()||command.length>1000||/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(command))throw Error("请输入单行命令（最多 1000 字）");
 function project(){
  db.guard.allow("read","write","run");
  const folder=db.state().projects.find(p=>p.id===id)?.path;
  if(!folder||!path.isAbsolute(folder)||!fs.statSync(folder).isDirectory())throw Error("请先选择项目目录");
  return fs.realpathSync(folder);
 }
 const cwd=project();
 const answer=await confirm({type:"warning",title:"Aincrad · 本机操作",message:"允许以当前 Windows 用户身份执行这条命令？",detail:"工作目录："+cwd+"\n\n"+command+"\n\n此模式不受项目目录限制，可以修改其他文件和访问网络。仅运行你已核对的命令。",buttons:["取消","仅运行这一次"],defaultId:0,cancelId:0,noLink:true});
 if(answer.response!==1)return {text:"已取消，未执行。"};
 if(project()!==cwd)throw Error("项目已切换，请重试");
 const exe=path.join(process.env.SystemRoot,"System32","WindowsPowerShell","v1.0","powershell.exe");
 const script="[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); $ErrorActionPreference='Stop'; "+command+"\nif ($null -ne $LASTEXITCODE) {exit $LASTEXITCODE}";
 return new Promise(resolve=>execFile(exe,["-NoProfile","-NonInteractive","-Command",script],{cwd,timeout:90000,maxBuffer:512*1024,windowsHide:true,encoding:"utf8"},(err,out,stderr)=>resolve({text:"PS> "+command+"\n"+out+stderr+(err?.killed?"\n已停止：超时或输出超过限制":"")+"\nexit "+(err?err.code??1:0)})))
}
module.exports={removeArchive,host};
