import {matchBotSearchText} from '../src/shared/bots/sidebar/bot-sidebar-search'
import {Search,Ellipsis,ExternalLink} from 'lucide-react'
import {Pet24} from './Pet24'
import React,{useState,useEffect} from 'react'
import {Plus,ArrowUp,MessageSquare,SlidersHorizontal} from 'lucide-react'

export function Team17({s,jump,memory,Avatar,names,jobs,hot}){
 const [form,set]=useState(null),[error,fail]=useState('')
 const update=k=>e=>set({...form,[k]:e.target.value})
 function edit(m){fail('');set(m)}
 async function save(e){
  e.preventDefault()
  try{await desk.call('person17',form);edit(null)}
  catch(e){fail(e.message.split('Error: ').pop())}
 }
 const [active,pick]=useState('a'),[menu,options]=useState(''),[query,filter]=useState(null)
 const working=id=>hot.some(j=>JSON.parse(j.trace).some(t=>t.id===id&&t.status==='生成中'))
 const members=[...['a','b','c'].map(id=>({id,name:names[id],skill:id==='a'?'个人助理 · 团队调度':jobs[id]})),...(s.people||[])]
 const selected=members.find(m=>m.id===active)||members[0]
 const shown=members.filter(m=>!query?.trim()||matchBotSearchText([m.name,m.skill,m.model].join(' '),query))
 return <section className="crew17" onKeyDown={e=>{if(e.key==='Escape'&&(menu||query!==null)){e.stopPropagation();options('');filter(null)}}}>
 <div className="hero17"><Avatar key={active} who={active} large busy={working(active)}/><span>{working(active)?'工作中':'待机'}</span></div>
 {active==='a'?<div className="voice17"><Pet24/><button data-pop24="" title="打开桌宠" onClick={()=>desk.call('petOpen')}><ExternalLink/></button></div>:<button onClick={()=>jump(null,active)}>和 {selected.name} 私聊</button>}
 <div className="row"><strong className="grow">团队成员 · {members.length}</strong><button title="搜索成员" aria-pressed={query!==null} onClick={()=>filter(query===null?'':null)}><Search/></button><button data-add17="" title="创建成员" onClick={()=>edit({name:'',skill:'通用',model:s.models[0]||'',persona:'',join:false})}><Plus/></button></div>
 {form?<form onSubmit={save}>
 <input data-name17="" required autoFocus maxLength={24} value={form.name} placeholder="名称" onChange={update('name')}/>
 <div className="row"><select aria-label="职责" value={form.skill} onChange={update('skill')}>{['后端','前端','审查','通用'].map(x=><option key={x}>{x}</option>)}</select>
 <select data-model17="" className="grow" aria-label="独立模型" value={form.model} onChange={update('model')}>{s.models.map(x=><option key={x}>{x}</option>)}</select></div>
 <textarea data-persona17="" required maxLength={1000} placeholder="人格、专长与沟通方式…" value={form.persona} onChange={update('persona')}/>
 <label><input type="checkbox" checked={form.join} onChange={e=>set({...form,join:e.target.checked})}/> 允许 Asuna 自动邀请</label>
 <small>人格会随请求发送到所选模型。仅开发服务可参与组队。</small>
 {error&&<small role="alert">{error}</small>}
 <div className="row"><button type="button" onClick={()=>edit(null)}>取消</button><button className="tint" data-save17="" disabled={!s.models.includes(form.model)}>保存成员</button></div>
 </form>:<>
 {query!==null&&<input type="search" autoFocus value={query} aria-label="搜索成员" placeholder="姓名、职责或模型" onChange={e=>filter(e.target.value)}/>}
 {!shown.length&&<small>没有匹配的成员</small>}
 {shown.map(m=><div key={m.id}>
 <div className="member17" data-active={active===m.id}>
 <button onClick={()=>{pick(m.id);options('')}} aria-pressed={active===m.id}><Avatar who={m.id}/><span><b>{m.name}</b><small>{m.skill}{m.model?' · '+m.model:''}{working(m.id)?' · 工作中':''}</small></span></button>
 <button aria-expanded={menu===m.id} title={m.name+' 的操作'} onClick={()=>options(menu===m.id?'':m.id)}><Ellipsis/></button></div>
 {menu===m.id&&<div className="row"><button data-chat17="" onClick={()=>jump(null,m.id)}>私聊</button><button onClick={()=>memory(m.id)}>记忆</button>{m.persona&&<button data-edit17="" onClick={()=>edit(m)}>编辑</button>}</div>}
 </div>)}</>}
 </section>
}
