const busy=s=>['排队','生成中'].includes(s)
export function frames(events){
 const old=[],fresh=[]
 events.forEach((e,index)=>{
  if(e.history21?.length){
   for(const h of e.history21)fresh.push({...h,index})
  }else{
   if(e.start&&e.end&&e.start<e.end)old.push({at:e.start,index,status:'生成中'})
   old.push({at:e.end||e.start,index,status:e.status||'记录'})
  }
 })
 // Untimed legacy worktree notes keep their original relative order.
 let last=0
 for(const f of old){f.order=f.at||last;if(!busy(f.status)&&events[f.index].start&&events[f.index].end)continue;last=f.order}
 old.sort((a,b)=>a.order-b.order)
 return [...old,...fresh.sort((a,b)=>a.seq-b.seq)]
}
export function atFrame(events,steps,pos){
 const visible=new Map()
 for(const f of steps.slice(0,pos+1)){
  const e=events[f.index]
  const live=busy(f.status)
  visible.set(f.index,{...e,key:f.index,seq21:f.seq,task:e.task||'成员回复',at:f.at,status:f.status,history21:undefined,
   start:f.status==='排队'?undefined:e.start,end:live?undefined:e.end,
   text:live?'':e.text,error:live?'':e.error})
 }
 return [...visible.values()]
}
export function jobsOf(events){
 const plan=events.findLast(e=>e.task==='任务图')
 if(plan){
  try{
   const jobs=JSON.parse(plan.text)
   if(!Array.isArray(jobs)||jobs.length>8||!jobs.every(j=>typeof j.id==='string'&&typeof j.file==='string'&&Array.isArray(j.needs)))return []
   return jobs.map(j=>{
    const matches=events.filter(e=>['开发 '+j.id,'补丁重试 '+j.id,'已保存 '+j.id,'修改中 '+j.id,'分支版本 '+j.id,'修订 '+j.file,'交叉审查 '+j.file,'复审 '+j.file,'核验异议 '+j.file].includes(e.task)||e.task==='测试退回'&&e.text?.includes(j.file))
    const last=matches.at(-1),worker=matches.findLast(e=>e.model&&e.model!=='Worktree')
    const saved=id=>events.some(e=>e.task==='已保存 '+id)
    let status=last?.status|| (j.needs.every(saved)?'就绪':'等待')
    if(last?.task==='测试退回')status='退回'
    else if(status==='完成'){
     if(/^(交叉审查|复审|核验异议) /.test(last.task)){
      try{status=JSON.parse(last.text).pass===true?'已通过':'待复核'}catch{status='待复核'}
     }else status=saved(j.id)?'已保存':'写入中'
    }
    return {...j,status,model:worker?.model,key:last?.key??plan.key}
   })
  }catch{return []}
 }
 if(events.some(e=>['Muse 交接复核','桌面操作 · 填入空白框','桌面操作 · 切换复选框','桌面操作 · 点击按钮','启动 Windows 远程桌面'].includes(e.text)&&e.task==='操作审批')){
  const results=[]
  for(const e of events){
   const id=e.task==='操作审批'?'授权':e.task
   const j={id,file:id==='授权'?'操作审批':id,needs:results.length&&id!=='授权'?[results.at(-1).id]:[],status:e.status,key:e.key,model:e.model}
   if(id==='授权')results[0]=j
   else results.push(j)
  }
  return results
 }
 const map=new Map()
 for(const e of events)if(e.taskId)map.set(e.taskId,{id:e.taskId,file:e.task,brief:e.task,needs:e.deps||[],status:e.status,key:e.key,model:e.model})
 return [...map.values()]
}
export function layout(jobs){
 const byId=new Map(),cols=[]
 for(let round=0;round<jobs.length;round++){
  const batch=jobs.filter(j=>!byId.has(j.id)&&j.needs.every(d=>byId.has(d)))
  if(!batch.length)break
  batch.forEach((j,r)=>byId.set(j.id,{...j,col:round,r}))
  cols.push(batch.length)
 }
 const height=Math.max(1,...cols)*90
 const nodes=[...byId.values()].map(j=>({...j,x:j.col*216+16,y:(height-cols[j.col]*90)/2+j.r*90+12}))
 return {nodes,width:Math.max(1,cols.length)*216,height}
}
export function crewOf(events){
 const group=events.find(e=>e.task==='Asuna 组队')
 if(group?.crew21)return group.crew21
 return (group?.text||'').split('、').map(s=>{
  const [who,model]=s.split(' / '),[name,skill]=who.split(' · ')
  return {name,skill,model}
 }).filter(x=>x.model)
}
export const phase=t=>/审批|已合入|导出|交付|交付|Git Diff/.test(t)?'交付':/审查|复审|修订|测试|补丁重试|exit |回归|异议/.test(t)?'验证':/开发 |任务图|队列|分支|修改中|已保存|合并|工作区|终端/.test(t)?'开发':'调度'
