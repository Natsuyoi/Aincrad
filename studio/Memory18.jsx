import React,{useState,useEffect} from 'react'
import {BookOpen,Users,Plus,Pin,Pencil,Trash2,RefreshCw,Search} from 'lucide-react'
const kb=v=>desk.call('kb18',v)
export function Memory18({s,names,member,S,note,U,project,confirmOp,ask}){
 const [library,L]=useState(false),[pid,D]=useState(project||s.projects[0]?.id||'')
 const [query,Q]=useState(''),[draft,T]=useState(''),[busy,B]=useState(false),[message,M]=useState('')
 const [data,A]=useState({rows:[],count:0}),[page,G]=useState(0)
 const [kind28,Kind28]=useState('all')
 const [edit,Edit]=useState(null)
 const [undo27,Undo27]=useState(null)
 useEffect(()=>{Edit(null);Undo27(null);Kind28("all")},[member,library])
 useEffect(()=>{
  if(!undo27)return
  const timer=setTimeout(()=>Undo27(null),60000)
  return ()=>clearTimeout(timer)
 },[undo27])
 const auto=!s.disabled18?.includes(member)
 const rows=library?data.rows:s.notes.filter(n=>n.member===member&&
  (kind28==='all'||(kind28==='pinned'?n.pin:n.kind==='已纠正'))&&n.body.toLowerCase().includes(query.trim().toLowerCase()))
 useEffect(()=>{
  if(!library||!pid)return
  let live=true
  const timer=setTimeout(()=>kb({op:'browse',project:pid,q:query.trim(),page}).then(r=>{if(live)A(r)},()=>{if(live)M('无法读取此项目')}),100)
  return ()=>{live=false;clearTimeout(timer)}
 },[s,library,pid,query,page])
 function reset(){Q('');G(0);M('');A({rows:[],count:0})}
 async function act(op,v={}){
  B(true);M('')
  try{
   const result=await kb({op,project:pid,member,...v})
   if(op==='index'){reset();M('已索引 '+result+' 段 · '+s.projects.find(p=>p.id===pid)?.name)}
   if(op==='correct'){
    Edit(null)
    Undo27(v===undo27?null:{id:v.id,member:v.member,expected:v.body.trim(),body:v.expected})
    M(v===undo27?'已恢复原文，仍保留置顶':'已纠正并置顶，取消置顶后允许自动更新')
   }
   if(op==='share'){T('');reset()}
   if(op==='clear'||op==='remove')reset()
  }catch(e){M(e.message.split('Error: ').pop())}
  finally{B(false)}
 }
 async function add(){
  if(library)return act('share',{body:draft})
  try{await desk.call('note',{member,body:note});U('');reset()}catch{M('保存失败')}
 }
 return <div className="kb18">
 <div className="switch18">{['个人记忆','项目知识'].map((title,i)=><button key={title} disabled={busy} data-scope18={i} className={library===!!i?'selected':''} onClick={()=>{L(!!i);reset()}}>{i?<Users/>:<BookOpen/>}{title}</button>)}</div>
 {library&&!s.projects.length?<small>打开一个 Git 项目后，即可建立知识库。</small>:<>
 {library?<><select aria-label="知识库项目" disabled={busy} value={pid} onChange={e=>{D(e.target.value);T('');reset()}}>{s.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 <div className="row"><button data-index18="" className="tint" disabled={busy} onClick={()=>act('index')}><RefreshCw/>{busy?'处理中':'更新索引'}</button><small className="grow">{data.count} 段</small><button disabled={busy} onClick={()=>confirmOp('移除文档索引？保留团队约定。',()=>act('clear'))}>清除</button></div>
 <small>读取已提交的 README.md 和 docs/*.md。仅本项目可引用，发送前确认。</small>
 <button className="tint" data-ask18="" disabled={busy||!data.count} onClick={()=>ask(pid,member)}><BookOpen/>向 {names[member]} 提问</button>
 {data.stale&&<strong>项目已更新，请重新索引。</strong>}</>:<>
 <select aria-label="记忆归属" value={member} onChange={e=>{S(e.target.value);U('');reset()}}>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
 <label className="row"><span className="grow">自动记住偏好与约定</span><input data-auto18="" type="checkbox" checked={auto} disabled={busy} onChange={()=>act('auto',{enabled:!auto})}/></label>
 <small>只从与该成员的私聊提取。置顶后不自动覆盖；团队不会读取。</small></>}
 <div className="entry18"><textarea maxLength={500} data-entry18="" value={library?draft:note} onChange={e=>(library?T:U)(e.target.value)} placeholder={library?'添加团队约定…':'让 '+names[member]+' 记住…'}/><button data-add18="" disabled={busy||!(library?draft:note).trim()} onClick={add}><Plus/>{library?'共享至项目':'保存'}</button></div>
 {message&&<small role="status">{message}</small>}
 {!library&&!edit&&undo27?.member===member&&undo27&&<button disabled={busy} onClick={()=>act('correct',undo27)}>恢复纠正前的原文</button>}
 <label className="query18"><Search/><input data-query18="" placeholder={library?'检索文档和约定':'搜索个人记忆'} value={query} onChange={e=>{Q(e.target.value);G(0)}}/></label>
 {!library&&<div className="row"><select aria-label="记忆分类" disabled={busy||!!edit} value={kind28} onChange={e=>Kind28(e.target.value)}><option value="all">全部记忆</option><option value="pinned">仅置顶</option><option value="fixed">已纠正</option></select><small>{rows.length} 条</small></div>}
 {!rows.length&&<small>{query?'没有匹配的内容':library?'暂无项目知识':'暂无记忆'}</small>}
 {rows.map(n=><section key={n.id} data-result18="">
 <div className="row"><small className="grow">{library?n.source+(n.commit18?' · '+n.commit18.slice(0,7):''):n.kind==='已纠正'?'手动 · 已纠正':n.kind?'自动 · '+n.kind:'手动'}</small>
 {!library&&<button title="纠正记忆" disabled={busy} onClick={()=>Edit({id:n.id,member,expected:n.body,body:n.body})}><Pencil/></button>}
 {!library&&<button title={n.pin?'取消置顶':'置顶'} className={n.pin?'tint':''} onClick={()=>act('pin',{id:n.id})}><Pin/></button>}
 <button title="移除" onClick={()=>confirmOp('移除此条内容？',()=>library?act('remove',{id:n.id}):desk.call('forget',n.id))}><Trash2/></button></div>
 {!library&&edit?.member===member&&edit?.id===n.id?<div>
 <textarea aria-label="纠正记忆" maxLength={500} disabled={busy} value={edit.body} onChange={ev=>Edit({...edit,body:ev.target.value})}/>
 <div className="row"><button disabled={busy||!edit.body.trim()||edit.body.trim()===edit.expected} onClick={()=>act('correct',edit)}>保存并置顶</button>
 <button disabled={busy} onClick={()=>Edit(null)}>取消</button></div></div>:n.body.length>120?<details><summary>{n.body.slice(0,68).replace(/[|#*]/g,' ').trim()}…</summary><p>{n.body.split('\n').filter(x=>!/^\|[-:| ]+\|$/.test(x)).map(x=>x.replace(/^#+\s*/,'').replace(/^\||\|$/g,'').replaceAll('|',' · ')).join('\n')}</p></details>:<p>{n.body}</p>}</section>)}
 {library&&!query&&data.count>40&&<div className="row"><button disabled={!page} onClick={()=>G(page-1)}>上一页</button><button disabled={40*(page+1)>=data.count} onClick={()=>G(page+1)}>下一页</button></div>}
 </>}
 </div>
}
