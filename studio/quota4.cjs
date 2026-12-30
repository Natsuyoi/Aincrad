const {app}=require('electron'),fs=require('fs'),path=require('path')
const {router}=require('./orchestrator.cjs'),adapter=require('./adapters.cjs')
app.setPath('userData',path.join(__dirname,'evidence','test-alpha4'))
app.whenReady().then(async()=>{
 const r=router(),services=adapter.discover(),sig=AbortSignal.timeout(100000)
 const log=(...a)=>fs.appendFileSync('evidence/quota4.log',JSON.stringify(a)+'\n')
 const target=['DeepSeek Harness','DSH · Ollama']
 const result=await r.route(target,async m=>{
 try{const t=await adapter.invoke(services.get(m),[{role:'user',content:'连接测试：28 加 43 等于几？只输出数字，不调用工具。'}],sig)
 log(m,t.trim()==='71'?'PASS 71':'unmatched')
 return t}catch(e){log(m,adapter.clean(e));throw e}
 },sig)
 log('actual route',result.model,'cooling',[...r.store.keys()])
 app.exit(result.text==='71'?0:1)
}).catch(e=>{console.error(adapter.clean(e));app.exit(1)})
