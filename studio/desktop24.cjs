const {execFile}=require('node:child_process'),path=require('node:path')
const jobs=new Map()
// Only the three built-in dashboard announcements qualify. Never cache chat or PCM.
let notices=new WeakMap()
const statusLines=['工作台目前空闲。','工作台还有任务正在执行。','工作台任务已完成，请查收。']
async function announce(owner,state){
 const index=state.running?1:state.completed?2:0
 if(jobs.has('voice'))throw Error('语音正在使用')
 let slots=notices.get(owner)
 if(!slots){slots=[];notices.set(owner,slots)}
 const hit=slots[index]
 if(hit&&performance.now()<hit.until)return Buffer.from(hit.wav)
 const wav=await run(owner,'speak',statusLines[index])
 if(wav.length>44&&wav.length<=512*1024&&wav.toString('ascii',0,4)==='RIFF'&&wav.toString('ascii',8,12)==='WAVE')
  slots[index]={wav:Buffer.from(wav),until:performance.now()+60000}
 return wav
}
function stop(owner){
 if(owner)notices.delete(owner)
 else notices=new WeakMap()
 for(const job of jobs.values())if(!owner||job.owner===owner)job.cancel()
}
function run(owner,mode,text='',signal){
 if(signal?.aborted)return Promise.reject(Error('已停止'))
 const lane=mode==='speak'?'voice':'input'
 if(jobs.has(lane))return Promise.reject(Error('语音正在使用'))
 return new Promise((resolve,reject)=>{
 // Release the lane before notifying callers. Late callbacks cannot clear its successor.
 const release=()=>{
  if(jobs.get(lane)!==job)return false
  jobs.delete(lane)
  signal?.removeEventListener('abort',job.cancel)
  return true
 }
 const job={owner,cancel(){
  if(!release())return
  child.kill()
  reject(Error('已停止'))
 }}
 const child=execFile(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
 ['-NoProfile','-NonInteractive','-File',path.join(__dirname,'voice.ps1'),mode],
 {windowsHide:true,timeout:30000,maxBuffer:12*1024*1024},(err,out)=>{
 if(!release())return
 if(err)return reject(Error('请检查 Windows 中文语音组件与设备权限'))
 resolve(Buffer.from(out.trim(),'base64'))
 })
 trackExit15(child)
 jobs.set(lane,job);signal?.addEventListener('abort',job.cancel,{once:true});child.stdin.on('error',()=>{});child.stdin.end(Buffer.from(text).toString('base64')+'\n')
 })
}
module.exports={stop,announce,microphones:async()=>[],listen:async(owner,fixture)=>(await run(owner,fixture?'fixture':'listen')).toString('utf8'),speak:(owner,text,signal)=>run(owner,'speak',text,signal)}

module.exports.decode=async(owner,pcm)=>(await run(owner,'pcm',pcm)).toString('utf8')

// A killed child can still own pending Windows pipe completions until close.
const children15=new Set()
function trackExit15(child){
 const closed=new Promise(resolve=>child.once('close',resolve))
 children15.add(closed)
 closed.then(()=>children15.delete(closed))
}
module.exports.drain15=()=>{
 if(!children15.size)return null
 return new Promise(resolve=>{
  const timeout=setTimeout(()=>resolve(false),4500)
  Promise.all([...children15]).then(()=>{clearTimeout(timeout);setImmediate(()=>resolve(true))})
 })
}
