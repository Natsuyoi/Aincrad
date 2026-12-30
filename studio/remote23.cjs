const {spawn,execFile}=require('node:child_process'),path=require('node:path'),net=require('node:net')
const {promisify}=require('node:util'),{setTimeout:delay}=require('node:timers/promises')
const sys=path.join(process.env.SystemRoot,'System32')
const active=new Set()
function target(v,normalize){
 const host=normalize(String(v.host||'')),username=String(v.user||''),port=Number(v.port)
 if(host.length>253||!host.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))||!Number.isInteger(port)||port<1||port>65535)throw Error('请输入有效主机和端口')
 if(v.kind==='rdp')return {host,port,kind:'rdp'}
 if(!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,62}$/.test(username))throw Error('需要 SSH 用户名')
 return {kind:'ssh',host,port,username}
}
async function rdp({host,port},approve,log,sig){
 await approve('启动 Windows 远程桌面',host+':'+port+' · 在系统窗口完成登录，不传入密码。')
 sig.throwIfAborted()
 const p=spawn(path.join(sys,'mstsc.exe'),['/prompt','/v:'+host+':'+port],{stdio:'ignore',windowsHide:false})
 await new Promise((ok,no)=>{p.once('spawn',ok);p.once('error',()=>no(Error('无法启动远程桌面')))})
 p.unref()
 log('云电脑','已交给远程桌面，登录状态由系统管理')
 return '已启动远程桌面，未验证登录'
}
async function tunnel(t,url,sig,fixture,fragments){
 const slot=net.createServer()
 await new Promise((ok,no)=>slot.once('error',no).listen(0,'127.0.0.1',ok))
 const local=slot.address().port
 await new Promise(r=>slot.close(r))
 sig.throwIfAborted()
 const dest=new URL(url),args=['-F','none','-N','-T','-a','-x','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','UpdateHostKeys=no','-o','ExitOnForwardFailure=yes','-o','ConnectTimeout=10','-o','ServerAliveInterval=10','-o','ServerAliveCountMax=2','-p',String(t.port),'-l',t.username,'-L','127.0.0.1:'+local+':127.0.0.1:'+dest.port]
 if(fixture){
  if(t.host!=='127.0.0.1'||t.port!==fixture.port)throw Error('仅允许隔离服务')
  args.push('-i',fixture.key,'-o','IdentitiesOnly=yes','-o','UserKnownHostsFile="'+fixture.known.replaceAll('\\','/')+'"')
 }
 if(!fixture && t.username==='aincrad' && t.port===Number(process.env.AINCRAD_CLOUD_PORT||0)){
  const fs=require('fs'),crypto=require('crypto')
  const dir=path.join(process.env.LOCALAPPDATA,'Aincrad-Community-SSH')
  const host=fs.readFileSync(path.join(dir,'endpoint'),'utf8').trim()
  if(t.host!==host || !net.isIPv4(host) || dest.hostname!=='127.0.0.1' || dest.port!=='8080')throw Error('专用隧道目标不匹配')
  const known=path.join(dir,'known_hosts'),key=path.join(dir,'id_ed25519')
  const [addr,type,blob,...extra]=fs.readFileSync(known,'utf8').trim().split(/\s+/)
  if(extra.length||addr!=='['+host+']:'+t.port||type!=='ssh-ed25519'||!blob||crypto.createHash('sha256').update(Buffer.from(blob,'base64')).digest('hex')!==process.env.AINCRAD_HOST_SHA256_HEX)throw Error('专用 SSH 指纹不匹配')
  args.push('-i',key,'-o','IdentitiesOnly=yes','-o','IdentityAgent=none','-o','HostKeyAlgorithms=ssh-ed25519','-o','GlobalKnownHostsFile=NUL','-o','UserKnownHostsFile="'+known.replaceAll('\\','/')+'"')
 }
 const child=spawn(path.join(sys,'OpenSSH','ssh.exe'),[...args,t.host],{windowsHide:true,stdio:['ignore','ignore','pipe']})
 active.add(child)
 let intentional=false,error='',done=false
 child.stderr.on('data',x=>error=(error+x).toLowerCase().slice(-2000))
 child.once('error',()=>{done=true})
 child.once('close',()=>{active.delete(child);done=true;sig.removeEventListener('abort',close)})
 function close(){intentional=true;if(!done)child.kill()}
 sig.addEventListener('abort',close,{once:true})
 try{
  for(let i=0;i<60;i++){
   sig.throwIfAborted()
   if(done)throw Error(/host key|host identification/.test(error)?'SSH 主机密钥未验证或已改变':/permission denied/.test(error)?'SSH 身份未获授权':fragments.some(x=>error.includes(x))?'SSH 网络不可用':'SSH 连接失败')
   const {stdout}=await promisify(execFile)(path.join(sys,'netstat.exe'),['-ano','-p','tcp'],{timeout:3000,windowsHide:true,maxBuffer:4194304})
   if(stdout.split(/\r?\n/).some(line=>{const a=line.trim().split(/\s+/);return a[1]==='127.0.0.1:'+local&&a[2]==='0.0.0.0:0'&&a.at(-1)===String(child.pid)})){
    dest.port=String(local)
    return {url:dest.href,close,alive:()=>!done,interrupted:()=>done&&!intentional}
   }
   await delay(200,undefined,{signal:sig})
  }
  throw Error('SSH 连接超时')
 }catch(e){close();throw e}
}
// Retry only an interrupted, approved page read. No model, approval or write calls in this scope.
async function readPageWithRecovery(target,url,sig,fixture,fragments,read,log){
 const pinned=Object.freeze({...target})
 for(let attempt=0;;attempt++){
  sig.throwIfAborted()
  const link=await tunnel(pinned,url,sig,fixture,fragments)
  try{
   const result=await read(link.url,link)
   sig.throwIfAborted()
   if(!link.alive())throw Error('SSH 已断开')
   if(attempt)log('SSH 恢复','已重新读取同一目标')
   return result
  }catch(error){
   // Browser failure may precede the SSH child close event.
   if(link.alive()&&!sig.aborted)await delay(250)
   const lost=link.interrupted()
   link.close()
   sig.throwIfAborted()
   if(!lost||attempt>=2)throw error
   log('SSH 重连','连接中断 · 第 '+(attempt+1)+'/2 次')
   await delay(500*2**attempt,undefined,{signal:sig})
  }
 }
}
module.exports={readPageWithRecovery,target,tunnel,rdp,stop:()=>{for(const p of active)p.kill()}}
