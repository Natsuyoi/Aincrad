const {desktop}=require('./adapters.cjs')
const {backend,quota}=require('./orchestrator.cjs')
const api=()=>require(require('node:path').join(desktop,'providers.cjs'))
const {randomUUID}=require('node:crypto')
const protocols=['openai','anthropic','gemini','ollama']
function calendar(now){
 const d=new Date(now),y=d.getFullYear(),m=d.getMonth(),day=d.getDate()
 const start=+new Date(y,m,day),end=+new Date(y,m,day+1)
 return {start,end,windowMinutes:(end-start)/60000}
}
function defaults(model){
 const dev=/Codex|DeepSeek Harness|^API · /.test(model)
 return {auto:false,quality:model==='Codex'?95:dev?84:56,code:dev,tools:dev,cost:null,limit:0}
}
function classify(q,dev,tools){
 const code=dev||/代码|编程|函数|前端|后端|仓库|重构|修复|测试|接口|[Tt]ype[Ss]cript|\b(?:git|python|javascript|sql|api|bug|code)\b/i.test(q)
 const hard=dev||q.length>520||/架构|多步|跨文件|端到端|迁移|复杂|推理|审查|重构|并发|证明/.test(q)
 return {code,tools,level:hard?3:code||tools||q.length>110||/分析|比较|总结|对比/.test(q)?2:1}
}
function create({db,safeStorage,spent,refresh,models,clock=Date.now}){
 const all=(s,...args)=>db.prepare(s).all(...args),run=(s,...args)=>db.prepare(s).run(...args)
 db.exec(`CREATE TABLE IF NOT EXISTS providers20(id TEXT PRIMARY KEY,name TEXT UNIQUE,protocol TEXT,url TEXT,model TEXT,secret BLOB);
 CREATE TABLE IF NOT EXISTS policy20(name TEXT PRIMARY KEY,doc TEXT);
 CREATE TABLE IF NOT EXISTS meter20(day INTEGER,name TEXT,calls INTEGER,success INTEGER,amount INTEGER,unknown INTEGER,PRIMARY KEY(day,name));
 CREATE TABLE IF NOT EXISTS budget20(id INTEGER PRIMARY KEY,amount INTEGER);`)
 const limit=()=>all('SELECT amount FROM budget20 WHERE id=1')[0]?.amount||0
 const policy=m=>({...defaults(m),...JSON.parse(all('SELECT doc FROM policy20 WHERE name=?',m)[0]?.doc||'{}')})
 const sources=()=>all('SELECT id,name,protocol,url,model FROM providers20')
 function snapshot(){
  const now=clock(),cal=calendar(now)
  const rows=all('SELECT * FROM meter20 WHERE day=?',cal.start)
  const amount=rows.reduce((v,r)=>v+r.amount,0),cap=limit(),unknown=rows.reduce((v,r)=>v+r.unknown,0)
  const byName=new Map(rows.map(x=>[x.name,x]))
  const cold=new Map(all('SELECT * FROM cooldown').map(x=>[x.model,x.until]))
  const items=models().map(name=>{
   const p=policy(name),r=byName.get(name)||{calls:0,success:0,amount:0,unknown:0}
   const remaining=p.limit?Math.max(0,p.limit-r.calls):null
   const reset=spent([{windowMinutes:cal.windowMinutes,resetsAt:cal.end,usedPercent:p.limit?100*r.calls/p.limit:0}],now,now)
   const until=cold.get(name)||0
   const reason=reset?'今日次数用完':cap&&p.cost===null?'未设置成本':cap&&amount+p.cost>cap?'超出日预算':until>now?'冷却中':''
   return {...p,...r,name,remaining,reason,until}
  })
  return {items,amount,cap,unknown,reset:cal.end,sources:sources(),calls:rows.reduce((n,x)=>n+x.calls,0)}
 }
 function reserve(name){
  db.exec('BEGIN IMMEDIATE')
  try{
   const s=snapshot(),p=s.items.find(x=>x.name===name)
   if(!p)throw Error('无法连接')
   if(p.reason)throw Error('额度不足 · '+p.reason)
   const day=calendar(clock()).start
   run('INSERT INTO meter20 VALUES(?,?,1,0,?,?) ON CONFLICT(day,name) DO UPDATE SET calls=calls+1,amount=amount+excluded.amount,unknown=unknown+excluded.unknown',day,name,p.cost||0,+(p.cost===null))
   db.exec('COMMIT')
   return day
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function finish(day,name,error,aborted){
  if(day===undefined)return
  if(!error){
   run('UPDATE meter20 SET success=success+1 WHERE day=? AND name=?',day,name)
   run('DELETE FROM cooldown WHERE model=? AND until<=?',name,clock())
  }else if(!aborted&&(quota(error)||/无法连接|超时|HTTP (401|403|5\d\d)|认证失败|连接中断|未返回正文/.test(error.message))){
   const until=clock()+Math.max(quota(error)?300000:60000,error.retryMs||0)
   run('INSERT INTO cooldown VALUES(?,?) ON CONFLICT(model) DO UPDATE SET until=max(until,excluded.until)',name,until)
  }
 }
 function choose(q,{dev=false,tools=false,prefer='',member=''}={}){
  const task=classify(q,dev,tools)
  const eligible=snapshot().items.filter(p=>p.auto&&!p.reason&&(!task.code||p.code)&&(!tools||p.tools)&&(!dev||/^(Codex|DeepSeek Harness|API · )/.test(p.name)))
  const ceiling=Math.max(1,...eligible.map(p=>p.cost||0))
  const score=p=>{
   const price=p.cost===null ? .7 : p.cost/ceiling
   const room=p.remaining===null ? .55 : p.remaining/p.limit
   return p.quality*[0,.17,.56,1][task.level]-price*[0,50,24,8][task.level]+12*room+(p.name===prefer?4:0)
  }
  eligible.sort((a,b)=>score(b)-score(a))
  const seen=new Set(),order=[]
  for(const p of eligible){
   const configured=sources().find(x=>x.name===p.name)
   const key=configured?.protocol==='ollama'?backend(configured.model):backend(p.name)
   if(seen.has(key))continue
   seen.add(key);order.push(p.name)
   if(order.length===(dev?3:2))break
  }
  if(order.length<(dev?2:1))throw Error('可用模型不足，请检查自动路由、能力和日预算')
  const summary=order.map(name=>{
   const p=eligible.find(x=>x.name===name)
   return name+'（能力 '+p.quality+' · '+(p.cost===null?'成本未知':'¥'+p.cost/10000)+' · '+(p.remaining===null?'未限次':'余 '+p.remaining+' 次')+'）'
  }).join(' → ')
  return {order,text:['','简单','标准','复杂'][task.level]+(task.code?' · 代码':'')+(tools?' · 工具':'')+' / '+summary}
 }
 async function invoke(entry,messages,signal){
  const p=all('SELECT * FROM providers20 WHERE id=?',entry.id)[0]
  if(!p)throw Error('无法连接')
  let key=''
  if(p.secret)try{key=safeStorage.decryptString(Buffer.from(p.secret))}catch{throw Error('无法解密')}
  return api().request({url:p.url,kind:p.protocol,model:p.model},key,messages,signal)
 }
 function handle(v){
  const number=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  if(v.op==='policy'){
   if(!models().includes(v.name)||!number(v.limit,1000000)||!number(v.quality,100)||v.cost!==null&&!number(v.cost,100000000))throw Error('请检查能力、成本与次数')
   const {auto,code,tools,quality,cost,limit}=v
   run('INSERT OR REPLACE INTO policy20 VALUES(?,?)',v.name,JSON.stringify({auto:auto===true,code:code===true,tools:tools===true,quality,cost,limit}))
  }else if(v.op==='budget'&&number(v.cap,1000000000)){
   run('INSERT OR REPLACE INTO budget20 VALUES(1,?)',v.cap)
  }else if(v.op==='add'){
   if(!protocols.includes(v.protocol)||!/^[\w.-]{1,32}$/.test(v.alias)||!/^[\w.:/-]{1,110}$/.test(v.model)||v.model.includes('..')||v.key.length>4096)throw Error('请检查协议、别名与模型标识')
   const url=api().endpoint(v.url.trim())
   const name='API · '+v.alias
   if(all('SELECT id FROM tasks WHERE model=? LIMIT 1',name).length)throw Error('此别名已有会话，请另取别名以隔离历史')
   if(models().includes(name)||sources().some(x=>x.url===url&&x.model===v.model)||sources().length>=24)throw Error('重复模型或已达上限')
   if(v.key&&(!safeStorage.isEncryptionAvailable()||!url.startsWith('https://')))throw Error('密钥需要 HTTPS 和系统加密存储')
   run('INSERT INTO providers20 VALUES(?,?,?,?,?,?)',randomUUID(),name,v.protocol,url,v.model,v.key?safeStorage.encryptString(v.key):null)
  }else if(v.op==='remove'){
   const row=sources().find(x=>x.id===v.id)
   if(!row)throw Error('只能移除新增的连接')
   if(all('SELECT id FROM people17 WHERE model=?',row.name).length||all("SELECT id FROM tasks WHERE status IN ('ready','dispatched') OR id IN (SELECT task FROM resume8)").length)throw Error('请先解除成员绑定并处理未结任务')
   run('DELETE FROM providers20 WHERE id=?',v.id)
   run('DELETE FROM policy20 WHERE name=?',row.name)
  }else throw Error('无效设置')
  refresh()
 }
 return {snapshot,reserve,finish,choose,invoke,handle,sources}
}
module.exports={create,classify}
