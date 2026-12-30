// Node-only test driver. Browser and servers belong to this invocation.
const fs=require('fs'),p=require('path'),http=require('http'),crypto=require('crypto'),{spawn}=require('child_process')
const [root,config]=process.argv.slice(2),live=config==='--live10',plan=live?{api:process.argv[4]}:JSON.parse(fs.readFileSync(config,'utf8'))
const front=p.join(root,'frontend'),back=p.join(root,'backend'),py=p.resolve(root,'../env/Scripts/python.exe')
const guard=require('./out/guard7.cjs')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
let api,browser,server,app,closed=false
const listen=server=>new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',()=>ok(server.address().port)))
async function close(){
 if(closed)return
 closed=true
 api?.kill()
 server?.closeAllConnections?.();server?.close()
 await browser?.close().catch(()=>{})
 await app?.close?.()
}
process.on('disconnect',()=>close().finally(()=>process.exit(2)))
process.on('message',m=>{if(m==='stop')close().finally(()=>process.exit(2))})
async function run(){
 const chromium=live?null:require(plan.playwright).chromium
 const exe=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles].filter(Boolean).map(x=>p.join(x,'Microsoft/Edge/Application/msedge.exe')).find(x=>fs.existsSync(x))
 if(!live&&!exe)throw Error('Edge not found')
 const tmp=http.createServer(),port=await listen(tmp)
 await new Promise(r=>tmp.close(r))
 const url='http://127.0.0.1:'+port
 let errors=''
 api=spawn(py,['-m','uvicorn',plan.api,'--host','127.0.0.1','--port',String(port),'--no-access-log'],{cwd:back,windowsHide:true,env:{...process.env,JWT_SECRET:crypto.randomBytes(40).toString('hex'),DATA_DIR:p.join(p.dirname(root),'testdb-'+crypto.randomUUID()),DEMO_PASSWORD:'',EMBEDDING_MODEL:'local-hash-v1',GUEST_ENABLED:'true'},stdio:['ignore','ignore','pipe']})
 api.stderr.on('data',b=>errors=(errors+b).slice(-600))
 api.on('error',e=>errors=e.message)
 for(let i=0;i<100;i++){
  const r=await fetch(url+'/api/openapi.json',{signal:AbortSignal.timeout(800)}).catch(()=>null)
  if(r?.ok||r?.status===404)break
  if(api.exitCode!==null||i===99)throw Error('API startup: '+errors)
  await pause(250)
 }
 process.env.LOCAL_API_ORIGIN=url;process.env.NEXT_TELEMETRY_DISABLED='1'
 process.chdir(front)
 const dep=n=>p.join(front,'node_modules',n)
 if(fs.existsSync(dep('next'))){
  app=require(dep('next'))({dev:true,dir:front,hostname:'127.0.0.1',webpack:true})
  await app.prepare()
  server=http.createServer(app.getRequestHandler())
 }else{
  const {pathToFileURL}=require('url')
  const {createServer}=await import(pathToFileURL(dep('vite/dist/node/index.js')).href)
  app=await createServer({root:front,server:{middlewareMode:true,proxy:{'/api':url}}})
  server=http.createServer(app.middlewares)
 }
 const origin='http://127.0.0.1:'+await listen(server)
 if(live){
 if(!guard.isLoopbackBrowserUrl(origin))throw Error('非本机地址')
 process.send({origin})
 return new Promise(()=>{})
 }
 browser=await chromium.launch({executablePath:exe,headless:true})
 const page=await browser.newPage({viewport:{width:1366,height:880},serviceWorkers:'block'})
 await page.route('**/*',r=>guard.isLoopbackBrowserUrl(r.request().url())&&new URL(r.request().url()).origin===origin?r.continue():r.abort())
 page.setDefaultTimeout(guard.BROWSER_WAIT_DEFAULT_TIMEOUT_MS)
 const events=[],exceptions=[]
 page.on('pageerror',e=>exceptions.push(e.message))
 page.on('response',r=>{if(r.url().startsWith(origin+'/api/')&&r.url().endsWith('/compare'))events.push(r.text().catch(()=>''))})
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:75000})
 for(const name of plan.buttons)await page.getByRole('button',{name}).first().click()
 await page.getByText(plan.expect,{exact:false}).first().waitFor()
 let verified=await require('./steps8.cjs').run(page,plan.folio?[]:plan.steps||[])
 if(plan.folio){
  const stream=await events.at(-1)
  if(!stream)throw Error('对比接口无 SSE 响应')
  const rows=JSON.parse(stream.split('event: done\ndata: ')[1].split('\n')[0]).rows
  if(rows.some(r=>r.missing_count!==r.cells.length-r.evidence_count))throw Error("backend/app/compare.py: missing_count mismatch; final rows must satisfy missing_count + evidence_count = cells.length; inspect post-processing")
  if(!rows.length||!rows.every(r=>r.evidence_count===r.cells.filter(Boolean).length))throw Error('后端 SSE done 每行必须返回 evidence_count=非空证据数，实际字段：'+Object.keys(rows[0]||{}))
  const lines=page.locator('.cmp-line:not(.cmp-header)')
  for(let i=0;i<rows.length;i++){
   const r=rows[i],label='证据 '+r.evidence_count+'/'+r.cells.length
   if(!(await lines.nth(i).innerText()).includes(label))throw Error('前端第 '+i+' 行应显示 '+label)
  }
  await require('./steps8.cjs').run(page,[{op:'check',name:'隐藏相同项'}])
  if(await lines.count()!==rows.filter(r=>r.status!=='相同').length)throw Error('filter mismatch')
  await require('./steps8.cjs').run(page,[{op:'uncheck',name:'隐藏相同项'}])
  const btn=name=>page.getByRole('button',{name}).first()
  const download=page.waitForEvent('download')
  await btn('导出 Markdown').click()
  const text=fs.readFileSync(await (await download).path(),'utf8')
  if(!text.includes('证据 2/3')||!text.includes('证据 3/3'))throw Error('Markdown 缺少证据 2/3 或证据 3/3')
  await page.locator('.cmp-source').first().click()
  await page.locator('.reader .hit').waitFor()
  await btn('关闭').click()
  await page.screenshot({path:p.resolve(p.dirname(config),'desktop8.png'),fullPage:true})
  await page.setViewportSize({width:390,height:844})
  if(!(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)))throw Error('mobile overflow')
  await btn('重新选择').click()
  await page.locator('.cmp-list input:checked').first().uncheck()
  await btn('开始对比').click()
  await btn('导出 Markdown').waitFor()
  if(await page.locator('.cmp-header b').count()!==3)throw Error('two documents missing')
  verified='SSE '+rows.length+' rows + missing_count + coverage + filter + Markdown + evidence reader + 390px + rerun 2'
 }
 if(exceptions.length)throw Error('page error '+exceptions[0])
 await page.screenshot({path:p.resolve(p.dirname(config),'browser7.png'),fullPage:true})
 return 'Edge '+origin+' API '+url+' '+plan.buttons.join(' → ')+' → '+plan.expect+' '+verified
}
run().then(text=>process.send({code:0,text}),e=>process.send({code:1,text:String(e.stack).slice(0,1100)})).finally(async()=>{await close();process.exit(0)})
