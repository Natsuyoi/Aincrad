const fs=require('fs'),p=require('path'),{spawn}=require('child_process')
const stack=require('./stack6.cjs'),{json}=require('./orchestrator.cjs')
async function prepare(folder,goal){
 const commit=(await stack.git(folder,'rev-parse','HEAD')).trim()
 return {stack:true,auto:true,goal,commit,folder,files:[]}
}
function driver(ctx,Inventory,test){
 let plan,dir
 function pw(){
 for(const base of [__dirname,p.join(ctx.folder,'scripts'),ctx.folder,p.resolve(__dirname,'../../scripts')]){
 try{return require.resolve('playwright-core',{paths:[base]})}catch{}
 }
 throw Error('未找到 Playwright Core')
 }
 async function locate(work,ask,model,note){
 dir=work
 const listing=await require('util').promisify(require('child_process').execFile)('git',['ls-files','-z'],{cwd:dir,env:stack.env,windowsHide:true,timeout:15000,maxBuffer:16000000})
 const paths=listing.stdout.split('\0').filter(Boolean)
 const budget=new Inventory(64000000),index=[],sources=new Map()
 let bytes=0
 const terms=[...new Set(ctx.goal.slice(0,3000).match(/[a-zA-Z_]{3,}|[\u4e00-\u9fa5]{2}/g)||[])]
 const words=[...new Set([...terms,...ctx.goal.slice(0,3000).toLowerCase().matchAll(/(?=([\u4e00-\u9fa5]{2}))/g)].map(x=>typeof x==='string'?x.toLowerCase():x[1]))].slice(0,100)
 const important=new Set()
 if(paths.length>3000){
 const keys=[...new Set(ctx.goal.slice(0,3000).match(/[a-zA-Z_][\w]{4,48}|[\u4e00-\u9fa5]{3,8}/g)||[])].slice(0,10)
 if(keys.length){
 const m=await stack.command(dir,'git',['grep','--threads=2','-I','-l','-z','-F',...keys.flatMap(k=>['-e',k]),'--','*.ts','*.tsx','*.vue','*.js','*.py','*.css'],undefined,12000)
 if(!m.code)for(const k of m.stdout.split('\0'))important.add(k)
 }
 }
 const rank=k=>words.reduce((n,w)=>n+Number(k.includes(w)),0)
 const order=paths.map(k=>[k,rank(k.toLowerCase())+Number(important.has(k))*8]).sort((a,b)=>b[1]-a[1])
 let seen=0,checked=0
 for(const [k,bias] of order){
 if(++seen%32===0)await new Promise(r=>setImmediate(r))
 if(bytes>=31900000||checked>=1600)break
 budget.record(k)
 if(!stack.eligible(k)||!/\.(py|tsx?|jsx?|vue|mjs|css)$/.test(k)||/(^|\/)(migrations|generated|vendor|node_modules|dist)\//i.test(k)||/security|credentials|settings|secrets|password|\.config\./i.test(k))continue
 checked++
 let file
 try{file=stack.checked(dir,k)}catch{continue}
 const size=fs.statSync(file).size
 if(size>90000||bytes+size>32000000)continue
 const text=fs.readFileSync(file,'utf8')
 if(/BEGIN .*PRIVATE KEY|sk-[\w-]{15}|(?:api[_-]?key|password|secret|token)\s*[:=]\s*['"][^'"]{6}/i.test(text))continue
 bytes+=size
 const lower=text.toLowerCase(),hits=words.filter(w=>lower.includes(w))
 const defs=[...text.matchAll(/(?:def |function |class |@(?:app|router)\.(?:post|get)\(")([\w/{}-]+)/g)].map(m=>m[1]).slice(0,9)
 const labels=[...text.matchAll(/(?:button\(["']|button\(\/|>|\s{3,})([\u4e00-\u9fa5]{3,10})/g)].map(m=>m[1]).slice(0,10)
 index.push({k,score:hits.length+3*bias,line:[k,defs.join(','),hits.join(','),labels.join(',')].join(' ').slice(0,200)})
 if(size<60000&&!/(^|\/)(tests?|scripts|__tests__)\//.test(k))sources.set(k,text)
 }
 index.sort((a,b)=>b.score-a.score)
 const refs=new Set()
 for(const x of index.slice(0,12)){
 const text=sources.get(x.k)||''
 for(const m of text.matchAll(/(?:from\s+|import\s*(?:\(\s*)?)['"]?([./\w-]+)/g)){
 const ref=m[1].replace(/\.(css|tsx?|jsx?)$/,'').split(/[./]/).pop()
 if(ref?.length>3)refs.add(ref.toLowerCase())
 }
 }
 for(const x of index)if(refs.has(p.parse(x.k).name.toLowerCase()))x.score+=2
 index.sort((a,b)=>b.score-a.score)
 const candidates=index.filter(x=>sources.has(x.k)).slice(0,64).map(x=>x.k)
 note('仓库索引',paths.length+' 条 Git 记录 · 读取候选 '+checked+' 项 · '+index.length+' 个源码摘要 · '+bytes+' 字节')
 const q='只返回 JSON {"jobs":[{"id":"api","file":"实际相对路径","needs":[],"brief":"该文件具体职责","model":0}],"contract":"具体字段、文案及样式类约定","api":"app.main:app","buttons":["从首页依次点击的按钮名"],"expect":"最终可见的具体短文本","reason":"依据"}。从源码索引自主选文件。拆成 2 至 6 个任务，id 小写字母，needs 仅含依赖的任务 id，不能循环。跨文件任务可添加 parts 数组，每项含 file、brief、model，自动拆成并行前置任务，主任务收尾；合计最多8项，不要重复列出。每个任务负责一个文件，若两个子任务同一文件须有依赖。契约明确的前后端并行，样式任务依赖界面以匹配类名。model 0 负责后端，1 负责前端。要求徽标时独立修改对应 css。不要修改测试。buttons 只负责初始导航至结果，不要包含导出、筛选。可选 steps 为看到 expect 之后的复杂验收数组 [{op,name,value}]，最多 12 项，op 取 click、fill、check、uncheck、expect、mobile、download；name 为确切控件名，fill 与 download 需提供 value（输入值或下载正文预期子串）。buttons 不超过5个，仅非破坏性操作，参考 smoke 测试；api 为 FastAPI 入口。需求：'+ctx.goal+'\n'+index.map(x=>x.line).join('\n').slice(0,16000)
 const raw=await ask('仓库定位','a',model,q)
 plan=json(raw.text)
 expand34(plan,sources)
 plan.files=[...new Set(plan.jobs.map(j=>j.file))]
 if(!/^[\w.]+:\w+$/.test(plan.api)||!Array.isArray(plan.buttons)||plan.buttons.length>5||!plan.buttons.every(b=>typeof b==='string'&&b.trim()&&b.length<45&&!/删除|发布|付款|注销|购买|delete|publish|pay/i.test(b))||typeof plan.expect!=='string'||!plan.expect.trim())throw Error('浏览器验收计划无效')
 ctx.files.push(...plan.files)
 note('选定文件',ctx.files.join('\n')+'\n'+String(plan.reason||''))
 plan={candidates,steps:require("./steps8.cjs").validate(plan.steps||[]),jobs:plan.jobs,contract:plan.contract,buttons:plan.buttons,api:plan.api,expect:plan.expect,playwright:pw(),folio:test}
 fs.writeFileSync(p.resolve(dir,'../plan.json'),JSON.stringify(plan))
 }
 async function browser(signal,log){
 signal.throwIfAborted()
 const config=p.resolve(dir,'../plan.json')
 const r=await new Promise(resolve=>{
 const child=spawn('node',[p.join(__dirname,'browser7.cjs'),dir,config],{cwd:dir,env:stack.env,windowsHide:true,stdio:['ignore','pipe','pipe','ipc']})
 let last='',result
 const append=b=>last=(last+b).slice(-1000)
 child.stdout.on('data',append);child.stderr.on('data',append)
 child.on('message',m=>{if(typeof m?.code==='number')result=m})
 const stop=()=>{if(child.connected)child.send('stop',()=>{});const t=setTimeout(()=>child.kill(),7000);t.unref()}
 const timer=setTimeout(stop,require('./out/guard7.cjs').browserWaitRequestTimeoutMs(105000))
 signal.addEventListener('abort',stop,{once:true})
 child.once('error',e=>{result={code:1,text:e.message}})
 child.once('close',()=>{clearTimeout(timer);signal.removeEventListener('abort',stop);resolve(result||{code:1,text:last||'浏览器进程中断'})})
 })
 signal.throwIfAborted()
 log('Edge', {code:r.code,stdout:r.text,stderr:''})
 return r.code===0
 }
 return {fault:test&&process.env.AINCRAD_FAULT111==='1'?require('./fault111.cjs'):null,getPlan:()=>plan,restore:(work,saved)=>{dir=work;plan=saved;fs.writeFileSync(p.resolve(dir,'../plan.json'),JSON.stringify({...saved,playwright:pw()}))},locate,prepare:(work,log,signal)=>stack.install(work,signal,log),async test(work,signal,log){
 if(!await stack.suite(work,signal,log))return false
 return browser(signal,log)
 }}
}
function expand34(plan,sources){
 if(Array.isArray(plan?.jobs)){
  const expanded=[]
  for(const t of plan.jobs){
   if(!Array.isArray(t?.parts)){expanded.push(t);continue}
   if(!t.parts.length||t.parts.length>3||!Array.isArray(t.needs))throw Error('拆分任务无效')
   const {parts,...main}=t
   parts.forEach((p,i)=>expanded.push({id:t.id+'_'+i,file:p.file,brief:p.brief,needs:[...t.needs],model:p.model===1?1:0}))
   expanded.push({...main,needs:parts.map((_,i)=>t.id+'_'+i)})
  }
  plan.jobs=expanded
 }
 require('./graph8.cjs').validate(plan?.jobs,sources)
 return plan.jobs
}
module.exports={driver,prepare,expand34}
