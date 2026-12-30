const path=require('node:path'),{execFile}=require('node:child_process'),{randomUUID}=require('node:crypto')
const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
function query(data,signal){
 return new Promise((resolve,reject)=>{
  const child=execFile(exe,['-NoProfile','-NonInteractive','-File',path.join(__dirname,'desktop23.ps1')],{windowsHide:true,timeout:12000,signal,maxBuffer:256000},(err,res,stderr)=>{
   if(err)return reject(Error(/readback/.test(stderr)?'未确认回读，请检查目标，勿重复执行':'窗口或控件变化、不可访问或超时，请刷新'))
   try{resolve(JSON.parse(res.replace(/^\uFEFF/,'')))}catch{reject(Error('无有效控件数据'))}
  })
  child.stdin.on('error',()=>{})
  child.stdin.end(Buffer.from(JSON.stringify(data)).toString('base64')+'\n')
 })
}
function create(fixture){
 const cache=new Map()
 function put(x){const token=randomUUID();cache.set(token,{...x,expires:Date.now()+120000});return token}
 function get(id){const x=cache.get(id);if(!x||x.expires<Date.now())throw Error('控件已失效，请刷新');return x}
 return {
  async list(){
   cache.clear()
   const windows=fixture?[fixture]:await query({op:'list'})
   return windows.map(window=>({token:put({window}),name:window.name+' · '+window.title}))
  },
  async inspect(id){
   const {window}=get(id)
   const choices=await query({op:'inspect',window,fixture:!!fixture})
   return choices.map(action=>({token:put({window,action}),op:action.op,name:action.label||action.aid||'空白输入框',state:action.state}))
  },
  take(id,text){
   const {window,action}=get(id)
   if(!action)throw Error('请选择控件')
   if(action.op==='fill'&&(typeof text!=='string'||!text.trim()||text.length>4000||text.includes('\0')))throw Error('需要 1–4000 字文本')
   cache.delete(id)
   return {op:'apply',window,action,text:action.op==='fill'?text:'',fixture:!!fixture}
  }
 }
}
async function perform(data,approve,log,sig){
 const {window:w,action:a}=data
 const op={fill:'填入空白框',invoke:'点击按钮',toggle:'切换复选框'}[a.op]
 await approve('桌面操作 · '+op,[w.name,w.title,a.label||a.aid||'空白输入框',a.state,data.text,'控件 '+a.key].filter(Boolean).join('\n'))
 sig.throwIfAborted()
 const outcome=await query(data,sig)
 log('桌面操作',op+(outcome==='verified'?' · 已回读':' · 已提交，业务结果请在应用内核实'))
 return op+' · '+(outcome==='verified'?'回读一致':'已提交')
}
module.exports={create,perform,query}
