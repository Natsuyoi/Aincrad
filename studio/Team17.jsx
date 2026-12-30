import {Pet24} from './Pet24'
import React,{useState,useEffect} from 'react'
import {Plus,ArrowUp,MessageSquare,SlidersHorizontal} from 'lucide-react'

export function Team17({s,jump,memory}){
 const [form,set]=useState(null),[error,fail]=useState('')
 const update=k=>e=>set({...form,[k]:e.target.value})
 function edit(m){fail('');set(m)}
 async function save(e){
  e.preventDefault()
  try{await desk.call('person17',form);edit(null)}
  catch(e){fail(e.message.split('Error: ').pop())}
 }
 return <section className="crew17">
 <Pet24/>
 <div className="row"><strong className="grow">我的成员</strong><button data-add17="" onClick={()=>edit({name:'',skill:'通用',model:s.models[0]||'',persona:'',join:false})}><Plus/>创建</button></div>
 {form?<form onSubmit={save}>
 <input data-name17="" required autoFocus maxLength={24} value={form.name} placeholder="名称" onChange={update('name')}/>
 <div className="row"><select aria-label="职责" value={form.skill} onChange={update('skill')}>{['后端','前端','审查','通用'].map(x=><option key={x}>{x}</option>)}</select>
 <select data-model17="" className="grow" aria-label="独立模型" value={form.model} onChange={update('model')}>{s.models.map(x=><option key={x}>{x}</option>)}</select></div>
 <textarea data-persona17="" required maxLength={1000} placeholder="人格、专长与沟通方式…" value={form.persona} onChange={update('persona')}/>
 <label><input type="checkbox" checked={form.join} onChange={e=>set({...form,join:e.target.checked})}/> 允许 Nova 自动邀请</label>
 <small>人格会随请求发送到所选模型。仅开发服务可参与组队。</small>
 {error&&<small role="alert">{error}</small>}
 <div className="row"><button type="button" onClick={()=>edit(null)}>取消</button><button className="tint" data-save17="" disabled={!s.models.includes(form.model)}>保存成员</button></div>
 </form>:(s.people||[]).map(m=><div className="person" key={m.id}>
 <button className="grow" title="成员记忆" onClick={()=>memory(m.id)}><strong>{m.name}</strong><small>{m.skill} · {m.model}{m.join?' · 可邀请':''}</small></button>
 <button title="编辑" data-edit17="" onClick={()=>edit(m)}><SlidersHorizontal/></button><button title="私聊" data-chat17="" onClick={()=>jump(null,m.id)}><MessageSquare/></button></div>)}
 <small>内置成员</small>
 </section>
}
