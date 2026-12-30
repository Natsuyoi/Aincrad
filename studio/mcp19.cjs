const path=require('node:path')
const {spawn}=require('node:child_process')
const {desktop}=require('./adapters.cjs')
const version='2025-06-18'
function endpoint(raw){
 if(!/^http:\/\/127\.0\.0\.1:[1-9]\d{3,4}\/mcp(?:\/[a-zA-Z0-9_-]{1,40})?$/.test(raw)||Number(new URL(raw).port)<1024)throw Error('仅支持 http://127.0.0.1:端口/mcp')
 return raw
}
function stdio(signal){
 const child=spawn(process.execPath,[path.join(desktop,'server.cjs')],{
  windowsHide:true,cwd:desktop,env:{SystemRoot:process.env.SystemRoot,ELECTRON_RUN_AS_NODE:'1'},stdio:['pipe','pipe','ignore']
 })
 let pending,buf='',dead=false
 const close=()=>{dead=true;pending?.reject(Error('本机 MCP 已断开'));child.kill()}
 child.once('error',close);child.once('close',close);child.stdin.on('error',close)
 signal.addEventListener('abort',close,{once:true})
 child.stdout.setEncoding('utf8').on('data',s=>{
  buf+=s
  if(buf.length>128000)return close()
  while(buf.includes('\n')){
   const end=buf.indexOf('\n')
   try{pending.resolve(JSON.parse(buf.slice(0,end)));pending=null}catch{return close()}
   buf=buf.slice(end+1)
  }
 })
 return {close:()=>{signal.removeEventListener('abort',close);close()},send(message){
  if(dead)throw Error('本机 MCP 不可用')
  const result=message.id?new Promise((resolve,reject)=>pending={resolve,reject}):null
  child.stdin.write(JSON.stringify(message)+'\n')
  return result
 }}
}
function http(url,signal){
 endpoint(url)
 let session
 const headers=()=>({'content-type':'application/json',accept:'application/json, text/event-stream','MCP-Protocol-Version':version,...session?{'Mcp-Session-Id':session}:{}})
 return {async close(){
  if(session)await fetch(url,{method:'DELETE',headers:headers(),redirect:'error',signal:AbortSignal.timeout(1500)}).then(r=>r.body?.cancel()).catch(()=>{})
 },async send(msg){
  const r=await fetch(url,{method:'POST',redirect:'error',headers:headers(),body:JSON.stringify(msg),signal})
  if(!r.ok){await r.body?.cancel();throw Error('MCP HTTP '+r.status)}
  if(msg.method==='initialize')session=r.headers.get('mcp-session-id')
  if(!msg.id){await r.body?.cancel();return}
  const stream=r.headers.get('content-type')?.includes('text/event-stream')
  let buf='',size=0
  for await(const part of r.body.pipeThrough(new TextDecoderStream())){
   size+=part.length;if(size>128000)throw Error('响应过大')
   buf+=part
   if(stream){
    const frames=buf.split(/\r?\n\r?\n/);buf=frames.pop()
    for(const frame of frames){
     const data=frame.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5)).join('\n')
     if(!data)continue
     const obj=JSON.parse(data)
     if(obj.id===msg.id)return obj
    }
   }
  }
  if(stream)throw Error('无匹配响应')
  return JSON.parse(buf)
 }}
}
async function connect(url,signal,normalize,action){
 const limit=AbortSignal.any([signal,AbortSignal.timeout(15000)])
 limit.throwIfAborted()
 const client=url?http(url,limit):stdio(limit)
 let id=0
 async function rpc(method,params={},notify=false){
  limit.throwIfAborted()
  const msg={jsonrpc:'2.0',method,params}
  if(!notify)msg.id=++id
  const reply=await client.send(msg)
  if(notify)return
  if(!reply||reply.jsonrpc!=='2.0'||reply.id!==id||reply.error||!reply.result)throw Error('MCP 请求未成功：'+method)
  return method==='tools/list'?normalize(reply,new Set([id])).result:reply.result
 }
 try{
  const init=await rpc('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'Aincrad',version:'2.0.0'}})
  if(init.protocolVersion!==version||!init.capabilities?.tools)throw Error('MCP 版本或工具能力不兼容')
  await rpc('notifications/initialized',{},true)
  const {tools}=await rpc('tools/list')
  if(!Array.isArray(tools)||!tools.length||tools.length>32)throw Error('仅支持 1–32 项工具')
  return await action(tools,rpc)
 }finally{await client.close()}
}
module.exports={connect,endpoint}
