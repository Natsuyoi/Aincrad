// Fixed operations only: repository text and model responses never become shell input.
const path=require('path'),crypto=require('crypto')
const {env}=require('./stack6.cjs')
const commands={
 summary:'git --no-pager diff --no-ext-diff --no-textconv --shortstat HEAD --',
 files:'git --no-pager diff --no-ext-diff --no-textconv --name-only HEAD --',
 stats:'git --no-pager diff --no-ext-diff --no-textconv --stat HEAD --',
 check:'git --no-pager diff --no-ext-diff --no-textconv --check HEAD --',
 status:'git --no-optional-locks status --porcelain --untracked-files=normal'
}
module.exports=function inspect(dir,signal,note,choose){
 signal.throwIfAborted()
 const marker='A'+crypto.randomBytes(9).toString('hex')
 const term=require('./native11/lib/index.js').spawn(path.join(process.env.SystemRoot,'System32','cmd.exe'),['/d','/q','/k'],{cwd:dir,cols:170,rows:35,useConpty:true,useConptyDll:true,env:{...env,PROMPT:marker,NoDefaultCurrentDirectoryInExePath:'1'}})
 return new Promise((resolve,reject)=>{
 let text='',step='',closed=false,finished=false
 const records=[]
 let timer=setTimeout(()=>stop(Error('终端检查超时')),22000)
 function stop(e){
 if(closed)return
 closed=true;clearTimeout(timer);signal.removeEventListener('abort',abort)
 if(e){term.kill();reject(e)}else resolve(records)
 }
 function abort(){stop(Error('终端检查取消'))}
 signal.addEventListener('abort',abort,{once:true})
 term.onExit(({exitCode})=>stop(finished&&exitCode===0?null:Error('终端异常退出 '+exitCode)))
 let next=[]
 term.onData(async chunk=>{
 if(closed||finished)return
 text=(text+chunk).slice(-64000)
 const clean=text.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g,'').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'')
 if(!clean.includes(marker))return
 const result=clean.split(marker)[0].replace(/^.*?echo FAIL13\s*/s,'').trim()
 text=''
 if(step){
 const failed=!result.endsWith('OK13')
 const line=commands[step]+'\n'+result.replace(/(?:OK13|FAIL13)\s*$/,'').trim().slice(0,1100)
 records.push(line)
 note('终端 · '+step,line,failed?'异常':'完成')
 if(failed&&step!=='check')return stop(Error('Git 终端检查失败'))
 if(step==='files'){
 clearTimeout(timer)
 let action
 try{action=await choose?.(line)}catch(e){return stop(e)}
 if(closed)return
 next=require('./policy14.cjs').plan(true,action,result)
 timer=setTimeout(()=>stop(Error('终端检查超时')),22000)
 step=next.shift()
 }else if(next.length)step=next.shift()
 else if(step==='check'&&failed)step='status'
 else {finished=true;term.write('exit 0\r');return}
 }else step='files'
 term.write(commands[step]+' && echo OK13 || echo FAIL13\r')
 })
 })
}
