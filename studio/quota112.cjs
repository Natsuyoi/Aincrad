// One circuit per terminal; never replay a partial or cancelled reply.
exports.router=(now=Date.now)=>{
 let until=0
 return async (run,backup)=>{
  if(backup&&now()<until)return run(backup)
  const r=await run(null)
  if(!backup||!r.code||r.partial||r.cancelled||!/insufficient[_ ]balance|insufficient_quota|余额不足|额度不足|payment required/i.test(r.failure))return r
  until=now()+300000
  return run(backup)
 }
}