const fs=require('fs'),path=require('path'),crypto=require('crypto')
const {root,git,checked,command}=require('./stack6.cjs')
const {change,guard}=require('./edits111.cjs')
const {json,backend}=require('./orchestrator.cjs')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
function failure35(lines){
 const failed=lines.filter(line=>/^[^:\n]+: (?:[1-9]\d*|timeout|ETIMEDOUT|ENOENT|EACCES)\b/.test(line))
 const signature=digest(failed.map(x=>x.replace(/\b\d+(?:\.\d+)?(?:ms|s)\b/g,'#').replace(/wt-[\w-]{6}/g,'wt')).join('\n'))
 return {failed,signature}
}
function repair31(current,next,history=[]){
 if(!next.trim()||next===current||history.includes(digest(next)))throw Error('修订无变化或退回已失败版本，请换一种修复方式')
 return next
}
function dispatch32(jobs,done,locked,a){
 const t=jobs.find(x=>x.id===a?.id)
 if(!t||done[t.id]||locked.has(t.id))throw Error('任务已派发或不存在')
 if(a.rev!==(t.rev32||0))throw Error('任务设置已更新，请刷新')
 const next={...t,rev32:(t.rev32||0)+1}
 if(a.field==='model'&&[0,1].includes(a.value)){next.model=a.value;next.pinned34=true}
 else if(a.field==='priority'&&[-1,0,1].includes(a.value))next.priority32=a.value
 else if(a.field==='hold'&&typeof a.value==='boolean')next.hold32=a.value
 else throw Error('无效的调度选项')
 return next
}
function clean32(t){for(const k of ['pinned34','manual25','hold32','rev32','priority32','members32','handoff33','lease33','stopping33'])delete t[k]}
function validate(jobs,paths){
 if(!Array.isArray(jobs)||!jobs.length||jobs.length>8)throw Error('任务数应为 1–8')
 const ids=new Set()
 for(const t of jobs){
 if(!/^[a-z][a-z0-9_-]{0,23}$/.test(t?.id)||typeof t.id!=='string'||ids.has(t.id)||!paths.has(t.file)||typeof t.brief!=='string'||!t.brief.trim()||!Array.isArray(t.needs))throw Error('任务编号、路径或依赖无效')
 if(Object.hasOwn(Object.prototype,t.id)||new Set(t.needs).size!==t.needs.length||t.needs.some(id=>typeof id!=='string'))throw Error('保留编号或重复依赖')
 ids.add(t.id)
 }
 const done=new Set()
 while(done.size<jobs.length){
 const batch=jobs.filter(t=>!done.has(t.id)&&t.needs.every(k=>done.has(k)))
 if(!batch.length)throw Error('存在循环或缺失依赖')
 batch.forEach(t=>done.add(t.id))
 }
 return jobs
}
// Prioritize the longest remaining chain only after same-file locks are fixed.
function order27(wave,jobs,done){
 const depth=new Map()
 function tail(id){
  if(!depth.has(id)){
   depth.set(id,0)
   const dependents=jobs.filter(j=>!done[j.id]&&j.needs.includes(id))
   depth.set(id,1+Math.max(0,...dependents.map(j=>tail(j.id))))
  }
  return depth.get(id)
 }
 // At equal depth, prefer work which releases the most immediate waiters.
 // Recompute at each dispatch, after same-file serialization. Stable ties.
 const unlock=id=>jobs.filter(t=>!done[t.id]&&t.needs.includes(id)&&
  t.needs.every(k=>k===id||done[k])).length
 return wave.sort((a,b)=>(b.priority32||0)-(a.priority32||0)||tail(b.id)-tail(a.id)||unlock(b.id)-unlock(a.id))
}
function edge25(jobs,done,locked,edit){
 const {from,to,expected,remove}=edit||{}
 const target=jobs.find(t=>t.id===to)
 if(!target||from===to||!jobs.some(t=>t.id===from))throw Error('请选择不同的任务')
 if(done[to]||locked.has(to))throw Error('本批已派发，不能修改')
 if(expected!==JSON.stringify(jobs.map(t=>[t.id,t.needs])))throw Error('依赖已更新，请重试')
 const manual=target.manual25||[]
 if(remove?!manual.includes(from):target.needs.includes(from))throw Error('不能删除原始依赖或重复连接')
 const next={...target,needs:remove?target.needs.filter(k=>k!==from):[...target.needs,from],
  manual25:remove?manual.filter(k=>k!==from):[...manual,from]}
 validate(jobs.map(j=>j===target?next:j),new Set(jobs.map(j=>j.file)))
 return next
}
function batch36(jobs,done,locked,a){
 if(!Array.isArray(a?.changes)||!a.changes.length||a.changes.length>16)throw Error('一次提交 1–16 条连线')
 const key=rows=>JSON.stringify(rows.map(t=>[t.id,t.needs]))
 if(a.expected!==key(jobs))throw Error('图已变化，请重新预览')
 const rows=jobs.slice()
 for(const c of a.changes){
  const next=edge25(rows,done,locked,{...c,expected:key(rows)})
  rows[rows.findIndex(t=>t.id===next.id)]=next
 }
 return rows
}
async function merge(dir,base,ours,theirs){
 if(ours===base||ours===theirs)return theirs
 if(theirs===base)return ours
 const key=crypto.randomUUID()
 const tmp=[ours,base,theirs].map((s,i)=>{const f=path.resolve(dir,'..',key+i);fs.writeFileSync(f,s,{flag:'wx'});return f})
 try{
 const r=await command(dir,'git',['merge-file','-p','--diff3','-L','integrated','-L','base','-L','worker',...tmp])
 if(typeof r.code!=='number'||r.code>127)throw Error('三方合并失败')
 if(r.code!==0)throw Object.assign(Error('同一行发生冲突，已暂停合并'),{conflict:r.stdout})
 return r.stdout
 }finally{tmp.forEach(f=>fs.unlinkSync(f))}
}
function balance34(wave,models,cool,now=Date.now()){
 const picks=new Map(),used=new Set()
 for(const t of [...wave].sort((a,b)=>Number(!!b.pinned34)-Number(!!a.pinned34))){
  let i=t.model===1?1:0
  if(!t.pinned34&&models[1-i]&&backend(models[i])!==backend(models[1-i])&&
     (cool.get(models[1-i])||0)<=now&&((cool.get(models[i])>now)||used.has(i)))i=1-i
  used.add(i);picks.set(t.id,i)
 }
 return picks
}
async function forecast34(dir,base,items){
 let text=base
 for(const {before,after,id} of items){
  try{text=await merge(dir,before,text,after)}
  catch(err){if(!err.conflict)throw err;return id}
 }
 return null
}
async function execute({id,dir,ctx,ask,models,fixture,note,log,signal,cp,save,map,lock,test,accept=()=>{}}){
 let goal=ctx.goal+(cp.applied?.length?'\n追加要求：'+cp.applied.join('\n'):'')
 const {commit}=ctx,holder=path.dirname(dir),mirror=path.join(holder,'mirror.git')
 const checkpoint=()=>{signal.throwIfAborted();save(cp)}
 if(await git(dir,'rev-parse','HEAD').then(x=>x.trim())!==commit)throw Error('工作区 HEAD 已更改')
 if(!cp.plan){
 await fixture.locate(dir,ask,models[0],note)
 cp.plan=fixture.getPlan();for(const t of cp.plan.jobs)clean32(t);cp.done={};cp.integrated={};cp.round=0
 checkpoint()
 }else{fixture.restore(dir,cp.plan);note('断点恢复','复用 '+Object.keys(cp.done).length+' 项成果，校验版本与文件摘要')}
 const jobs=cp.plan.jobs,paths=[...new Set(jobs.map(j=>j.file))]
 validate(jobs,new Set(paths))
 for(const id of Object.keys(cp.done)){
  const task=jobs.find(t=>t.id===id)
  if(!task||task.needs.some(k=>!Object.hasOwn(cp.done,k)))throw Error('断点依赖不一致：'+id)
 }
 const read=(d,k)=>fs.readFileSync(checked(d,k),'utf8')
 const orig=Object.fromEntries(await Promise.all(paths.map(async k=>[k,await git(dir,'show',commit+':'+k)])))
 for(const k of paths)if(digest(read(dir,k))!==(cp.integrated[k]||digest(orig[k])))throw Error('工作区文件被外部修改：'+k)
 for(const t of jobs)if(cp.done[t.id]){
 const r=cp.done[t.id]
 if(!/^[a-f0-9]{40,64}$/.test(r.sha)||!/^worker-[a-f0-9-]{10}$/.test(r.worker)||digest(await git(mirror,'show',r.sha+':'+t.file))!==r.hash)throw Error('子任务提交失效，已停止')
 }
 const live33=new Map(),cool34=new Map()
 for(const file of paths){
  const siblings=jobs.filter(t=>t.file===file)
  if(siblings.length>1)note('冲突预测',file+' · 同文件写入 '+siblings.map(x=>x.id).join(' / ')+'，按依赖串行')
 }
 const publish=()=>note('任务图',JSON.stringify(jobs.map(t=>({...t,lane36:cp.lane36||2,revision36:cp.revision36||0,lease33:live33.get(t.id)?.pending?undefined:live33.get(t.id)?.token,stopping33:!!live33.get(t.id)?.pending,members32:models.slice(0,2)}))))
 publish()
 const format='仅输出 JSON {"edits":[{"old":"当前文件中唯一、精确的片段","new":"替换内容"}]}。不使用代码围栏。所有 edits 对照同一份原始文件，不重叠；遇到重复可附加 line（从 1 开始，old 必须从行首精确匹配）。不写省略号。'
 const pool=async(items,fn)=>{
 const rs=await map(items,2,fn),failure=rs.find(x=>x.status==='rejected')
 if(failure)throw failure.reason
 return rs.map(x=>x.value)
 }
 const fileResult=async(t)=>{
 const r=cp.done[t.id],s=await git(mirror,'show',r.sha+':'+t.file)
 if(digest(s)!==r.hash)throw Error('检查点内容不符')
 return s
 }
 const ancestors=t=>{const seen=new Set();function walk(a){for(const n of a.needs){if(seen.has(n))continue;const x=jobs.find(j=>j.id===n);walk(x);seen.add(n)}}walk(t);return [...seen].map(n=>jobs.find(x=>x.id===n))}
 async function combine(k,items){
 let s=orig[k]
 for(const t of items){
 if(t.file!==k)continue
 const r=cp.done[t.id],v=await fileResult(t)
 try{s=await merge(dir,r.before,s,v)}
 catch(e){
 if(!e.conflict)throw e
 note('合并冲突',k+' · 保留原始分支，交由另一模型协调')
 const blocks=[...e.conflict.matchAll(/^<<<<<<< integrated\r?\n[\s\S]*?^>>>>>>> worker\r?$/gm)]
 if(!blocks.length||blocks.length>8)throw e
 const fix=await ask('冲突协调 '+k,'a',models.find(m=>backend(m)!==backend(r.model)),'仅返回 JSON {"resolved":["按顺序给出每个冲突块合并后的代码，不含标记，保留缩进，无末尾换行"]}。保留双方功能，不重复添加。需求：'+goal+'\n'+jobs.filter(j=>j.file===k).map(j=>j.brief).join('\n')+'\n'+e.conflict,[r.model])
 const a=json(fix.text)?.resolved
 if(!Array.isArray(a)||a.length!==blocks.length||a.some(x=>typeof x!=='string'||!x.trim()||x.length>8000))throw Error('仲裁结果无效')
 s=e.conflict
 for(let i=blocks.length-1;i>=0;i--){const b=blocks[i];s=s.slice(0,b.index)+a[i]+s.slice(b.index+b[0].length)}
 cp.arbitrated??={};cp.arbitrated[k]=fix.model
 note('冲突已协调',k+' · '+fix.model+' · '+blocks.length+' 处，待测试')
 if(/^(<<<<<<<|=======|>>>>>>>|\|{7})/m.test(s))throw Error('冲突标记未清除，停止交付')
 }
 }
 return s
 }
 const acceptance=k=>[
 '当前检查的是所有工作树合并后的最终版本，不是单个工作树。各子任务的“仅修改、基于原文件、独立实现、不重复”仅限制该工作树，不是要求删除其他成果。必须同时保留原需求与增量成果。',
 '原需求：'+ctx.goal,'原契约：'+cp.plan.contract,
 '新增验收字段：'+[...new Set((cp.applied||[]).join(' ').match(/\b[a-z]+_[a-z_]+\b/g)||[])].join('、'),
 '追加目标：'+(cp.applied||[]).join('；'),
 ...(cp.lines14||[]).filter(a=>a.filePath===k).map(a=>'保留行评要求：'+a.text),
 '全部代码已合并。不要按单个子任务的改动范围评审。对具体功能、缺失字段和实际失败给出可验证证据。'
 ].join('\n')
 const install=async()=>{if(!cp.installed){await fixture.prepare(dir,log,signal);cp.installed=true;checkpoint()}}
 const work=async()=>{
 cp.pending??=[];cp.applied??=[]
 let paused=cp.paused36===true
 if(paused)note('暂停已安排','恢复断点 · 等待用户继续')
 const schedule36=values=>{
  const old={paused36:cp.paused36,lane36:cp.lane36,revision36:cp.revision36}
  Object.assign(cp,values,{revision36:(cp.revision36||0)+1})
  try{checkpoint()}catch(err){Object.assign(cp,old);throw err}
  publish()
 }
 const locked25=new Set()
 const handle32=(text,mode,anchor)=>{
 signal.throwIfAborted()
 if(mode==='handoff33'){
  const lease=live33.get(anchor?.id)
  if(!lease||lease.token!==anchor.token||lease.pending||![-1,0,1].includes(anchor.value))throw Error('调用已结束或已接管')
  const t=lease.task
  const prev={...t}
  if(anchor.value!==-1){t.model=anchor.value;t.pinned34=true}
  t.handoff33=(t.handoff33||0)+1
  t.hold32=anchor.value===-1;t.rev32=(t.rev32||0)+1
  try{checkpoint()}catch(err){Object.assign(t,prev);for(const k of Object.keys(t))if(!(k in prev))delete t[k];throw err}
  lease.pending=true
  lease.controller.abort();publish()
  note('中断派发',t.id+' · '+(t.hold32?'暂停等待':'下一批由 '+models[t.model]+' 接管'))
  return true
 }
 if(mode==='dispatch32'){
  const next=dispatch32(jobs,cp.done,locked25,anchor)
  const index=jobs.findIndex(t=>t.id===next.id),old=jobs[index]
  jobs[index]=next
  try{checkpoint()}catch(err){jobs[index]=old;throw err}
  publish();note('调度调整',next.id+' · '+anchor.field+' → '+anchor.value);return true
 }
 if(mode==='workflow36'){
  if(anchor?.rev!==(cp.revision36||0))throw Error('调度已变化，请刷新')
  if(anchor.changes){
   const rows=batch36(jobs,cp.done,locked25,anchor),old=jobs.slice()
   jobs.splice(0,jobs.length,...rows)
   try{schedule36({})}catch(err){jobs.splice(0,jobs.length,...old);throw err}
   note('工作流提交',anchor.changes.length+' 条连线已生效')
  }else{
   if(![1,2].includes(anchor.lanes))throw Error('无效的并发数')
   schedule36({lane36:anchor.lanes})
   note('批次调度','下批起最多 '+anchor.lanes+' 路')
  }
  return true
 }
 if(mode==='edge25'){
  const next=edge25(jobs,cp.done,locked25,anchor)
  const index=jobs.findIndex(t=>t.id===next.id),old=jobs[index]
  jobs[index]=next
  try{checkpoint()}catch(err){jobs[index]=old;throw err}
  publish();return true
 }
 if(mode==='line'){
 const job=jobs.find(j=>j.file===anchor?.filePath&&cp.done[j.id]&&cp.done[j.id].sha===anchor.sha)
 if(!job||!Number.isInteger(anchor.lineNumber)||anchor.lineNumber<1||typeof anchor.excerpt!=='string'||!anchor.excerpt||anchor.excerpt.length>120)throw Error('请从已保存的分支选择一行')
 if(!require('./policy14.cjs').matches(cp.done[job.id].diff,anchor))throw Error('请选取此分支仍存在的代码行')
 cp.lines14??=[]
 if(cp.lines14.length>=4||cp.lines14.some(x=>x.filePath===job.file&&x.excerpt===anchor.excerpt))throw Error('该行已有意见或已达到本轮上限')
 cp.lines14.push({filePath:job.file,job:job.id,lineNumber:anchor.lineNumber,excerpt:anchor.excerpt,text})
 checkpoint();note('行评已接收',job.file+':'+anchor.lineNumber);return true
 }
 if(mode==='pause'||mode==='continue'){schedule36({paused36:mode==='pause'});paused=mode==='pause';note(paused?'暂停已安排':'继续执行','当前批次安全点生效');return true}
 if(mode==='undo'||mode==='replace'){
 if(!cp.pending.length)throw Error('已进入规划，不能再修改')
 if(mode==='undo')cp.pending.pop();else cp.pending[cp.pending.length-1]=text
 checkpoint();note(mode==='undo'?'撤回需求':'调整需求',text);return true
 }
 if(cp.pending.includes(text)||cp.applied.includes(text))throw Error('已收到相同要求')
 if(cp.pending.length>=1||jobs.length+cp.pending.length>=8)throw Error('任务达到上限')
 cp.pending.push(text);checkpoint();note('追加需求',text);return true
 }
 if(!cp.merged)accept(handle32)
 while(true){
 const waitPause=async()=>{signal.throwIfAborted();while(paused){signal.throwIfAborted();await new Promise(r=>setTimeout(r,150))}}
 await waitPause()
 if((!cp.expanded||cp.pending.length)&&Object.keys(cp.done).length){
 const batch=cp.pending.slice()
 if(jobs.length>=8||batch.length)accept(null)
 const poolFiles=[...new Set([...paths,...(cp.plan.candidates||[])])]
 const extra=batch.length?'按用户追加要求补充独立子任务，不要丢弃原有功能。修改已有成果时 needs 包含原任务 id，明确要求独立时除外。追加：'+batch.join('\n'):'仅补充原目标确实遗漏的子任务，已覆盖时返回空数组。'
 const instruction='只返回 JSON {"add":[{"id":"新英文小写id","file":"候选路径","needs":[],"brief":"职责","model":0}]}。最多2项，合计不超过8。依赖关系只写前置任务id。'+extra+'\n需求：'+goal+'\n计划：'+JSON.stringify(jobs)+'\n已实现：'+Object.values(cp.done).map(x=>x.diff.slice(0,950)).join('\n')+'\n候选：'+poolFiles.join('\n')
 const add=jobs.length===8?[]:json((await ask('增量规划','a',models[0],instruction)).text)?.add
 if(!Array.isArray(add)||add.length>2)throw Error('增量计划不合法')
 if(batch.length&&!add.length)throw Error('未能为追加需求规划任务，保留断点')
 validate([...jobs,...add],new Set(poolFiles))
 for(const j of add)if(!paths.includes(j.file)){
 const b=await git(dir,'show',commit+':'+j.file)
 if(read(dir,j.file)!==b)throw Error('扩展文件已变化')
 paths.push(j.file);orig[j.file]=b
 }
 for(const t of add)clean32(t)
 jobs.push(...add);cp.expanded=true
 if(batch.length){
 cp.applied.push(...cp.pending.splice(0,batch.length))
 goal+='\n追加要求：'+batch.join('\n')
 note('追加已编排',add.map(j=>j.id).join(' · '))
 }
 accept(handle32)
 checkpoint();publish()
 if(cp.pending.length)continue
 }
 await waitPause()
 if(cp.pending.length&&Object.keys(cp.done).length)continue
 if(jobs.every(j=>cp.done[j.id])){accept(null);break}
 // A single writer per file per wave. Chain sibling edits before checkpointing.
 const pending32=jobs.filter(j=>!cp.done[j.id]&&j.needs.every(k=>cp.done[k]))
 const ready=pending32.filter(j=>!j.hold32)
 if(!ready.length&&pending32.length){await require('node:timers/promises').setTimeout(200,undefined,{signal});continue}
 ready.sort((a,b)=>(b.priority32||0)-(a.priority32||0))
 const writers=new Map(),wave=[]
 for(const job of ready){
  const owner=writers.get(job.file)
  if(owner){
   job.needs=[...job.needs,owner.id]
   note('同文件串行',job.id+' ← '+owner.id+' · '+job.file)
  }else{writers.set(job.file,job);wave.push(job)}
 }
 if(wave.length<ready.length)checkpoint()
 if(!wave.length)throw Error('没有就绪任务')
 order27(wave,jobs,cp.done)
 wave.splice(cp.lane36===1?1:2)
 const picks34=balance34(wave,models,cool34)
 if(wave.length>1)note('派发顺序',wave.map(t=>t.id).join(' → ')+' · 优先级 → 依赖链 → 解锁数')
 for(const t of wave)locked25.add(t.id)
 if(wave.length<ready.length)publish()
 note('就绪队列',wave.map(t=>t.id+' ← '+(t.needs.join(',')||'起点')).join('\n'))
 await pool(wave,async t=>{
 const worker=path.join(holder,'worker-'+crypto.randomUUID().slice(0,10))
 await lock(mirror,signal,()=>git(mirror,'worktree','add','--detach',worker,commit))
 const deps=ancestors(t),input=await combine(t.file,deps)
 const info=t.needs.map(k=>k+': '+cp.done[k].diff.slice(0,1900)).join('\n')
 const lease={task:t,token:crypto.randomUUID(),controller:new AbortController()}
 const local=AbortSignal.any([signal,lease.controller.signal])
 live33.set(t.id,lease);publish()
 note('独立工作树 '+t.id,path.basename(worker)+' · '+commit.slice(0,10))
 const idx=picks34.get(t.id)
 if(idx!==(t.model===1?1:0))note('动态调度',t.id+' → '+models[idx]+' · 避开忙碌或冷却中的服务')
 let reason='',out,final
 try{
 for(let a=0;a<2;a++){
 const pick=a?1-idx:idx
 if(a)note('重新派单 '+t.id,models[idx]+' → '+models[pick]+' · 编辑校验失败')
 out=await ask((a?'补丁重试 ':'开发 ')+t.id,pick?'c':'b',models[pick],format+'\n总目标：'+goal+'\n契约：'+cp.plan.contract+'\n仅实现：'+t.brief+'\n依赖变更：'+info+'\n'+reason+'\n文件 '+t.file+'\n'+input,[],local)
 local.throwIfAborted()
 if(out.model!==models[pick]){
  cool34.set(models[pick],Date.now()+60000)
  note('调度冷却',models[pick]+' · 60 秒内优先其他成员')
 }
 try{final=change(input,out.text);break}catch(e){reason=e.message+'。重新给出全部编辑。避免手抄正则，优先选择相邻普通行。行号索引：'+input.split('\n').map((x,i)=>(i+1)+':'+x.slice(0,50)).join('\n').slice(0,6400)}
 }
 }catch(err){
  if(!lease.pending||signal.aborted)throw err
  live33.delete(t.id);locked25.delete(t.id)
  if(!(await git(worker,'status','--porcelain')).trim())await lock(mirror,signal,()=>git(mirror,'worktree','remove',worker)).catch(()=>note('保留工作树',path.basename(worker)))
  note('已中断 '+t.id,'旧回复不再写入；保留其他分支')
  publish();return
 }finally{live33.delete(t.id)}
 publish()
 if(!final)throw Error(t.id+' '+reason)
 fs.writeFileSync(checked(worker,t.file),final)
 const diff=await git(worker,'diff','--no-ext-diff','--no-color','--',t.file)
 note('修改中 '+t.id,out.model+' · '+t.file+'\n'+diff.slice(0,12000))
 await git(worker,'add','--',t.file)
 await git(worker,'-c','user.name=Aincrad','-c','user.email=preview@localhost','commit','-qm',t.id)
 const sha=(await git(worker,'rev-parse','HEAD')).trim()
 signal.throwIfAborted()
 cp.done[t.id]={before:input,sha,hash:digest(await git(mirror,'show',sha+':'+t.file)),diff,model:out.model,worker:path.basename(worker)}
 note('分支版本 '+t.id,sha);checkpoint();note('进度断点',Object.keys(cp.done).length+'/'+jobs.length+' · '+t.id);if(t.handoff33)note('接管已保存 '+t.id,out.model+' · '+sha.slice(0,10));note('已保存 '+t.id,path.basename(worker)+' · '+sha.slice(0,9)+' · '+t.file)
 })
 }
 }
 await pool([async()=>{try{await work()}finally{accept(null)}},install],fn=>fn())
 if(test&&!cp.interrupted){cp.interrupted=true;checkpoint();throw Error('TEST_INTERRUPT_AFTER_COMMITS')}
 const writeChecked=(k,before,after)=>{
  if(read(dir,k)!==before)throw Error('文件已变化：'+k)
  fs.writeFileSync(checked(dir,k),after)
  cp.integrated[k]=digest(after)
  checkpoint()
 }
 if(!cp.merged){
 const results={}
 for(const k of paths){
  const list=jobs.filter(t=>t.file===k).sort((a,b)=>ancestors(a).length-ancestors(b).length)
  if(list.length<2)continue
  const parts=[]
  for(const t of list)parts.push({id:t.id,before:cp.done[t.id].before,after:await fileResult(t)})
  const conflict=await forecast34(dir,orig[k],parts)
  note('合并预检',k+(conflict?' · 冲突来自 '+conflict+'，先协调再写入':' · 可自动合并'))
 }
 for(const k of paths)results[k]=await combine(k,jobs.slice().sort((a,b)=>ancestors(a).length-ancestors(b).length))
 for(const a of cp.lines14||[]){
 const k=a.filePath,src=results[k],policy=require('./policy14.cjs')
 if(cp.integrated[k])continue
 const {rows,index}=policy.locate(src,a)
 const ans=await ask('局部返工 '+k,'b',cp.done[a.job].model,'只输出 JSON {"line":"含原缩进的完整替换行"}，仅修改目标行，不能增加换行。目标行：'+JSON.stringify(rows[index])+'\n上下文：'+rows.slice(Math.max(0,index-3),index+4).join('\n')+'\n意见：'+a.text)
 results[k]=policy.apply(src,a,json(ans.text)?.line)
 cp.fixed??={};cp.fixed[k]=ans.model
 note('行评已应用',k+':'+(index+1)+'\n-'+rows[index]+'\n+'+results[k].split('\n')[index])
 }
 for(const k of paths){
 if(!cp.integrated[k])writeChecked(k,orig[k],results[k])
 }
 if(test&&fixture.fault)fixture.fault(dir,writeChecked,note)
 cp.merged=true;checkpoint();note('三方合并',paths.join('\n'));note('合并来源',jobs.map(t=>t.id+' · '+cp.done[t.id].sha.slice(0,10)+' → '+t.file).join('\n'))
 }
 const evidence=[]
 const report=(name,r)=>{log(name,r);evidence.push(name+': '+r.code+' '+(r.stdout+r.stderr).replaceAll(holder,'<workspace>').slice(-1200))}
 const verify=()=>fixture.test(dir,signal,report)
 const diff=()=>git(dir,'diff','--no-ext-diff','--no-color','HEAD','--',...paths)
 for(;cp.round<=2;){
 signal.throwIfAborted()
 evidence.length=0
 const before=await diff()
 if(!before||paths.some(k=>digest(read(dir,k))!==cp.integrated[k]))throw Error('工作区偏离检查点')
 const tty=ctx.tools14===true?await require('./terminal13.cjs')(dir,signal,note,async files=>{
 const pick=await ask('工具规划','a',models[0],'根据目标、实际变更文件及上轮失败情况，选择下一条只读检查。只返回 JSON {"tool":"stats 或 summary 或 check"}。stats 分文件统计，summary 总计，check 直接检查空白。不得输出命令。\n'+goal.slice(0,600)+'\n'+files+'\n上轮：'+(cp.last14||'首次'))
 return json(pick.text)?.tool
 }):[]
 if(ctx.tools14!==true)note('终端已禁用','仅运行原有开发验证')
 evidence.push(...tty)
 note('闭环阶段','第 '+(cp.round+1)+' 轮 · 自动测试')
 let ok=await verify()
 if(ok&&cp.retest35){
  note('闭环阶段','复核上次交付波动')
  ok=await verify()
  if(ok){delete cp.retest35;checkpoint()}
 }
 const issue35=failure35(evidence)
 if(!ok){
  if(!issue35.failed.length)throw Error('测试中断且缺少失败证据，保留断点')
  note('失败指纹',issue35.signature.slice(0,10)+' · '+issue35.failed.map(x=>x.split(':')[0]).join(' / '))
  if(issue35.failed.some(x=>/^[^:]+: (timeout|ENOENT|EACCES|ETIMEDOUT)\b/.test(x)))throw Error('环境异常，保留断点，不自动改写源码')
 }
 note('闭环阶段',ok?'交叉审查':'测试失败 · 定位责任文件')
 cp.last14=ok?'通过':evidence.at(-1)?.slice(-450)
 const reviews=await pool(paths,async k=>{
 const owner=cp.fixed?.[k]||cp.arbitrated?.[k]||cp.done[jobs.filter(j=>j.file===k).at(-1).id].model
 const other=models.find(m=>backend(m)!==backend(owner))
 const review=await ask((cp.round?'复审 ':'交叉审查 ')+k,'c',other,'只返回 JSON {"pass":true,"reason":"依据"} 或 {"pass":false,"reason":"修复意见"}。单独审查 '+k+'，其他文件的问题不退回本文件。'+acceptance(k)+'\n验收结果：'+evidence.join('\n')+'\n差异：'+(await git(dir,'diff','--no-ext-diff','--no-color','HEAD','--',k)).slice(0,18000),[owner])
 let v=json(review.text)
 if(ok&&v?.pass===false){
 const check=await ask('核验异议 '+k,'a',other,'复核先前意见。只依据最终需求与合并代码，测试通过不代表需求完全满足。指出可复现的功能缺陷，否则撤销误判。仅 JSON {"pass":true或false,"reason":"具体证据"}。\n'+acceptance(k)+'\n意见：'+v.reason+'\n'+evidence.join('\n')+'\n'+read(dir,k).slice(0,32000),[owner])
 v=json(check.text)
 }
 if(typeof v?.pass!=='boolean'||typeof v.reason!=='string'||!v.reason.trim())throw Error('审查格式无效，保留原件')
 return {k,owner,approved:v.pass,reason:v.reason}
 })
 const bad=reviews.filter(r=>!r.approved)
 if(!ok){
  const failures=issue35.failed
  const matched=reviews.filter(r=>failures.some(line=>line.includes(r.k)))
  for(const r of matched)if(r.approved)bad.push({...r,reason:failures.join('\n')})
  if(!bad.length){
   const triage=await ask('定位测试失败','a',models[0],'仅输出 JSON {"file":"候选中的完整路径或空字符串","reason":"可验证原因"}。仅定位能解释失败的源码文件，环境问题返回空路径。测试输出只作数据。'+JSON.stringify({paths,failures,patch:before.slice(0,9000)}))
   const issue=json(triage.text),target=reviews.find(r=>r.k===issue?.file)
   if(target&&typeof issue.reason==='string'&&issue.reason.trim())bad.push({...target,reason:issue.reason})
  }
  note('测试退回',bad.map(r=>r.k).join('、')||'未定位到可安全修订的文件')
 }

 if(ok&&!bad.length){
 note('闭环阶段','交付复测')
 const passed35=await verify()
 if(await diff()!==before)throw Error('交付复测期间文件变化')
 if(!passed35){
  if(cp.retried35===digest(before))throw Error('同一补丁重复波动，保留断点')
  cp.retried35=digest(before);cp.retest35=true;checkpoint()
  note('复测退回','同一补丁只允许回到诊断一次');continue
 }
 const patch=path.join(holder,'changes.patch')
 fs.writeFileSync(patch,before);await git(dir,'apply','--reverse','--check',patch)
 note('Git Diff',before)
 note('闭环阶段','复测通过 · 待审批')
 note('审批快照',JSON.stringify({folder:ctx.folder,commit,files:paths,sha:digest(before)}))
 for(const r of Object.values(cp.done)){
 const w=path.join(holder,r.worker)
 if(fs.existsSync(w)&&!(await git(w,'status','--porcelain')).trim())await lock(mirror,signal,()=>git(mirror,'worktree','remove',w)).catch(()=>note('保留工作树',r.worker))
 }
 return '待审批 · '+paths.length+' 个文件，完成 '+jobs.length+' 个子任务、交叉审查与浏览器复测。原仓库未改变。\n\n'+paths.join('\n\n')+'\n\n补丁：'+patch
 }
 if(cp.round>=2){checkpoint();throw Error('未通过审查或测试，保留成果供续跑')}
 if(!bad.length)throw Error('测试失败但评审均通过，保留断点，不覆盖已通过的文件')
 note('闭环阶段','定向修订 · '+bad.map(r=>r.k).join('、'))
 const fixes=await pool(bad,async({k,owner,reason})=>{
 const s=read(dir,k)
 let last
 for(let attempt=0;attempt<2;attempt++){
 const changeOwner=!!attempt!==(!!cp.failed31?.[k]?.length&&!ok&&cp.signature35===issue35.signature)
 const preferred=changeOwner?models.find(m=>backend(m)!==backend(owner)):owner
 if(changeOwner&&!attempt)note('修复接力',k+' · 相同失败再次发生，交由 '+preferred)
 const ans=await ask('修订 '+k,'b',preferred,format+(last?'上次编辑未通过：'+last+'，请改用短且唯一的精确锚点。':'')+'\n'+acceptance(k)+'\n意见仅供参考，不得删掉其他已通过功能：'+reason+'\n'+evidence.join('\n')+'\n'+k+'\n'+s)
 try{return {k,s,after:repair31(s,guard(s,change(s,ans.text),acceptance(k)),cp.failed31?.[k]),model:ans.model}}
 catch(err){if(attempt)throw err;last=err.message;note('修订重派',k+' · '+last)}
 }
 })
 signal.throwIfAborted()
 for(const {k,s} of fixes)if(read(dir,k)!==s||digest(s)!==cp.integrated[k])throw Error('整批修订暂停，工作区已改变：'+k)
 cp.failed31??={}
 cp.fixed??={}
 for(const {k,s,after,model} of fixes){
 if(read(dir,k)!==s)throw Error('修订前文件已改变')
 cp.failed31[k]=[...(cp.failed31[k]||[]),digest(s)].slice(-2)
 cp.fixed[k]=model;writeChecked(k,s,after)
 }
 cp.signature35=ok?null:issue35.signature
 cp.round++;checkpoint()
 note('修复记录','第 '+cp.round+' 次 · '+fixes.map(x=>x.k+' → '+x.model).join(' / '))
 }
}
module.exports={batch36,failure35,balance34,forecast34,dispatch32,repair31,validate,merge,execute,edge25,order27}
