const {desktop,read}=require('./adapters.cjs')
const path=require('node:path')
const {backend}=require('./orchestrator.cjs')
const {randomUUID}=require('node:crypto')
const skills=['后端','前端','审查','通用']
function validate(v,models){
 const name=v.name?.trim(),persona=v.persona?.trim()
 if(!name||name.length>24||/[\r\n]/.test(name)||['asuna','Mira','Kai'].includes(name.toLowerCase()))throw Error('请使用不同的成员名称')
 if(!persona||persona.length>1000||!skills.includes(v.skill)||!models.includes(v.model))throw Error('请填写职责、人格与可用模型')
 return {name,persona,skill:v.skill,model:v.model,join:v.join===true}
}
function create({db,models,refresh}){
 db.exec('CREATE TABLE IF NOT EXISTS people17(id TEXT PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,persona TEXT,skill TEXT,model TEXT,join17 INTEGER)')
 const list=()=>db.prepare('SELECT id,name,persona,skill,model,join17 FROM people17 ORDER BY rowid').all().map(x=>({...x,join:!!x.join17}))
 function save(v){
  const m=validate(v,models()),id=v.id||'m-'+randomUUID()
  if(v.id&&!list().some(x=>x.id===id))throw Error('成员不存在')
  if(!v.id&&list().length>=48)throw Error('最多 48 位自建成员')
  if(list().some(x=>x.id!==id&&x.name.toLowerCase()===m.name.toLowerCase()))throw Error('成员已存在')
  db.prepare('INSERT INTO people17 VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,skill=excluded.skill,persona=excluded.persona,model=excluded.model,join17=excluded.join17').run(id,m.name,m.persona,m.skill,m.model,+m.join)
  refresh()
  return id
 }
 return {list,save}
}
function choose(people,services,goal){
 const available=people.filter(p=>p.join&&services.includes(p.model))
 const roles=/审查|核查|评审/.test(goal)&&!/开发|实现|前端|后端/.test(goal)?['通用','审查']:['后端','前端']
 const pool=[...available,...services.map((model,i)=>({id:i?'c':'b',name:i?'Kai':'Mira',model,skill:'通用',persona:'',builtin:true}))]
 const score=(p,i)=>p.builtin?0:(p.skill===roles[i]?20:p.skill==='通用'?8:p.skill==='审查'&&i?6:2)+Number(goal.includes(p.name))*50
 let best=-1,team=[]
 for(const a of pool)for(const b of pool){
  if(a.id===b.id||backend(a.model)===backend(b.model))continue
  const n=score(a,0)+score(b,1)
  if(n>best){best=n;team=[a,b]}
 }
 return team
}
const health=async()=>!!process.env.AINCRAD_LOCAL_MODEL
async function pet(text,signal,local=false,context=null,custom=null,onPart=null,short=false){
 if(!await health())throw Error('请先设置 AINCRAD_LOCAL_MODEL')
 const res=await fetch('http://127.0.0.1:11434/api/chat',{
  method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json'},
  body:JSON.stringify({model:process.env.AINCRAD_LOCAL_MODEL,stream:!!onPart,keep_alive:context?180:0,think:false,
    options:{num_predict:onPart?(short?20:48):context?48:160,...(context&&(!onPart||short)?{stop:short?["。","\n"]:["。"]}:{}),num_thread:2},
    messages:[{role:'system',content:(custom||'你是 Asuna。简洁回答，区分建议与已执行的操作。')+(short?'\n刚被打断，请按最新要求用一句简短中文回答，尽量八字内，不复述问题。':onPart?'\n语音模式：先用三至六字说完整结论，以句号结束。只在必要时再补充一句，不列举，不使用 Markdown。':context?'\n当前是实时语音对话，用自然中文简短回答，只说一句完整的话，最多二十个字，直接回答重点，不列举，不使用 Markdown。':'')},...(context||[]),{role:'user',content:text.trim()}]})
 })
 if(!res.ok)throw Error('local offline')
 if(onPart)return readVoice(res.body,signal,onPart,short)
 const data=await res.json(),reply=data.message?.content?.trim()
 if(!data.done||!reply||data.model!==process.env.AINCRAD_LOCAL_MODEL)throw Error('empty')
 return {text:context&&data.done_reason==="stop"&&!/[。！？.!?]$/.test(reply)?reply+"。":reply,audio:[],model:data.model,tokens:data.eval_count}

}
async function readVoice(body,signal,onPart,short=false){
 let inbox='',text='',first='',tokens=0
 const decoder=new TextDecoder()
 for await(const bytes of body){
  signal.throwIfAborted()
  inbox+=decoder.decode(bytes,{stream:true})
  if(inbox.length>131072)throw Error('voice frame')
  let pos
  while((pos=inbox.indexOf('\n'))>=0){
   const line=inbox.slice(0,pos).trim();inbox=inbox.slice(pos+1)
   if(!line)continue
   const data=JSON.parse(line)
   if(data.error||data.model!==process.env.AINCRAD_LOCAL_MODEL)throw Error('voice model')
   text+=data.message?.content||''
   if(text.length>320)throw Error('voice length')
   const split=text.trimStart().match(/^.{2,40}?[。！？；\n]|^.{3,18}?[，：]/u)
   if(!first&&split&&/[\p{L}\p{N}]/u.test(split[0])){
    first=split[0].trim()
    onPart(first)
   }
   if(data.done){
    const reply=text.trim()
    if(!reply)throw Error('empty')
    const spoken=short&&data.done_reason==='stop'&&!/[。！？.!?]$/.test(reply)?reply+'。':reply
    return {text:spoken,audio:[],model:data.model,tokens:data.eval_count,tail:first?spoken.slice(first.length).trim():''}
   }
  }
 }
 throw Error('voice stream incomplete')
}
let warmRequest,warmAt=0
function warmLocal(){
 if(!process.env.AINCRAD_LOCAL_MODEL)return Promise.resolve(false)
 if(warmAt&&performance.now()-warmAt<90000)return Promise.resolve(true)
 if(!warmRequest)warmRequest=fetch('http://127.0.0.1:11434/api/chat',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({model:process.env.AINCRAD_LOCAL_MODEL,messages:[{role:'user',content:'就绪'}],options:{num_predict:1,num_thread:2},think:false,keep_alive:180,stream:false})
 }).then(async res=>{const data=await res.json();return res.ok&&data.done===true&&data.model===process.env.AINCRAD_LOCAL_MODEL}).then(ok=>{if(ok)warmAt=performance.now();return ok}).catch(()=>false).finally(()=>{warmRequest=null})
 return warmRequest
}
module.exports={choose,create,health,pet,warmLocal}
