const fs=require('fs'),p=require('path'),{spawn}=require('child_process')
const {create,root,checked,eligible,install,suite,git,env,layout}=require('./stack6.cjs')
const hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
module.exports=function bench({profile,all,run,lockTree,test,win,dialog,app,terminalSafe,closingTerminals=new Set()}){
 const opened=new Set(),shells=new Map(),views=new Map()
 const retiring=new Map()
 let stopping=false
 const end=id=>{
  if(retiring.has(id))return retiring.get(id)
  const t=shells.get(id)
  if(!t)return Promise.resolve()
  shells.delete(id)
  if(t.exited)return Promise.resolve()
  t.closing=true
  const drain=new Promise(resolve=>{
   let settled=false
   const finish=reason=>{
    if(settled)return
    settled=true;clearTimeout(timeout)
    if(test)console.log('PTY closed',t.child.pid,reason)
    resolve()
   }
   const timeout=setTimeout(()=>{console.error('PTY shutdown timeout',t.child.pid);finish('timeout')},6000)
   t.child.onExit(()=>setTimeout(()=>finish('exit'),150))
   if(t.paused)t.child.resume()
   try{t.child.kill()}catch(err){console.error('PTY shutdown error',err.message)}
  })
  retiring.set(id,drain);closingTerminals.add(drain)
  drain.then(()=>{retiring.delete(id);closingTerminals.delete(drain)})
  return drain
 }
 function stopView(id){
 const view=views.get(id)
 if(!view)return
 views.delete(id)
 if(view.child.connected)view.child.send('stop',()=>{})
 const timer=setTimeout(()=>{if(view.child.exitCode===null)view.child.kill()},7000)
 timer.unref()
 }
 const cleanup=()=>{stopping=true;for(const k of shells.keys())end(k);for(const k of views.keys())stopView(k)}
 app.once('before-quit',cleanup)
 win.once('closed',()=>{app.off('before-quit',cleanup);cleanup()})
 async function consent(dir,action){
 if(test)return
 const r=await dialog.showMessageBox(win,{type:'warning',message:action,detail:dir+'\n仅在可信项目使用。以当前用户权限运行，不是安全沙箱。',buttons:['取消','继续'],defaultId:0,cancelId:0})
 if(win.isDestroyed()||r.response!==1)throw Error('已取消')
 }
 return async function handle(action,v){
 let id=v.id
 if(action==='open'){
 if(v.task){
 const row=all("SELECT trace FROM tasks WHERE id=? AND status NOT IN ('ready','dispatched')",v.task)[0]
 id=JSON.parse(row?.trace||'[]').find(t=>t.work)?.work
 }else{
 const project=all('SELECT * FROM projects WHERE id=?',v.project)[0]
 if(!project)throw Error('项目不存在')
 const lane=v.lane??0
 if(!Number.isInteger(lane)||lane<0||lane>2)throw Error('无效工作树编号')
 const ownerKey=lane?project.id+':lane:'+lane:project.id
 id=await lockTree(project.folder,undefined,async()=>{
 const saved=all('SELECT work FROM benches WHERE project=?',ownerKey)[0]?.work
 if(saved&&fs.existsSync(p.join(profile,saved,'work')))return saved
 const key=await create(profile,project.folder)
 run('INSERT OR REPLACE INTO benches VALUES(?,?)',ownerKey,key)
 return key
 })
 }
 const dir=root(profile,id)
 const files=(await git(dir,'ls-files','-z')).split('\0').filter(eligible)
 opened.add(id)
 return {id,files,dir,kind:layout(dir).kind,head:(await git(dir,'rev-parse','--short','HEAD')).trim()}
 }
 if(!opened.has(id))throw Error('请先打开工作区')
 const dir=root(profile,id)
 if(action==='status'){
 const raw=await git(dir,'--no-optional-locks','status','--porcelain=v2','--branch','-z','--untracked-files=normal')
 const {StatusPorcelainParser}=require('./out/guard7.cjs')
 const {getWorktreeGitIdentityDisplay}=require('./out/guard7.cjs')
 const parser=new StatusPorcelainParser(),items=raw.split('\0'),changes=[]
 for(let i=0;i<items.length;i++){
  const row=items[i]
  if(!row)continue
  if(row.startsWith('# ')){parser.update(row+'\n',0);continue}
  const type=row[0],skip={'1':8,'2':9,'u':10,'?':1}[type]
  if(!skip)throw Error('未知 Git 状态记录')
  const file=row.split(' ').slice(skip).join(' ')
  const code=type==='?'?'??':row.slice(2,4).replaceAll('.',' ')
  changes.push({code,file,conflict:type==='u',allowed:eligible(file)})
  if(type==='2')i++
 }
 parser.finish()
 const ref=getWorktreeGitIdentityDisplay(parser.branch)
 const label=ref?.kind==='branch'?ref.branchName:ref?.sourceControlLabel||'未提交'
 const filter=String(v.filter??'').trim().toLowerCase().slice(0,128)
 const group=['staged','working','conflict'].includes(v.group)?v.group:'all'
 const byGroup={all:changes,staged:changes.filter(x=>!x.conflict&&x.code!=='??'&&x.code[0]!==' '),
 working:changes.filter(x=>!x.conflict&&x.code[1]!==' '),conflict:changes.filter(x=>x.conflict)}
 const selected=byGroup[group]
 const rows=filter?selected.filter(x=>x.file.toLowerCase().includes(filter)):selected
 const page=Math.min(Number.isSafeInteger(v.page)&&v.page>0?v.page:0,Math.max(0,Math.ceil(rows.length/60)-1))
 return {group,counts:Object.fromEntries(Object.entries(byGroup).map(([k,list])=>[k,list.length])),count:changes.length,matched:rows.length,filter,page,items:rows.slice(page*60,page*60+60),label,head:parser.branch.head?.slice(0,7),tracking:parser.branch.upstreamAheadBehind}
 }
 const slot=v.slot??0
 if(!Number.isInteger(slot)||slot<0||slot>3)throw Error('终端编号无效')
 const key=id+':'+slot
 if(action==='dispose'){stopView(id);await Promise.all([0,1,2,3].map(i=>end(id+':'+i)));return}
 if(action==='previewStop'){stopView(id);return}
 if(action==='preview'){
 if(views.has(id))return views.get(id).ready
 const plan=p.resolve(dir,'../plan.json')
 const api=fs.existsSync(plan)?JSON.parse(fs.readFileSync(plan,'utf8')).api:'app.main:app'
 if(!/^[\w.]+:\w+$/.test(api))throw Error('无效 API 入口')
 await consent(dir,'启动本地开发预览？')
 if(views.has(id))return views.get(id).ready
 const child=spawn('node',[p.join(__dirname,'browser7.cjs'),dir,'--live10',api],{cwd:dir,env,windowsHide:true,stdio:['ignore','ignore','pipe','ipc']})
 const view={child};views.set(id,view)
 view.ready=new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{if(views.get(id)===view)stopView(id);reject(Error('启动超时'))},95000)
 child.on('message',m=>{
 clearTimeout(timer)
 if(views.get(id)===view&&/^http:\/\/127\.0\.0\.1:\d+$/.test(m?.origin))resolve(m.origin)
 else reject(Error(m?.text?.slice(0,400)||'预览已停止'))
 })
 child.stderr.resume()
 child.once('error',reject)
 child.once('close',()=>{clearTimeout(timer);if(views.get(id)===view)views.delete(id);reject(Error('服务已退出，请检查依赖'))})
 })
 return view.ready
 }
 if(action==='stop'){await end(key);return}
 if(action==='start'){
 if(process.platform!=='win32'||process.arch!=='x64')throw Error('此预览包仅提供 Windows x64 ConPTY')
 const name=v.tool||'PowerShell'
 const api=name.startsWith('DSH → API · ')?name.slice(6):null
 if(api&&!require('./adapters.cjs').discover().has(api))throw Error('未登记的备用模型')
 if(!api&&!['PowerShell','Codex','DeepSeek Harness','DSH · Ollama'].includes(name))throw Error('不支持的终端')
 await consent(dir,'启动 '+name+'？'+(api?' 官方额度不足时将本轮输入和最近四轮发送至 '+api+'，五分钟后优先重试官方。':''))
 if(retiring.has(key))await retiring.get(key)
 if(stopping||win.isDestroyed())throw Error('窗口正在关闭')
 if(shells.has(key))throw Error('会话已存在')
 let exe=p.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 let args=['-NoLogo','-NoProfile'],extra={}
 if(name!=='PowerShell'){
 const cfg=require('./adapters.cjs').discover().get(api?'DeepSeek Harness':name)?.p
 if(!cfg||!fs.existsSync(cfg.url))throw Error('本机未登记 '+name)
 exe=cfg.url
 if(name==='Codex'){
 args=['--sandbox','read-only','--no-alt-screen']
 if(process.env.CODEX_HOME)extra.CODEX_HOME=process.env.CODEX_HOME
 }else{
 const cli=p.join(p.dirname(exe),'resources/app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js')
 if(!fs.existsSync(cli))throw Error('未找到 Harness CLI')
 args=[p.join(__dirname,'dsh111.cjs'),cli,exe,name,process.execPath]
 exe='node.exe'
 if(test&&process.argv.includes('--cli111')&&slot===3)extra.AINCRAD_FIXTURE112='quota'
 if(process.env.DSH_HOME)extra.DSH_HOME=process.env.DSH_HOME
 }
 }
 const child=require('./native11/lib/index.js').spawn(exe,args,{name:'xterm-256color',cols:96,rows:16,cwd:test&&name==="Codex"&&process.argv.includes("--cli111")&&slot===2?p.resolve(__dirname,"../.."):dir,env:{...env,...extra,TERM:'xterm-256color'},useConpty:true,useConptyDll:true})
 const t={child,queue:'',paused:false,exited:false}
 shells.set(key,t)
 if(test)console.log('PTY opened',child.pid)
 child.onData(s=>{
 if(t.closing)return
 t.queue+=s
 if(t.queue.length>524288&&!t.paused){child.pause();t.paused=true}
 })
 child.onExit(({exitCode})=>{if(test)console.log('PTY exited',child.pid);t.exited=true;t.exitCode=exitCode;t.queue+='\r\n[exit '+exitCode+']\r\n'})
 return
 }
 if(['drain','input','resize'].includes(action)){
 const t=shells.get(key)
 if(!t&&(stopping||retiring.has(key))){
  if(action==='drain')return v.withState===true?{data:'',done:true,code:null}:''
  if(action==='resize')return
 }
 if(!t)throw Error('终端已关闭')
 if(action==='drain'){
 const data=t.queue.slice(0,65536);t.queue=t.queue.slice(data.length)
 if(!t.exited&&t.paused&&t.queue.length<65536){t.child.resume();t.paused=false}
 return v.withState===true?{data,done:t.exited&&!t.queue.length,code:t.exitCode}:data
 }
 if(t.exited)return
 if(action==='resize'){
 if(!Number.isInteger(v.cols)||!Number.isInteger(v.rows)||v.cols<2||v.rows<1||v.cols>1000||v.rows>500)throw Error('终端尺寸无效')
 t.child.resize(v.cols,v.rows)
 }else{
 if(typeof v.data!=='string'||v.data.length>65536)throw Error('输入过长')
 t.child.write(v.data)
 }
 return
 }
 return lockTree(dir,undefined,async()=>{
 if(action==='diff'){
 const args=['--no-pager','--literal-pathspecs','diff','--no-ext-diff','--no-textconv','--no-color']
 if(v.area==='index')args.push('--cached')
 else if(v.area===undefined)args.push('HEAD')
 else if(v.area!=='worktree')throw Error('无效的差异范围')
 args.push('--')
 if(v.file!==undefined){
  if(!eligible(v.file))throw Error('文件不在允许范围')
  args.push(v.file)
 }
 return (await git(dir,...args)).slice(0,150000)||'暂无已跟踪文件差异'
 }
 if(action==='read'||action==='save'){
 const f=checked(dir,v.file),s=fs.readFileSync(f,'utf8')
 if(action==='read')return {text:s,hash:hash(s)}
 if(hash(s)!==v.hash)throw Error('文件已变化，请重新读取')
 if(typeof v.text!=='string'||Buffer.byteLength(v.text)>400000||s.includes('\ufffd'))throw Error('不支持的编码或文件过大')
 fs.writeFileSync(f,v.text);return hash(v.text)
 }
 if(action==='install'||action==='test'){
 await consent(dir,action==='install'?'安装项目依赖？':'运行项目测试与构建？')
 const out=[],log=(n,r)=>out.push(n+' · exit '+r.code+'\n'+(r.stdout+r.stderr).slice(-6000))
 const sig=AbortSignal.timeout(480000)
 if(action==='install')await install(dir,sig,log)
 else await suite(dir,sig,log)
 return out.join('\n')||'未检测到依赖清单'
 }
 throw Error('未知工作区操作')
 })
 }
}
