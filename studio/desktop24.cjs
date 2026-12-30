const {execFile}=require('node:child_process'),path=require('node:path')
let job
function stop(owner){if(job&&(!owner||job.owner===owner))job.child.kill()}
function run(owner,mode,text=''){
 if(job)return Promise.reject(Error('语音正在使用'))
 return new Promise((resolve,reject)=>{
 const child=execFile(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
 ['-NoProfile','-NonInteractive','-File',path.join(__dirname,'voice.ps1'),mode],
 {windowsHide:true,timeout:30000,maxBuffer:12*1024*1024},(err,out)=>{
 if(job?.child===child)job=null
 if(err)return reject(Error('请检查 Windows 中文语音组件与设备权限'))
 resolve(Buffer.from(out.trim(),'base64'))
 })
 job={owner,child};child.stdin.on('error',()=>{});child.stdin.end(Buffer.from(text).toString('base64')+'\n')
 })
}
module.exports={stop,microphones:async()=>[],listen:async(owner,fixture)=>(await run(owner,fixture?'fixture':'listen')).toString('utf8'),speak:(owner,text)=>run(owner,'speak',text)}

module.exports.decode=async(owner,pcm)=>(await run(owner,'pcm',pcm)).toString('utf8')
