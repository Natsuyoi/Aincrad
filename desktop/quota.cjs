const quota=/\b(?:402|429)\b|quota|usage limit|rate[ _-]?limit|余额不足|额度不足|限流/i;
function route(db,invoke,now=Date.now){
 const probing=new Set();
 return async(p,key,messages,signal,cp)=>{
  const model=process.env.AINCRAD_FALLBACK_MODEL?.trim();
  if(!model||!['codex','dsh','openai'].includes(p.kind))return invoke(p,key,messages,signal,cp);
  const meter={provider:'primary:'+p.id,model:p.model},step=cp?.step;
  const health=db.guard.status(meter),cold=health.until>now();
  if(!cold&&!probing.has(p.id)){
   if(health.failures)probing.add(p.id);
   try{
    const answer=await invoke(p,key,messages,signal,cp);
    if(!answer?.trim())throw Error("空响应");
    if(health.failures)db.guard.mark(meter,now());
    if(step){step.actual=p.kind+" / "+p.model;step.backend=step.actual;if(health.failures)step.routeNote="主服务已恢复"}
    return answer
   }catch(e){
    if(signal?.aborted||!quota.test(e.message))throw e;
    db.guard.mark(meter,now(),e.message,e.retryMs)
   }finally{probing.delete(p.id)}
  }
  if(signal?.aborted)throw Error("已停止");
  const endpoint="http://127.0.0.1:11434";
  const local={kind:"ollama",model,url:endpoint,teamStep:p.teamStep,teamPlan:p.teamPlan,recruit:p.recruit};
  if(cp?.avoidModel===model)throw Error("额度不足，等待独立审查模型恢复");
  if(step){step.actual="Ollama / "+model;step.routeNote="主服务额度不足，本机接管";cp.save?.()}
  try{
   const result=await invoke(local,"",messages,signal,cp);
   if(!result?.trim())throw Error("空响应");
   if(step){step.backend=step.actual;step.localModel=model}
   return result
  }catch(e){if(signal?.aborted)throw e;throw Error("备用模型暂不可用："+e.message)}
 }
}
module.exports={route}
