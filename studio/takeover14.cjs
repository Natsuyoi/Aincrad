// Only replay model inference. Shell, Git and install operations are never retried here.
const {backend}=require('./orchestrator.cjs')
const transient=e=>/进程失败|启动失败|空回复|连接中断|超时|无法连接|HTTP (?:429|50[0234])|ECONNRESET|ETIMEDOUT/.test(e.message)
const auth=e=>/认证失败|未登录|无权访问|HTTP 40[13]/.test(e.message)
async function takeover({router,models,backup,preferred,exclude,signal,request,log,delay=1500}){
 const pool=[...new Set([...models,backup].filter(Boolean))]
 const order=[...new Set([preferred,backup,...pool])].filter(m=>pool.includes(m)&&!exclude.some(x=>backend(x)===backend(m)))
 const failed=new Set()
 let last
 for(let round=0;round<2;round++){
 for(const m of order){
 signal.throwIfAborted()
 if(failed.has(m))continue
 try{
 const result=await router.route([m],request,signal,exclude)
 if(m!==preferred||round)log(round?'恢复执行':'自动接管',preferred+' → '+m)
 return result
 }catch(e){
 signal.throwIfAborted()
 if(/已授权的可用服务不足/.test(e.message)){failed.add(m);continue}
 if(!auth(e)&&!transient(e))throw e
 if(auth(e))failed.add(m)
 last=e
 log('服务异常',m+' · '+(auth(e)?'认证不可用':'调用中断'))
 }
 }
 if(round||!last||order.every(m=>failed.has(m)))break
 await require('node:timers/promises').setTimeout(delay,null,{signal})
 }
 throw last||Error('已授权的可用服务不足，未降低独立审查要求')
}
module.exports={takeover}
