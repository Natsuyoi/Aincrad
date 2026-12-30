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
async function pet(text,signal,local=false,context=null,custom=null){
 if(!await health())throw Error('请先设置 AINCRAD_LOCAL_MODEL')
 const res=await fetch('http://127.0.0.1:11434/api/chat',{
  method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json'},
  body:JSON.stringify({model:process.env.AINCRAD_LOCAL_MODEL,stream:false,keep_alive:context?30:0,think:false,
    options:{num_predict:context?48:160,...(context?{stop:["。"]}:{}),num_thread:2},
    messages:[{role:'system',content:(custom||'你是 Asuna。简洁回答，区分建议与已执行的操作。')+(context?'\n当前是实时语音对话，用自然中文简短回答，只说一句完整的话，最多二十个字，直接回答重点，不列举，不使用 Markdown。':'')},...(context||[]),{role:'user',content:text.trim()}]})
 })
 if(!res.ok)throw Error('local offline')
 const data=await res.json(),reply=data.message?.content?.trim()
 if(!data.done||!reply||data.model!==process.env.AINCRAD_LOCAL_MODEL)throw Error('empty')
 return {text:context&&data.done_reason==="stop"&&!/[。！？.!?]$/.test(reply)?reply+"。":reply,audio:[],model:data.model,tokens:data.eval_count}

}
module.exports={choose,create,health,pet}
