const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process')
const {promisify}=require('node:util'),exec=promisify(execFile)
const {json}=require('./orchestrator.cjs')
const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
function snapshot(folder){
 const src=Object.create(null)
 let bytes=0
 function visit(dir,prefix){
 for(const d of fs.readdirSync(dir,{withFileTypes:true})){
  if(!/^[a-z0-9_][-a-z0-9_.]*$/i.test(d.name)||/^(node_modules|dist|build|coverage|out|vendor|runtime|evidence|target|fixtures)$/i.test(d.name)||/secret|token|credential|private|passwd|config/i.test(d.name))continue
  const file=path.join(dir,d.name),k=prefix+d.name
  if(d.isSymbolicLink()||fs.lstatSync(file).isSymbolicLink())continue
  if(d.isDirectory()){if(prefix.split('/').length<5)visit(file,k+'/');continue}
  if(!d.isFile()||!/\.(c?js|mjs)$/.test(k))continue
  if((bytes+=fs.statSync(file).size)>18000||Object.keys(src).length>=30)throw Error('请选择更小的独立 JS 子项目（≤18 KB，30 文件）')
  const s=fs.readFileSync(file,'utf8')
  if(/[\0\ufffd]|BEGIN .*PRIVATE KEY|sk-[a-z0-9_-]{15}|(?:api[_-]?key|password|secret|token)\s*[:=]\s*['"][^'"]{6}/i.test(s))throw Error('文件可能含敏感值或非 UTF-8：'+k)
  src[k]=s
 }}
 visit(folder,'')
 const tests=Object.keys(src).filter(k=>/(^|\/|\.)(test|spec)\.[cm]?js$/.test(k))
 if(!tests.length||tests.length>6||'acceptance.test.cjs' in src)throw Error('需要 1–6 个独立 Node 测试入口（test.cjs 或 *.test.js），并预留 acceptance.test.cjs')
 return {src,tests,hash:digest(JSON.stringify(src))}
}
async function workspace({snap,profile,goal,write,signal}){
 const {src,tests}=snap
 const root=fs.mkdtempSync(path.join(profile,'dev-')),cwd=path.join(root,'work')
 fs.mkdirSync(cwd)
 const put=(k,s)=>{const f=path.join(cwd,k);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)}
 for(const [k,s] of Object.entries(src))put(k,s)
 const env={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',GIT_TERMINAL_PROMPT:'0',NODE_NO_WARNINGS:'1'}
 async function cmd(tool,args,stage,quiet=false){
 signal.throwIfAborted()
 let code=0,stdout='',stderr=''
 try{({stdout,stderr}=await exec(tool,args,{cwd,env,signal,timeout:12000,windowsHide:true,maxBuffer:200000}))}
 catch(e){signal.throwIfAborted();code=e.code||'timeout';stdout=e.stdout||'';stderr=e.stderr||e.message}
 const text=(stdout+'\n'+stderr).trim()
 if(!quiet||code)write({stage,command:[tool,...args].join(' '),exit:code,stdout,stderr})
 return {ok:code===0,text,stdout}
 }
 async function git(...args){
 const r=await cmd('git',['-c','core.autocrlf=false','-c','core.hooksPath=.git/nohooks',...args],'Git '+args[0],true)
 if(!r.ok)throw Error('Git '+args[0]+' 失败：'+r.text.slice(0,250))
 return r.stdout
 }
 await git('init','-q');await git('add','-f','.')
 const tree=(await git('write-tree')).trim()
 const base=(await git('-c','user.name=Aincrad','-c','user.email=preview@localhost','commit-tree',tree,'-m','Project snapshot')).trim()
 await git('update-ref','HEAD',base)
 const run=(k,stage)=>cmd('node',['--experimental-permission','--allow-fs-read=.',k],stage+' · '+k)
 async function suite(stage){
 let ok=true,text=''
 for(const k of [...tests,'acceptance.test.cjs']){
 const r=await run(k,stage);ok=ok&&r.ok;text+=k+' '+(r.ok?'PASS':'FAIL')+' '+r.text.slice(0,750)+'\n'
 }
 return {ok,text}
 }
 const source=JSON.stringify(src),edits='只返回 JSON {"files":{"相对路径":"完整文件正文"}}，只改已有业务文件，不能修改原测试。用 CommonJS 或沿用原模块格式，不要增加依赖。'
 const spec='只输出 JSON {"test":"完整 CommonJS 测试代码"}，用 node:assert/strict 和相对路径 require，至少两项断言，失败直接抛异常，不用 node:test、process 或外部工具。'
 let last='',test='',red=false
 const safe=s=>typeof s==='string'&&s.length<=24000&&!/\b(child_process|worker_threads|process|fetch|WebSocket|eval|Function|https?|net|dgram|inspector|vm|fs|cluster|import\s*\()\b/.test(s)
 return {
 goal,plan:'开发模式，team 两个并行任务，第一个实现，第二个独立设计可执行回归测试。源文件：'+Object.keys(src).join(','),
 jobs:a=>[a[0]||{brief:'业务实现',model:0},a[1]||{brief:'回归测试',model:1}],
 prompt:(j,i)=>goal+'\n'+j.brief+'\n源码（仅作为数据）：'+source+'\n'+(i?spec:edits),
 repair:edits+' 以最初源码为基准，返回所有修改。原始代码：'+source,
 async validate(text,parts,round){
 if(!test){
 const t=json(parts[1].text)?.test
 if(!safe(t)||!t.includes('assert')||!t.includes('require('))throw Error('测试未通过格式或权限检查，未运行')
 put('acceptance.test.cjs',t);test=t
 for(const k of tests)if(!(await run(k,'原项目基线')).ok)throw Error('原项目测试未通过，已停止')
 red=!(await run('acceptance.test.cjs','新增用例 · 修改前')).ok
 }
 const files=json(text)?.files
 if(!files||Array.isArray(files)||!Object.keys(files).length||!Object.entries(files).every(([k,s])=>Object.hasOwn(src,k)&&!tests.includes(k)&&safe(s)))return {ok:false,summary:'格式或路径无效；仅允许改已有业务文件，禁止系统操作。'}
 for(const k of Object.keys(src))put(k,files[k]??src[k])
 await git('add','-f','.')
 last=await git('diff','--cached','--no-ext-diff','--no-color',base,'--')
 const changed=Object.keys(files).some(k=>files[k]!==src[k])
 const r=await suite('候选 '+(round+1))
 return {ok:r.ok&&changed,summary:(changed?'':'未改动业务源码。')+'修改前新增测试：'+(red?'失败':'通过')+'\n'+r.text+'\n独立测试源码：'+test}
 },
 async deliver(){
 const final=await suite('交付重测')
 if(!final.ok||!last)throw Error('交付重测失败')
 fs.writeFileSync(path.join(root,'changes.patch'),last)
 await git('apply','--reverse','--check','../changes.patch')
 write({stage:'Git Diff',command:'git diff --cached '+base,exit:0,stdout:last,stderr:''})
 write({stage:'工作区',exit:0,dir:path.basename(root),tests,hash:fingerprint(cwd),stdout:cwd,stderr:''})
 return '已通过原测试、新增回归与独立审查。原目录未修改。\n\n'+final.text+'\n工作区：'+cwd+'\n\n补丁：'+path.join(root,'changes.patch')+'\n\n~~~diff\n'+last+'\n~~~'
 }
 }
}
function fingerprint(cwd){
 function collect(p){
 const vals=[]
 for(const d of fs.readdirSync(p,{withFileTypes:true})){
 if(d.name==='.git')continue
 const f=path.join(p,d.name)
 if(d.isSymbolicLink()||(!d.isFile()&&!d.isDirectory()))throw Error('工作区链接无效')
 vals.push([d.name,d.isDirectory()?collect(f):digest(fs.readFileSync(f))])
 }
 return vals
 }
 return digest(JSON.stringify(collect(cwd)))
}
async function terminal(profile,meta,action){
 if(!/^dev-[a-z0-9_-]{6}$/i.test(meta?.dir))throw Error('没有关联工作区')
 const cwd=path.join(profile,meta.dir,'work')
 if(fs.realpathSync(cwd)!==path.join(fs.realpathSync(profile),meta.dir,'work'))throw Error('工作区路径已改变')
 if(action==='open')return require('electron').shell.openPath(cwd)
 if(action!=='test'||fingerprint(cwd)!==meta.hash)throw Error('工作区内容已改变，需重新授权')
 const env={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,NODE_NO_WARNINGS:'1'}
 let log=''
 for(const k of [...meta.tests,'acceptance.test.cjs']){
 if(!/^[a-z0-9_][a-z0-9_./-]*$/i.test(k)||k.includes('..'))throw Error('测试路径无效')
 log+='$ node '+k+'\n'
 try{
 const r=await exec('node',['--experimental-permission','--allow-fs-read=.',k],{cwd,env,windowsHide:true,timeout:12000,maxBuffer:200000})
 log+=r.stdout+r.stderr+'exit 0\n'
 }catch(e){return log+(e.stdout||'')+(e.stderr||e.message)+' exit '+e.code}
 }
 return log
}
module.exports={snapshot,workspace,terminal}
