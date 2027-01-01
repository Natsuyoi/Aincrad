const fs=require('fs'),p=require('path'),{spawn}=require('child_process')
const {create,root,checked,eligible,install,suite,git,env,layout}=require('./stack6.cjs')
const hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
// One-use transfer capabilities, shared only inside the main process.
const tickets13=new Map()
function offer13(shells,key,id,t){
 const token=require('crypto').randomUUID()
 t.ticket=token;tickets13.set(token,{shells,key,id,t})
 return {token,tool:t.tool,pid:t.child.pid}
}
async function hunks32(dir,v,consent){
 const file=v.file
 if(!eligible(file)||/[\r\n]/.test(file))throw Error('不支持的文件')
 async function load(){
  checked(dir,file)
  const raw=await git(dir,'--literal-pathspecs','diff','--no-ext-diff','--no-textconv','--no-color','--no-renames','--src-prefix=a/','--dst-prefix=b/','--diff-filter=M','--',file)
  if(raw.length>180000||raw.includes('\ufffd')||raw.includes('\0')||/^old mode /m.test(raw))throw Error('仅支持常规 UTF-8 文本修改')
  const [header,...parts]=raw.split(/(?=^@@ -)/m)
  if(!parts.length||!header.startsWith('diff --git ')||/^diff --git /m.test(header.slice(1)))throw Error('没有可拆分的文本修改')
  return {header,parts,token:hash(file+'\0'+raw)}
 }
 const data=await load()
 if(v.index===undefined)return {file,parts:data.parts,token:data.token}
 if(!Number.isInteger(v.index)||!data.parts[v.index]||v.token!==data.token)throw Error('差异已变化，请刷新')
 await consent(dir,'仅暂存 '+file+' 的第 '+(v.index+1)+' 处修改？')
 if((await load()).token!==data.token)throw Error('差异已变化，请刷新')
 const tmp=fs.mkdtempSync(p.join(require('os').tmpdir(),'aincrad-stage-'))
 const patch=p.join(tmp,'part.diff')
 try{
  fs.writeFileSync(patch,data.header+data.parts[v.index],{flag:'wx',mode:0o600})
  await git(dir,'apply','--cached','--check','--whitespace=nowarn',patch)
  await git(dir,'apply','--cached','--whitespace=nowarn',patch)
  return true
 }finally{fs.rmSync(patch,{force:true});fs.rmdirSync(tmp)}
}
async function detail33(dir,sha){
 if(typeof sha!=='string'||!/^[a-f0-9]{7,64}$/.test(sha))throw Error('无效提交')
 const ids=await git(dir,'log','-100','--date-order','--format=%H','--branches','HEAD','--')
 const matches=ids.trim().split('\n').filter(x=>x.startsWith(sha))
 if(matches.length!==1)throw Error('提交已变化或不在最近记录中')
 return (await git(dir,'--no-pager','show','--no-color','--no-ext-diff','--no-textconv','--format=%H%n%ad · %an%n%s%n父提交 %P','--date=short','--stat=80,48,40',matches[0],'--')).slice(0,18000)
}
async function graph32(dir){
 return git(dir,'--no-pager','log','--graph','--oneline','--no-color','--decorate=short','--date-order','-50','--branches','HEAD','--')
}
// One native teardown at a time across windows. Keep the main event loop
// alive until the previous ConPTY exit callback has drained.
let drainLane34=Promise.resolve()
module.exports=function bench({profile,all,run,lockTree,test,win,dialog,app,terminalSafe,closingTerminals=new Set()}){
 const managed=new Set()
 const opened=new Set(),shells=new Map(),views=new Map()
 const retiring=new Map()
 let stopping=false
 const end=id=>{
  if(retiring.has(id))return retiring.get(id)
  const t=shells.get(id)
  if(!t)return Promise.resolve()
  shells.delete(id);tickets13.delete(t.ticket)
  if(t.exited)return Promise.resolve()
  t.closing=true
  const drain=drainLane34.then(()=>new Promise(resolve=>{
   if(t.exited){resolve();return}
   let settled=false
   const finish=reason=>{
    if(settled)return
    settled=true;clearTimeout(timeout)
    if(test)console.log('PTY closed',t.child.pid,reason)
    resolve()
   }
   const timeout=setTimeout(()=>{console.error('PTY shutdown timeout',t.child.pid);finish('timeout')},6000)
   t.child.onExit(()=>setTimeout(()=>finish('exit'),400))
   if(t.paused)t.child.resume()
   try{t.child.kill()}catch(err){console.error('PTY shutdown error',err.message)}
  }))
  drainLane34=drain.catch(()=>{})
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
 if(action==='inventory32'){
  const parent=p.dirname(__dirname)
  if(!/^studio(?:-21p\w+)?$/i.test(p.basename(__dirname))||!fs.existsSync(p.join(parent,'evidence-21')))return []
  const rows=[]
  for(const ent of await fs.promises.readdir(parent,{withFileTypes:true})){
   if(!ent.isDirectory()||ent.isSymbolicLink()||!/^studio-21p\d+[a-z0-9]*$/i.test(ent.name)||ent.name===p.basename(__dirname))continue
   const dir=p.join(parent,ent.name)
   try{
    const out=p.join(dir,'out')
    if(await fs.promises.realpath(out)!==out)continue
    let bytes=0
    for(const name of ['ui.js','main.cjs','ui.css','guard7.cjs']){
     const s=await fs.promises.lstat(p.join(out,name))
     if(s.isFile())bytes+=s.size
    }
    rows.push({name:ent.name,bytes})
   }catch{}
  }
  return rows.sort((a,b)=>b.name.localeCompare(a.name,undefined,{numeric:true}))
 }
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
 if(!v.task)managed.add(id)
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
 if(action==='scroll14'){
  const t=shells.get(key)
  if(!t||!v.ticket||t.ticket!==v.ticket||typeof v.lines!=='string')return false
  const snapshot={text:v.lines.slice(-65536).replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g,'')}
  t.history14=snapshot
  setTimeout(()=>{if(t.history14===snapshot)delete t.history14},30000).unref()
  return true
 }
 if(action==='take13'){
  const entry=tickets13.get(v.token)
  if(!entry||entry.id!==id||entry.shells===shells||entry.shells.get(entry.key)!==entry.t||entry.t.exited||entry.t.closing)throw Error('仅可移动同一工作树的运行中终端')
  if(stopping||win.isDestroyed()||shells.has(key)||retiring.has(key))throw Error('目标终端位置已占用')
  tickets13.delete(v.token);entry.shells.delete(entry.key)
  shells.set(key,entry.t)
  const history=entry.t.history14?.text||'';delete entry.t.history14
  return {...offer13(shells,key,id,entry.t),history}
 }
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
 const t={child,tool:name,queue:'',paused:false,exited:false}
 shells.set(key,t)
 if(test)console.log('PTY opened',child.pid)
 child.onData(s=>{
 if(t.closing)return
 t.queue+=s
 if(t.queue.length>524288&&!t.paused){child.pause();t.paused=true}
 })
 child.onExit(({exitCode})=>{if(test)console.log('PTY exited',child.pid);t.exited=true;t.exitCode=exitCode;t.queue+='\r\n[exit '+exitCode+']\r\n'})
 return offer13(shells,key,id,t)
 }
 if(['drain','input','resize'].includes(action)){
 const t=shells.get(key)
 if(v.ticket&&t?.ticket!==v.ticket){
  if(action==='drain')return {moved:true,data:'',done:true}
  return
 }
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
 if(action==='rebase34'){
  if(!managed.has(id))throw Error('仅支持独立工作树')
  return replay34(dir,v,consent)
 }
 if(action==='detail33')return detail33(dir,v.sha)
 if(action==='graph32')return graph32(dir)
 if(action==='hunks32'){
  if(!managed.has(id))throw Error('交付工作树只允许审阅')
  return hunks32(dir,v,consent)
 }
 if(action==='history13'){
  const log=await git(dir,'--no-pager','log','-14','--date=short','--format=%h%x09%ad%x09%s')
  return log.trim().split('\n').map(line=>line.split('\t').slice(0,3))
 }
 if(action==='conflict13'||action==='resolve13'){
  if(!managed.has(id)||!eligible(v.file))throw Error('只能处理独立工作区的文本文件')
  async function snapshot13(){
   const index=await git(dir,'--literal-pathspecs','ls-files','-u','-z','--',v.file)
   if(!index)throw Error('冲突已变化，请刷新')
   const data=fs.readFileSync(checked(dir,v.file),'utf8')
   if(data.includes('\0')||data.includes('\ufffd'))throw Error('仅支持 UTF-8 文本')
   return {text:data,hash:hash(data),token:hash(index+'\0'+data)}
  }
  const current=await snapshot13()
  if(action==='conflict13')return current
  if(v.token!==current.token)throw Error('版本已变化，请重新读取')
  if(/^(?:<{7,}|={7,}|>{7,}|\|{7,})(?:\s|$)/m.test(current.text))throw Error('请先解决所有冲突标记')
  await consent(dir,'标记为已解决并暂存：'+v.file)
  if((await snapshot13()).token!==current.token)throw Error('文件或索引已变化')
  await git(dir,'-c','core.hooksPath='+(process.platform==='win32'?'NUL':'/dev/null'),'--literal-pathspecs','add','--',v.file)
  return true
 }
 if(['branches11','create11','switch11','review11','commit11','stage11'].includes(action)){
  if(!managed.has(id))throw Error('交付工作树只允许审阅')
  const {isBranchNameValid}=require('./out/guard7.cjs')
  const cmd=(...args)=>git(dir,'-c','core.hooksPath='+ (process.platform==='win32'?'NUL':'/dev/null'),...args)
  const branch=async()=> (await cmd('rev-parse','--abbrev-ref','HEAD')).trim()
  const head=async()=> (await cmd('rev-parse','--verify','HEAD')).trim()
  const snapshot=async()=>({branch:await branch(),oid:await head(),tree:(await cmd('write-tree')).trim()})
  if(action==='branches11'){
   const names=(await cmd('for-each-ref','--count=250','--format=%(refname:short)','refs/heads/')).trim().split('\n').filter(isBranchNameValid)
   return {names,branch:await branch(),oid:await head()}
  }
  if(action==='stage11'){
   if(!eligible(v.file))throw Error('路径不可暂存')
   checked(dir,v.file)
   await consent(dir,'暂存此文件的当前磁盘内容：'+v.file)
   checked(dir,v.file)
   if(await cmd('--literal-pathspecs','ls-files','-u','-z','--',v.file))throw Error('请从冲突视图标记解决')
   await cmd('--literal-pathspecs','add','--',v.file)
   return true
  }
  if(action==='review11'||action==='commit11'){
   const snap=await snapshot()
   if(!isBranchNameValid(snap.branch))throw Error('请先新建或切换到本地分支')
   const names=(await cmd('diff','--no-renames','--name-only','-z',snap.oid,snap.tree,'--')).split('\0').filter(Boolean)
   if(!names.length||!names.every(eligible))throw Error('没有暂存变更，或含不支持的路径')
   const patch=await cmd('--no-pager','diff','--no-ext-diff','--no-textconv','--no-color',snap.oid,snap.tree,'--')
   if(!patch.trim()||patch.length>150000||patch.includes('Binary files '))throw Error('请在终端审查大型或二进制变更')
   const token=hash(JSON.stringify([id,snap,patch]))
   if(action==='review11')return {token,patch,branch:snap.branch,count:names.length}
   if(token!==v.token)throw Error('暂存内容或分支已变，请重新审查')
   const msg=String(v.message||'').trim()
   if(!msg||msg.length>140||/[\x00-\x1f]/.test(msg))throw Error('请输入单行提交说明')
   await consent(dir,'在隔离副本 '+snap.branch+' 提交 '+names.length+' 个文件（本地身份 Aincrad，不推送）\n'+msg)
   if(JSON.stringify(await snapshot())!==JSON.stringify(snap))throw Error('快照已变化')
   const commit=(await cmd('-c','user.name=Aincrad','-c','user.email=local@aincrad.invalid','commit-tree',snap.tree,'-p',snap.oid,'-m',msg)).trim()
   await cmd('update-ref','-m','Aincrad local commit','refs/heads/'+snap.branch,commit,snap.oid)
   return commit
  }
  if(typeof v.name!=='string'||!isBranchNameValid(v.name)||v.name.length>128)throw Error('无效分支名')
  await cmd('check-ref-format','--branch',v.name)
  const create=action==='create11'
  await consent(dir,(create?'从当前版本新建分支 ':'切换分支 ')+v.name)
  if(v.oid!==await head())throw Error('版本已变化，请刷新')
  if(!create&&(await cmd('status','--porcelain','--untracked-files=normal')).trim())throw Error('请先处理未提交的修改')
  await cmd('switch','--no-guess','--no-overwrite-ignore',...(create?['-c']:[]),v.name)
  return true
 }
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

module.exports.hunks32=hunks32;module.exports.graph32=graph32

module.exports.detail33=detail33

// Replay into a new branch only. Original HEAD, index and worktree remain untouched.
async function replay34(dir,v,confirm){
 const read=async(...args)=>(await git(dir,...args)).trim()
 const base=v.base
 if(typeof base!=='string'||!/^[a-zA-Z0-9_][a-zA-Z0-9_./-]{0,100}$/.test(base))throw Error('请输入本地基线分支名')
 await read('check-ref-format','refs/heads/'+base)
 async function snapshot(){
  const head=await read('rev-parse','HEAD'),onto=await read('rev-parse','--verify','refs/heads/'+base)
  if(await read('status','--porcelain'))throw Error('请先提交工作树修改')
  return {head,onto}
 }
 const {head,onto}=await snapshot()
 const fork=await read('merge-base',head,onto)
 const raw=await read('log','--format=%H%x09%P%x09%s','-13',fork+'..'+head)
 if(!raw)throw Error('没有待变基提交')
 const rows=raw.split('\n').reverse().map(l=>{
  const [sha,parent,title]=l.split('\t')
  if(!/^[a-f0-9]{40,64}$/.test(parent))throw Error('仅支持线性历史')
  return {sha,title}
 })
 if(rows.length>12)throw Error('一次最多 12 个提交')
 const token=hash(JSON.stringify([base,head,onto,rows]))
 if(!v.order)return {token,base,rows}
 const order=v.order
 if(v.token!==token||!Array.isArray(order)||!order.length||order.length>rows.length||
   new Set(order).size!==order.length||order.some(s=>!rows.some(r=>r.sha===s)))throw Error('计划已变化，请重新预览')
 const name='aincrad/replay-'+require('crypto').randomUUID().slice(0,10)
 await confirm(dir,'变基到 '+base+' → 新建 '+name+'，跳过 '+(rows.length-order.length)+' 项。原分支不变。\n'+order.map(s=>s.slice(0,8)).join(' → '))
 const tmp=p.join(p.dirname(dir),'replay-'+require('crypto').randomUUID())
 const safe=(cwd,...a)=>git(cwd,'-c','core.hooksPath='+(process.platform==='win32'?'NUL':'/dev/null'),'-c','rerere.enabled=false','-c','commit.gpgSign=false',...a)
 await safe(dir,'worktree','add','--detach',tmp,onto)
 try{
  for(const sha of order){
   try{await safe(tmp,'-c','user.name=Aincrad','-c','user.email=preview@localhost','cherry-pick',sha)}
   catch(err){throw Error('重放 '+sha.slice(0,8)+' 失败，未更新原分支：'+err.message)}
  }
  const next=await snapshot()
  if(next.head!==head||next.onto!==onto)throw Error('分支已变化，请重新预览')
  const tip=(await safe(tmp,'rev-parse','HEAD')).trim()
  await safe(dir,'update-ref','refs/heads/'+name,tip,'0'.repeat(tip.length))
  return name
 }finally{await safe(dir,'worktree','remove','--force',tmp)}
}
module.exports.replay34=replay34
