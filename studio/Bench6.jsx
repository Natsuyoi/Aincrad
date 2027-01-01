import {Seam,scope} from './Seam16'
import {Globe,FlaskConical,GitCompare,PanelBottom,TerminalSquare} from 'lucide-react'
import {Terminal as Xterm} from '../src/packages/xterm/src/browser/public/Terminal'
import {FitAddon} from '../src/packages/xterm/addons/addon-fit/src/FitAddon'
import '../src/packages/xterm/css/xterm.css'
import React,{useState,useEffect,useRef} from 'react'
const call=(action,v)=>window.desk.call('bench.'+action,v)
// Orca worktree-status-rollup: surface actionable states before background activity.
export function laneActivity(s,target){
 if(target.lane&&!target.task)return ''
 const thread=!target.task&&target.project&&localStorage.getItem(scope+'agent12:'+target.project)
 const rows=s.tasks.filter(j=>target.task?j.id===target.task:thread&&j.thread===thread)
 if(!rows.length)return ''
 if(rows.some(j=>j.status==='completed'&&j.answer?.startsWith('待审批')))return '待审批'
 if(rows.some(j=>j.status==='dispatched'&&s.reviews15?.[j.id]))return '等待继续'
 if(rows.at(-1).status==='failed')return '失败'
 if(rows.some(j=>j.status==='dispatched'))return '执行中'
 if(rows.some(j=>j.status==='ready'))return '排队中'
 return rows.at(-1).status==='completed'?'已完成':''
}
function patchStats(patch){
 let plus=0,minus=0,hunk=false
 for(const line of patch.split('\n')){
  if(line.startsWith('diff --git '))hunk=false
  if(line.startsWith('@@ '))hunk=true
  if(hunk&&line.startsWith('+'))plus++
  if(hunk&&line.startsWith('-'))minus++
 }
 return {plus,minus}
}
export function conflicts30(text){
 // Parse complete regions only; malformed or nested markers require manual editing.
 const parts=[]
 let h=null
 for(const m of text.matchAll(/^(<{7}|[|]{7}|={7}|>{7})(?:[ \t][^\r\n]*)?\r?(?:\n|$)/gm)){
  const mark=m[1][0],end=m.index+m[0].length
  if(mark==='<'&&!h){h={index:m.index,start:end};continue}
  if(!h)return null
  if(mark==='|'&&!h.base&&!h.right){h.base=m.index;h.baseStart=end;continue}
  if(mark==='='&&!h.right){h.separator=m.index;h.stop=h.base??m.index;h.right=end;continue}
  if(mark==='>'&&h.right){
   parts.push({...h,end,ancestor:h.baseStart?text.slice(h.baseStart,h.separator):null,left:text.slice(h.start,h.stop),incoming:text.slice(h.right,m.index)})
   h=null;continue
  }
  return null
 }
 return h?null:parts
}
export function Bench({assistant,activity20='',models=[],target,close,compose,minimize,switcher}){
 const [w,W]=useState(null),[doc,D]=useState(null),[text,T]=useState(''),[filter,F]=useState(''),[out,O]=useState(''),[busy,B]=useState(false),[pair,P]=useState(['','']),[err,E]=useState('')
 const [status,setStatus]=useState(null),[query,Query]=useState(''),[exits,Exits]=useState({})
 function refreshGit(filter=query,page=0,group=status?.group||'all'){job(async()=>{const next=await call('status',{id:w.id,filter,page,group});Query(filter);setStatus(next)})}
 const [split,Split]=useState(false)
 const tools=useRef({}),restarts=useRef({})
 const ref=useRef(),[slots,Slots]=useState([]),[slot,Slot]=useState(-1),[url,Url]=useState(''),[show,Show]=useState(false),[stamp,Stamp]=useState(0),[loading,Loading]=useState(false)
 const drag=useRef(null),tickets=useRef({}),captures=useRef({}),history14=useRef({})
 const [history,History]=useState(null)
 const [base34,Base34]=useState('main'),[plan34,Plan34]=useState(null),[result34,Result34]=useState('')
 function move34(i,j){
  const rows=plan34.rows.slice(),[r]=rows.splice(i,1)
  if(j>=0)rows.splice(j,0,r)
  Plan34({...plan34,rows})
 }
 const [detail33,Detail33]=useState('')
 function inspect33(sha){job(async()=>Detail33(await call('detail33',{id:w.id,sha})))}
 const [log32,Log32]=useState(''),[part32,Part32]=useState(null),[find32,Find32]=useState('')
 useEffect(()=>{Detail33('');Log32('');Part32(null);Find32('')},[w?.id,status])
 const [merge,Merge]=useState(null)
 const [which30,Which30]=useState(0),[undo30,Undo30]=useState(null)
 const parts30=React.useMemo(()=>merge&&doc?.file===merge.file?conflicts30(text):[],[text,merge,doc?.file])
 const index30=Math.min(which30,Math.max(0,(parts30?.length||0)-1))
 const hunk=parts30?.[index30]
 function jump30(i){
  const part=parts30[i],el=editor28.current
  if(!part||!el)return
  Which30(i);el.focus()
  const pos=text.slice(0,part.index).replace(/\r\n/g,'\n')
  el.setSelectionRange(pos.length,pos.length)
  el.scrollTop=Math.max(0,(pos.split('\n').length-3)*(parseFloat(getComputedStyle(el).lineHeight)||20))
 }
 function choose13(i){
  if(!hunk)return
  const next=text.slice(0,hunk.index)+(i===3?hunk.left+hunk.incoming:i===1?hunk.left:hunk.incoming)+text.slice(hunk.end)
  Undo30({before:text,after:next,file:doc.file,index:index30});T(next);Which30(Math.min(index30,Math.max(0,parts30.length-2)))
 }
 function conflict13(file){job(async()=>{
  const data=await call('conflict13',{id:w.id,file})
  Which30(0);Undo30(null);D({...data,file});Merge({...data,file});T(data.text);setStatus(null);showFiles(false)
 })}
 function moved(i){
  delete tickets.current[i]
  const fallback=slots.find(n=>n!==i&&n===partner)??slots.find(n=>n!==i)??-1
  Slots(prev=>prev.filter(n=>n!==i));Slot(prev=>prev===i?fallback:prev);Partner(prev=>prev===i||prev===fallback?null:prev)
 }
 function drop13(ev){
  const token=ev.dataTransfer.getData('application/x-aincrad-terminal')
  if(!token||drag.current!=null)return
  ev.preventDefault()
  job(async()=>{
   const i=[0,1,2,3].find(n=>!slots.includes(n))
   if(i==null)throw Error('请先腾出一个终端位置')
   const next=await call('take13',{id:w.id,slot:i,token})
   if(split&&slot>=0&&slots.includes(slot))Partner(slot)
   history14.current[i]=next.history;tools.current[i]=next.tool;tickets.current[i]=next.token
   Exits(prev=>({...prev,[i]:undefined}));Slots(prev=>[...prev,i]);Slot(i)
  })
 }
 const [branches,Branches]=useState(null),[branch,Branch]=useState(''),[review,Review]=useState(null),[message,Message]=useState(''),[stale,Stale]=useState(false)
 const publish=()=>localStorage.setItem('lane11:'+w.id,crypto.randomUUID())
 useEffect(()=>{
  if(!w)return
  function changed(e){
   if(e.key!=='lane11:'+w.id)return
   Stale(true);History(null);Review(null);Branches(null);setStatus(null)
  }
  window.addEventListener('storage',changed)
  return ()=>window.removeEventListener('storage',changed)
 },[w])
 function manage(op,extra={}){job(async()=>{
  if(dirty)throw Error('请先保存编辑器中的改动')
  if(op==='review11'){Focus28('');Review(await call(op,{id:w.id}));return}
  if(op!=='branches11'){
   await call(op,{id:w.id,oid:branches?.oid,...extra})
   publish();Review(null);Branch('')
   History(null);if(op==='commit11')Message('')
  }
  const updated=await call('open',target)
  if(updated.id!==w.id)throw Error('副本已变更，请重新打开')
  W(updated)
  if(op==='switch11'||stale){D(null);T('')}
  Stale(false)
  Branches(await call('branches11',{id:w.id}))
  setStatus(await call('status',{id:w.id,filter:query}))
 })}
 const [partner,Partner]=useState(null)
 const others=slots.filter(i=>i!==slot)
 const lane20=target.task?'交付工作树':target.lane?'独立副本 '+target.lane:'主工作区'
 const diff22=useRef(null)
 function moveFile31(step){
  const root=diff22.current
  const files=Array.from(root?.querySelectorAll('[data-file27]')||[])
  if(!files.length)return
  const last=root.querySelector('[data-selected22]')
  const i=files.findLastIndex(f=>f===last||last&&(f.compareDocumentPosition(last)&Node.DOCUMENT_POSITION_FOLLOWING))
  const target=files[i<0?(step>0?0:files.length-1):(i+files.length+step)%files.length]
  last?.removeAttribute('data-selected22')
  target.setAttribute('data-selected22','')
  target.focus();target.scrollIntoView({block:'nearest'})
  Position29('文件 '+(files.indexOf(target)+1)+' / '+files.length)
  Focus28(target.textContent.trim().split(' b/').pop())
 }
 function nextHunk22(step){
  const root=diff22.current,items=Array.from(root?.querySelectorAll('[data-hunk22]')||[])
  if(!items.length)return
  const current=document.activeElement
  if(current?.hasAttribute('data-file27')){
   const found=items.findIndex(x=>current.compareDocumentPosition(x)&Node.DOCUMENT_POSITION_FOLLOWING)
   const target=items[((found<0?items.length:found)+(step<0?-1:0)+items.length)%items.length]
   target.focus();target.scrollIntoView({block:'nearest'});return
  }
  const i=items.indexOf(current)
  const pos=i<0?(step>0?0:items.length-1):(i+step+items.length)%items.length
  items[pos].focus()
  items[pos].scrollIntoView({block:'nearest'})
 }
 const [focus28,Focus28]=useState('')
 const [position29,Position29]=useState('')
 useEffect(()=>{
  Position29('')
  if(!review)return
  const frame=requestAnimationFrame(()=>{
   const root=diff22.current
   const first=root?.querySelector('[data-hunk22]')
   if(!first||root.contains(document.activeElement))return
   root.scrollTop=Math.max(0,first.getBoundingClientRect().top-root.getBoundingClientRect().top+root.scrollTop-42)
  })
  return ()=>cancelAnimationFrame(frame)
 },[review])
 function navigate29(ev,i){
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey)return
  const index=slots.indexOf(i)
  const n={Home:0,End:slots.length-1,ArrowLeft:(index+slots.length-1)%slots.length,ArrowRight:(index+1)%slots.length}[ev.key]
  if(!Number.isInteger(n)||index<0)return
  ev.preventDefault();ev.stopPropagation()
  const button=ev.currentTarget.parentNode.querySelector('[data-slot="'+slots[n]+'"]')
  button?.focus();button?.click()
 }
 const stats21=React.useMemo(()=>review&&patchStats(review.patch),[review])
 const [resources24,report24]=useState(null)
 const [checking24,check24]=useState(false)
 async function inspect24(mode){
  if(checking24)return
  check24(true)
  try{report24({...await window.desk.call('cache24',mode),copies:await call('inventory32',{})})}catch(error){E(error.message)}finally{check24(false)}
 }
 const failed21=slots.filter(i=>typeof exits[i]==='number'&&exits[i]!==0)
 const side=split&&slot>=0?(others.includes(partner)?partner:others.find(i=>exits[i]==null)??others[0]):undefined
 useEffect(()=>{
  let alive=true
  call('open',target).then(async next=>{
   if(!alive)return
   const file=localStorage.getItem(scope+'file13:'+next.id)
   if(!target.task&&file&&next.files.includes(file)){
    const saved=await call('read',{id:next.id,file}).catch(()=>null)
    if(alive&&saved){D({...saved,file});T(saved.text)}
   }
   if(alive){
    try{
     const state=JSON.parse(localStorage.getItem(scope+'pane14:'+next.id))
     if(!target.task&&state){
      if(Array.isArray(state.sizes)&&state.sizes.length===3&&state.sizes.every((n,i)=>Number.isInteger(n)&&n>=[14,22,14][i]&&n<=[38,78,65][i]))Sizes(state.sizes)
      showFiles(!!state.filesOpen)
      if(state.agent&&assistant)Slot(-2)
      if(typeof state.filter==='string')F(state.filter.slice(0,160))
      if(Array.isArray(state.order))Plan(state)
     }
    }catch{}
    W(next)
   }
  }).catch(e=>{if(alive)E(e.message)})
  return ()=>{alive=false}
 },[])
 useEffect(()=>{if(w&&doc&&!target.task)localStorage.setItem(scope+'file13:'+w.id,doc.file)},[doc?.file,w?.id])
 useEffect(()=>{if(w)return ()=>{call('dispose',{id:w.id}).catch(()=>{})}},[w?.id])
 async function add(tool='PowerShell'){
 Plan(null);const i=[0,1,2,3].find(k=>!slots.includes(k))
 if(i===undefined)return
 tickets.current[i]=(await call('start',{id:w.id,slot:i,tool})).token
 Exits(prev=>({...prev,[i]:undefined}));tools.current[i]=tool
 Slots(a=>[...a,i]);Slot(i)
 }
 async function stop(which=slot){
 await call('stop',{id:w.id,slot:which})
 if(partner===which)Partner(null)
 const left=slots.filter(i=>i!==which);Slots(left);if(slot===which)Slot(left.at(-1)??-1)
 }
 async function preview(){
 if(url){Show(!show);return}
 E('');Loading(true)
 try{Url(await call('preview',{id:w.id}));Show(true)}catch(e){E(e.message)}finally{Loading(false)}
 }
 const [sizes,Sizes]=useState(()=>JSON.parse(localStorage[scope+'split11']||'[21,48,28]'))
 function resize(i,f){const next=[...sizes];next[i]=Math.max([14,22,14][i],Math.min([38,78,65][i],Math.round(f*100)));Sizes(next);localStorage[scope+'split11']=JSON.stringify(next)}
 const [filesOpen,showFiles]=useState(false),[plan,Plan]=useState(null)
 useEffect(()=>{
  if(!w||target.task)return
  const saved={sizes,filesOpen,filter,agent:slot===-2,order:slots.map(i=>tools.current[i]),active:slots.indexOf(slot),pair:slots.indexOf(partner)}
  if(!slots.length&&plan)Object.assign(saved,{order:plan.order,active:plan.active,pair:plan.pair})
  localStorage.setItem(scope+'pane14:'+w.id,JSON.stringify(saved))
 },[w?.id,sizes,filesOpen,filter,slots,slot,partner,plan])
 async function rebuild14(){
  const saved=plan
  Plan(null)
  for(const [i,tool] of saved.order.slice(0,4).entries()){
   if(!['PowerShell','Codex','DeepSeek Harness','DSH · Ollama',...models.filter(m=>m.startsWith('API · '))].includes(tool))throw Error('请重新选择可用的终端工具')
   const result=await call('start',{id:w.id,slot:i,tool})
   tickets.current[i]=result.token;tools.current[i]=tool
   Slots(prev=>[...prev,i]);Slot(i)
   if(saved.pair===i)Partner(i)
  }
  if(Number.isInteger(saved.active)&&tickets.current[saved.active])Slot(saved.active)
 }
 const editor28=useRef(null)
 const dirty=doc&&doc.text!==text
 // Keep one numeric view per lane. Never persist buffer contents or replay edits.
 React.useLayoutEffect(()=>{
  const el=editor28.current
  if(!el||!w||!doc?.hash||target.task)return
  const key=scope+'view28:'+w.id
  try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(saved?.hash===doc.hash&&saved.file===doc.file&&Number.isInteger(saved.pos)&&saved.pos>=0&&Number.isFinite(saved.y)){
    el.setSelectionRange(Math.min(saved.pos,el.value.length),Math.min(saved.pos,el.value.length))
    el.scrollTop=Math.max(0,saved.y)
   }
  }catch{}
  function keep(){
   if(el.value!==doc.text)return
   try{localStorage.setItem(key,JSON.stringify({file:doc.file,hash:doc.hash,pos:el.selectionStart,y:el.scrollTop}))}catch{}
  }
  el.addEventListener('blur',keep);window.addEventListener('pagehide',keep)
  return ()=>{keep();el.removeEventListener('blur',keep);window.removeEventListener('pagehide',keep)}
 },[w?.id,doc?.file,doc?.hash,target.task])
 useEffect(()=>{
  if(!dirty)return
  const guard=e=>{e.preventDefault();e.returnValue=false}
  window.addEventListener('beforeunload',guard)
  return ()=>window.removeEventListener('beforeunload',guard)
 },[dirty])
 function safe(){return !dirty||window.confirm('放弃未保存的修改？')}
 async function job(fn){if(busy)return;E('');B(true);try{await fn()}catch(e){E(e.message)}finally{B(false)}}
 function read(file){if(safe())job(async()=>{Merge(null);const d=await call('read',{id:w.id,file});D({...d,file});T(d.text);showFiles(false)})}
 function save(){if(dirty)job(async()=>{const hash=await call('save',{id:w.id,file:doc.file,hash:doc.hash,text});D({...doc,text,hash});publish()
 if(merge?.file===doc.file){
  const fresh=await call('conflict13',{id:w.id,file:doc.file})
  if(fresh.hash!==hash)throw Error('磁盘已变化，请重新读取')
  Merge({...fresh,file:doc.file})
 }
 ;if(url&&doc.file.startsWith('frontend/'))Stamp(x=>x+1)})}
 function action(a,file,area){job(async()=>{Slot(-1)
 O('执行中…');O(await call(a,{id:w.id,file,area}))})}
 const group=React.useMemo(()=>{
 const group=Object.create(null),needle=filter.toLowerCase()
 for(const f of w?.files||[])if(f.toLowerCase().includes(needle))(group[f.slice(0,f.lastIndexOf('/')+1)||'/']??=[]).push(f)
 return group
 },[w,filter])
 return <div className="wb6" role="dialog" aria-label="开发工作区">
 <header><button className="files16" onClick={()=>showFiles(!filesOpen)} aria-expanded={filesOpen}>文件</button>{switcher}{stale&&<button data-sync11="" disabled={busy||dirty} title="其他窗口已更新，保留未保存的编辑" onClick={()=>manage('branches11')}>{dirty?'其他窗口有更新 · 请先保存':'同步副本'}</button>}<button aria-expanded={!!status} data-git21="" title={w?.dir} disabled={busy||!w} onClick={()=>status?setStatus(null):refreshGit('')}>{status?.counts?.conflict>0?'冲突 '+status.counts.conflict+' · ':''}Git · {w?.head||'…'}</button>
 {status&&<section data-git-panel="" aria-label="Git 本地变更" className="gitPanel21">
 <div className="row"><strong>本地变更 · {status.count}</strong><div className="grow"/><button disabled={busy} onClick={()=>refreshGit(query,status.filter===query?status.page:0)}>刷新</button><button title={w.dir} data-copy7="" onClick={()=>navigator.clipboard.writeText(w.dir).catch(()=>E('无法复制当前工作树路径'))}>复制路径</button><button onClick={()=>setStatus(null)}>关闭</button></div>
 <button disabled={busy} data-history13="" aria-expanded={!!history} onClick={()=>history?History(null):job(async()=>History(await call('history13',{id:w.id})))}>{history?'收起历史':'提交历史'} · {status.label}</button>
 <button disabled={busy} onClick={()=>log32?Log32(''):job(async()=>Log32(await call('graph32',{id:w.id})))}>分支图 · 最近 50 条</button>
 {log32&&<div className="graph32 lanes33">{log32.trimEnd().split('\n').map((line,i)=>{
 const m=/^([* |/\\._-]+)([a-f0-9]{7,64}) (.*)$/.exec(line)
 if(!m)return <div key={i}><code>{line.replaceAll('|','│').replaceAll('\\','╲').replaceAll('/','╱')}</code></div>
 return <button key={i} disabled={busy} onClick={()=>inspect33(m[2])}><code>{m[1].replaceAll('*','●').replaceAll('|','│').replaceAll('\\','╲').replaceAll('/','╱')}</code><b>{m[2]}</b> {m[3]}</button>
 })}</div>}
 <details><summary>交互式变基 · 保留原分支</summary>
 <input aria-label="基线分支" value={base34} onChange={e=>{Base34(e.target.value);Plan34(null);Result34('')}}/>
 <button disabled={busy||dirty} onClick={()=>job(async()=>{Result34('');Plan34(await call('rebase34',{id:w.id,base:base34}))})}>预览提交</button>
 {plan34&&<><small>按从上到下的顺序重放，重新预览可恢复跳过项。</small>
 {plan34.rows.map(({sha,title},i)=><div key={sha}>{sha.slice(0,7)} · {title}
 <button disabled={busy||!i} onClick={()=>move34(i,i-1)}>↑</button><button disabled={busy||i===plan34.rows.length-1} onClick={()=>move34(i,i+1)}>↓</button>
 <button disabled={busy} onClick={()=>move34(i,-1)}>跳过</button></div>)}
 <button disabled={busy||dirty||!plan34.rows.length} onClick={()=>job(async()=>{Result34(await call('rebase34',{id:w.id,base:plan34.base,token:plan34.token,order:plan34.rows.map(x=>x.sha)}));Plan34(null)})}>变基到新分支</button></>}
 {result34&&<small>已创建 {result34}</small>}</details>
 {detail33&&<section><button onClick={()=>Detail33('')}>收起提交详情</button><pre className="graph32">{detail33}</pre></section>}
 {history&&<input aria-label="筛选提交" placeholder="哈希、日期或提交说明" value={find32} onChange={ev=>Find32(ev.target.value)}/>}
 {history&&<ol className="history13">{history.filter(x=>x.join(" ").toLowerCase().includes(find32.toLowerCase())).map(([sha,date,title])=><li key={sha}><button disabled={busy} onClick={()=>inspect33(sha)}><code>{sha}</code></button><span className="clip" title={title}>{title}</span><small>{date}</small></li>)}</ol>}
 {!target.task&&<div className="git11">
 <div className="row"><button disabled={busy||dirty} data-popup11="" onClick={()=>job(()=>window.desk.call('window16',{project:target.project,lane:target.lane??0}))}>另窗打开</button>
 <button data-branches11=""  disabled={busy||dirty} onClick={()=>branches?Branches(null):manage('branches11')}>{branches?'收起分支':'本地分支'}</button>
 <button disabled={busy||dirty||!status.counts.staged} data-review11="" onClick={()=>manage('review11')}>审查暂存 · {status.counts.staged}</button></div>
 {branches&&<><div className="row"><select aria-label="切换本地分支" disabled={busy||dirty||!!slots.length||!!url} value={branches.branch} onChange={e=>manage('switch11',{name:e.target.value})}>
 {branches.branch==='HEAD'&&<option value="HEAD" disabled>分离 HEAD</option>}
 {branches.names.map(n=><option key={n}>{n}</option>)}</select>
 <input aria-label="新分支名" placeholder="新分支名" value={branch} onChange={e=>Branch(e.target.value)}/><button disabled={busy||dirty||!branch.trim()} onClick={()=>manage('create11',{name:branch.trim()})}>创建</button></div>
 {!!slots.length&&<small>切换分支前请关闭当前副本的终端</small>}</>}
 {review&&<><small>{review.branch} · {review.count} 个文件 · <span className="plus">+{stats21.plus}</span> <span className="minus">−{stats21.minus}</span> · 仅提交到此副本{position29&&' · '+position29}</small>
 <div className="row"><select aria-label="跳到暂存文件" style={{maxWidth:'42%'}} value="" onChange={ev=>{
  const node=diff22.current?.querySelector('[data-file27="'+ev.target.value+'"]')
  if(node){
   diff22.current.querySelector('[data-selected22]')?.removeAttribute('data-selected22')
   node.setAttribute('data-selected22','');Position29('');node.focus();node.scrollIntoView({block:'start'})
   let add=0,del=0,hunks=0
   for(let p=node.nextElementSibling;p&&!p.hasAttribute('data-file27');p=p.nextElementSibling){
    if(p.hasAttribute('data-hunk22'))hunks++
    else if(hunks&&p.textContent.startsWith('+'))add++
    else if(hunks&&p.textContent.startsWith('-'))del++
   }
   Focus28(ev.target.selectedOptions[0].text+' · '+hunks+' 处 · +'+add+' −'+del)
  }
 }}><option value="" disabled>跳到文件</option>{review.patch.split('\n').map((line,n)=>line.startsWith('diff --git ')?<option key={n} value={n}>{line.slice(11).split(' b/').pop()}</option>:null)}</select><small className="grow">Alt + ↑↓ 差异块 · ←→ 文件</small>
 {[[-1,'上一处'],[1,'下一处']].map(([step,label])=><button key={label} onClick={()=>{
 const last=diff22.current?.querySelector('[data-selected22]')
 if(last)last.focus()
 nextHunk22(step)
 }}>{label}</button>)}</div>
 {focus28&&<small role="status">{focus28}</small>}
 <pre ref={diff22} tabIndex={0} onKeyDown={ev=>{if(ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&['ArrowLeft','ArrowRight'].includes(ev.key)){
  ev.preventDefault();ev.stopPropagation();moveFile31(ev.key==='ArrowLeft'?-1:1);return
 }if(ev.altKey&&['ArrowUp','ArrowDown'].includes(ev.key)){ev.preventDefault();ev.stopPropagation();nextHunk22(ev.key==='ArrowUp'?-1:1)}}}>{review.patch.split('\n').map((line,i)=><span key={i} {...(line.startsWith('diff --git ')?{'data-file27':i,tabIndex:-1}:{})} {...(line.startsWith('@@ ')?{'data-hunk22':'',tabIndex:-1,onFocus:ev=>{const blocks=Array.from(diff22.current.querySelectorAll('[data-hunk22]'));const file=Array.from(diff22.current.querySelectorAll('[data-file27]')).findLast(f=>f.compareDocumentPosition(ev.currentTarget)&Node.DOCUMENT_POSITION_FOLLOWING);if(file)Focus28(file.textContent.trim().split(' b/').pop());Position29('变更 '+(blocks.indexOf(ev.currentTarget)+1)+' / '+blocks.length);diff22.current.querySelector('[data-selected22]')?.removeAttribute('data-selected22');ev.currentTarget.setAttribute('data-selected22','')}}:{})} className={line.startsWith('+')?'plus':line.startsWith('-')?'minus':''}>{line+'\n'}</span>)}</pre>
 <div className="row"><input aria-label="提交说明" placeholder="提交说明" value={message} maxLength={140} onChange={e=>Message(e.target.value)}/><button disabled={busy||dirty||!message.trim()} onClick={()=>manage('commit11',{message,token:review.token})}>本地提交</button><button onClick={()=>Review(null)}>取消</button></div></>}
 </div>}
 {!!status.count&&<div className="row" data-groups8="">{[['all','全部'],['staged','已暂存'],['working','工作区'],['conflict','冲突']].map(([k,label])=><button key={k} disabled={busy} data-group8={k} style={k==='all'?undefined:{'--portion':(100*status.counts[k]/Math.max(1,status.count))+'%'}} aria-pressed={status.group===k} className={status.group===k?'tint':''} onClick={()=>refreshGit(query,0,k)}>{label} {status.counts[k]}</button>)}</div>}
 {!!status.count&&!status.matched&&<small>当前筛选没有变更</small>}
 {status.matched>60&&<div className="row" data-pages6=""><button disabled={busy||!status.page} onClick={()=>refreshGit(status.filter,status.page-1)}>上一页</button><small>{status.page*60+1}–{status.page*60+status.items.length} / {status.matched}</small><button disabled={busy||(status.page+1)*60>=status.matched} onClick={()=>refreshGit(status.filter,status.page+1)}>下一页</button></div>}
  {status.counts?.conflict>0&&<button disabled={busy} onClick={()=>refreshGit('',0,'conflict')}>只看冲突 · {status.counts.conflict}</button>}
 <small title={w.dir} data-tree7="" aria-live="polite">{status.count?("变更 "+status.count+" · "):"工作区干净 · "}{target.task?'交付工作树':target.lane?'独立副本 '+target.lane:'主工作区'} · {status.label} · {status.head}{status.tracking&&(" ↑"+status.tracking.ahead+" ↓"+status.tracking.behind)}</small>
 {!!status.count&&<form className="row gitFind5" onSubmit={e=>{e.preventDefault();refreshGit()}}><input className="grow" aria-label="筛选变更路径" placeholder="按路径筛选全部变更" value={query} maxLength={128} onChange={e=>Query(e.target.value)}/><button disabled={busy}>筛选</button>{(query||status.filter)&&<button type="button" disabled={busy} onClick={()=>refreshGit('')}>清除</button>}</form>}
 {status.filter&&<small data-matched5="">匹配 {status.matched} 项</small>}
 {!status.count&&<p>工作树干净</p>}
  {part32&&<details open className="parts32"><summary>{part32.file} · {part32.parts.length} 处</summary>
 {part32.parts.map((part,index)=><section key={index}><button disabled={busy||dirty} onClick={()=>manage('hunks32',{file:part32.file,token:part32.token,index})}>仅暂存第 {index+1} 处</button><pre>{part}</pre></section>)}</details>}
 {status.items.map(row=><div className="gitFile21" key={row.file}><code data-kind10={row.conflict?'conflict':row.code==='??'?'new':row.code[0]===' '?'working':row.code[1]===' '?'staged':'mixed'} title={row.code}>{row.conflict?'冲突':row.code==='??'?'未跟踪':row.code[0]===' '?'未暂存':row.code[1]===' '?'已暂存':'两处修改'}</code><span title={row.file}>{row.file}</span>{row.allowed&&row.conflict&&!target.task&&<button data-conflict13="" disabled={dirty||busy} onClick={()=>conflict13(row.file)}>处理冲突</button>}{w.files.includes(row.file)&&!row.code.includes('D')&&<button disabled={busy} data-open-change={row.file} onClick={()=>{setStatus(null);read(row.file)}}>打开</button>}{!target.task&&row.allowed&&!row.conflict&&row.code[1]!==' '&&!row.code.includes('D')&&<button disabled={busy||dirty} onClick={()=>manage('stage11',{file:row.file})}>暂存</button>}{row.allowed&&!row.conflict&&!target.task&&row.code[1]==='M'&&<button disabled={dirty||busy} onClick={()=>job(async()=>Part32(await call('hunks32',{id:w.id,file:row.file})))}>分块</button>}{row.allowed&&row.code!=='??'&&<button disabled={busy} data-diff-file={row.file} onClick={()=>{setStatus(null);action('diff',row.file)}}>差异</button>}{row.allowed&&!row.conflict&&row.code!=='??'&&row.code[0]!==' '&&row.code[1]!==' '&&<><button disabled={busy} data-index21="" onClick={()=>{setStatus(null);action('diff',row.file,'index')}}>暂存区</button><button disabled={busy} data-working21="" onClick={()=>{setStatus(null);action('diff',row.file,'worktree')}}>工作区</button></>}</div>)}
 </section>}<div className="grow"/>
  {w&&<><button className={show?'tint':''} data-live10="" disabled={loading} onClick={preview}><Globe/>{loading?'正在启动…':show?'隐藏预览':url?'查看预览':'实时预览'}</button><button disabled={busy||!!url||loading} onClick={()=>action('install')}>安装依赖</button><button disabled={busy||!!url} onClick={()=>action('test')}><FlaskConical/>测试</button><button onClick={()=>action('diff')}><GitCompare/>差异</button></>}
 <button data-min11="" onClick={minimize}><PanelBottom/>收起</button><button onClick={()=>{if(safe())close()}}>关闭</button></header>
 {err&&<div role="alert">{err}</div>}
 {w&&<div className={filesOpen?"grid6 filesOpen16":"grid6"} style={{gridTemplateColumns:sizes[0]+'% 6px minmax(0,1fr)'}}><section><input placeholder="筛选文件" aria-label="筛选文件，Esc 清空" onKeyDown={e=>{
 if(e.key==='Escape'&&filter&&!e.nativeEvent.isComposing){e.stopPropagation();e.preventDefault();F('')}
 }} value={filter} onChange={e=>F(e.target.value)}/>
 <details className="resources23" onToggle={event=>{if(event.currentTarget.open)inspect24('read')}}><summary title={w.dir}>{lane20} · {slots.filter(i=>exits[i]==null).length} 运行中{failed21.length?' · '+failed21.length+' 异常':''}</summary>
 <button disabled={busy} onClick={()=>refreshGit('')}>{status?.counts?.conflict?'处理冲突 · '+status.counts.conflict:stale?'核对外部更新':'查看变更'} · {w.head}</button>
 {url&&<button disabled={loading} onClick={preview}>{show?'隐藏':'恢复'}预览</button>}
 {[...failed21,...slots.filter(i=>!failed21.includes(i))].map(i=><button key={i} aria-pressed={slot===i} onClick={()=>Slot(i)}>终端 {i+1} · {exits[i]==null?'运行中':'退出 '+exits[i]}</button>)}
 <button disabled={checking24} data-cache24="" onClick={()=>inspect24('read')}>资源与清理 · {checking24?'检查中…':'刷新'}</button>
 {resources24&&<div className="cache24"><small>全局 · {resources24.jobs} 个任务<br/>可用内存 {(resources24.free/1024).toFixed(1)} GiB{resources24.diskMiB!=null&&<><br/>数据盘剩余 {(resources24.diskMiB/1024).toFixed(1)} GiB</>}</small>
 {resources24.resources37&&<small>待执行 {resources24.resources37.queue.ready||0} · 定时 {resources24.resources37.queue.pending||0} · 断点 {resources24.resources37.snapshots}<br/>插件启用 {resources24.resources37.enabled} · 订阅更新 {resources24.resources37.updates}</small>}
 <details><summary>历史副本 · {resources24.copies.length} · 构建文件 {(resources24.copies.reduce((n,x)=>n+x.bytes,0)/1048576).toFixed(1)} MiB（未扣除共享占用）</summary>
 <small>仅统计编译产物，不自动删除使用中的版本、依赖或个人数据。</small>
 {resources24.copies.map(x=><div key={x.name}>{x.name} · {(x.bytes/1048576).toFixed(1)} MiB</div>)}</details>
 <button disabled={checking24||resources24.jobs>0} onClick={()=>inspect24('code38')}>清理脚本编译缓存</button>
 <button disabled={checking24||resources24.jobs>0||!resources24.bytes} title="仅清理全局 HTTP 缓存，需二次确认" onClick={()=>inspect24('clear')}>清理网页缓存 · {(resources24.bytes/1048576).toFixed(1)} MiB</button></div>}
 </details>
 {Object.entries(group).map(([dir,files])=><details open key={dir}><summary>{dir}</summary>{files.map(f=><button disabled={busy} key={f} title={f} className={doc?.file===f?'tint':''} onClick={()=>read(f)}>{f.split('/').at(-1)}</button>)}</details>)}</section>
 <Seam kind="grip11" axis="x" ratio={sizes[0]/100} reset={0.21} reverse={false} set={v=>resize(0,v)}/><div className={slot===-2&&!doc&&!show?"body6 focus13":"body6"} style={{'--term':(slot===-2&&!doc&&!show?70:sizes[2])+'%'}}><header><small className="clip grow">{doc?.file||'选择文件'}{dirty?' •':''}</small>
 {doc&&/\.(py|tsx?|jsx?|vue)$/.test(doc.file)&&<button onClick={()=>{const v=[...pair];v[doc.file.endsWith('.py')?0:1]=doc.file;P(v)}}>选作{doc.file.endsWith('.py')?'后端':'前端'}</button>}
 {!target.lane&&pair.every(Boolean)&&<button title={pair.join(' + ')} onClick={()=>{if(safe())compose(pair)}}>交给 Asuna · 基于 HEAD</button>}
 {merge&&doc?.file===merge.file&&undo30?.file===doc.file&&undo30.after===text&&dirty&&<button disabled={busy} onClick={()=>{T(undo30.before);Which30(undo30.index);Undo30(null)}}>撤销取舍</button>}
 {merge&&doc?.file===merge.file&&(parts30===null?<small role="alert">冲突标记不完整，请手动检查</small>:hunk?<><button title="定位上一处未解决冲突" onClick={()=>jump30((index30+parts30.length-1)%parts30.length)}>↑</button><button title="定位下一处未解决冲突"  onClick={()=>jump30((index30+1)%parts30.length)}>冲突 {index30+1}/{parts30.length} ↓</button>{[['当前',1],['传入',2],['两者',3]].map(([name,i])=><button key={i} data-pick13={i} disabled={busy} onClick={()=>choose13(i)}>保留{name}</button>)}</>:<button data-resolve13="" disabled={dirty||busy} onClick={()=>job(async()=>{
 await call('resolve13',{id:w.id,file:merge.file,token:merge.token})
 Merge(null);publish();setStatus(await call('status',{id:w.id}))
 })}>{dirty?'先保存再暂存':'已解决 · 暂存'}</button>)}
 <button data-save11="" title="保存当前文件 · Ctrl+S" disabled={!dirty||busy} onClick={save}>保存</button></header>
  {hunk&&<details className="preview31"><summary>对照冲突 · {index30+1}/{parts30.length} · 第 {text.slice(0,hunk.index).split('\n').length} 行{hunk.ancestor!=null&&(hunk.left===hunk.ancestor?' · 仅传入侧变化':hunk.incoming===hunk.ancestor?' · 仅当前侧变化':' · 双方均修改')}</summary><div>
  {[['当前',hunk.left],['共同祖先',hunk.ancestor],['传入',hunk.incoming]].map(([label,code])=>code!=null&&<section key={label}><strong>{label} · {code?code.trimEnd().split('\n').length:0} 行</strong><pre>{code||'（空）'}</pre></section>)}
  </div></details>}
  <div className="pair11"  style={{gridTemplateColumns:show?sizes[1]+'% 6px minmax(0,1fr)':'1fr'}}>{show&&<Seam kind="grip11" axis="x" ratio={sizes[1]/100} reset={0.48} reverse={false} set={v=>resize(1,v)}/>}{url&&<div className="live10"  hidden={!show}><header><small className="grow">{url}</small><button onClick={()=>Stamp(x=>x+1)}>刷新</button><button onClick={()=>call('previewStop',{id:w.id}).then(()=>{Url('');Show(false)}).catch(e=>E(e.message))}>停止服务</button></header><iframe key={stamp} title="实时预览" sandbox="allow-scripts allow-forms allow-same-origin" referrerPolicy="no-referrer" src={url}/></div>}
 <div className="edit6" ><pre ref={ref}>{text.split('\n').map((_,i)=>i+1).join('\n')}</pre><textarea ref={editor28} disabled={!doc} aria-label="源码编辑器" wrap="off" spellCheck={false} value={text} onScroll={e=>ref.current.scrollTop=e.target.scrollTop} onChange={e=>T(e.target.value)} onKeyDown={e=>{e.stopPropagation();if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='s'){e.preventDefault();if(!busy&&!e.repeat&&!e.nativeEvent.isComposing)save()}}}/></div>
 </div><Seam kind="grip11" axis="y" ratio={sizes[2]/100} reset={0.28} reverse={true} set={v=>resize(2,v)}/><header className="tabs10" title="可从同一工作树的其他窗口拖入运行中的终端" onDragOver={ev=>{if(ev.dataTransfer.types.includes('application/x-aincrad-terminal'))ev.preventDefault()}} onDrop={drop13}>{!slots.length&&plan?.order?.length>0&&<button disabled={busy} title="新建终端，不执行历史命令" onClick={()=>job(rebuild14)}>重建终端 · {plan.order.length}</button>}{assistant&&<button data-agent12="" aria-pressed={slot===-2} className={slot===-2?'tint':''} onClick={()=>Slot(-2)}>Asuna{activity20?(" · "+activity20):""}</button>}<button className={slot===-1?'tint':''} onClick={()=>Slot(-1)}>输出</button>
 {slots.map(i=><button key={i} title={lane20+' · '+w.dir+' · '+(exits[i]==null?'运行中':'已退出')} data-slot={i} aria-keyshortcuts="ArrowLeft ArrowRight Home End" onKeyDown={ev=>navigate29(ev,i)} draggable onDragStart={e=>{drag.current=i;call('scroll14',{id:w.id,slot:i,ticket:tickets.current[i],lines:captures.current[i]?.()||''}).catch(()=>{});if(tickets.current[i])e.dataTransfer.setData('application/x-aincrad-terminal',tickets.current[i]);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i+1))}} onDragEnd={()=>{drag.current=null}} onDragOver={e=>{if(drag.current!=null)e.preventDefault()}} onDrop={e=>{
 e.preventDefault()
 const from=drag.current;if(from==null)return;e.stopPropagation();drag.current=null
 if(from===i||!slots.includes(from))return
 const next=slots.filter(x=>x!==from)
 next.splice(slots.indexOf(i),0,from);Slots(next)
 }} className={slot===i?'tint':''} aria-pressed={slot===i} data-peer10={side===i?'yes':undefined} onClick={()=>{
 if(side===i)Partner(slot)
 Slot(i)
 }} onAuxClick={event=>{if(event.button===1&&exits[i]!=null&&!busy)job(()=>stop(i))}}>{tools.current[i]==='PowerShell'?'终端':tools.current[i]} {i+1}{exits[i]!=null&&(" · 退出 "+exits[i])}</button>)}
 {failed21.length>0&&<button title="定位下一个异常退出的终端，不自动重启" onClick={()=>Slot(failed21[(failed21.indexOf(slot)+1)%failed21.length])}>异常退出 · {failed21.length}</button>}
 <button data-add10="" disabled={busy||slots.length===4} title="新建 PowerShell" onClick={()=>job(add)}><TerminalSquare/>终端</button><select aria-label="启动 CLI" data-cli111="" disabled={busy||slots.length===4} value="" onChange={e=>{const k=e.target.value;if(k)job(()=>add(k))}}><option value="">CLI</option><option>Codex</option><option value="DeepSeek Harness">DSH · 官方</option><option>DSH · Ollama</option>{models.filter(m=>m.startsWith('API · ')).map(m=><option key={m}>{'DSH → '+m}</option>)}</select><div className="grow"/>
  {split&&slot>=0&&others.length>1&&<select aria-label="选择并排终端" value={side} onChange={e=>Partner(Number(e.target.value))}>{others.map(i=><option key={i} value={i}>并排 · {i+1}{exits[i]!=null?' 已退出':''}</option>)}</select>}
 {slot>=0&&slots.length>1&&<button data-split8="" aria-pressed={split} onClick={()=>Split(!split)} title="并排显示当前工作树的两个终端">{split?'单栏':'并排'}</button>}
 {slot>=0&&exits[slot]!=null&&<button disabled={busy} data-restart7="" title={w.dir} onClick={()=>job(async()=>{
 const tool=tools.current[slot]
 await call('stop',{id:w.id,slot})
 try{tickets.current[slot]=(await call('start',{id:w.id,slot,tool})).token}
 catch(err){Slots(a=>a.filter(k=>k!==slot));Slot(-1);throw err}
 Exits(prev=>({...prev,[slot]:undefined}));restarts.current[slot]=(restarts.current[slot]||0)+1
 })}>重启终端</button>}
 {slot>=0&&<button disabled={busy} onClick={()=>job(stop)}>{exits[slot]!=null?'关闭标签':'结束终端'}</button>}</header>
 {assistant&&<div className="dock12" hidden={slot!==-2}>{React.cloneElement(assistant,{local:a=>{
 if(busy||loading||url&&a!=='diff')throw Error('请先结束当前操作或预览')
 if(dirty)throw Error('请先保存编辑器中的改动')
 action(a)
 }})}</div>}
 {slot===-1&&<pre className="term6">{out||w.dir}</pre>}
 <div className="panes8" data-panes8="" hidden={slot<0}>
 {slots.map(i=><Terminal captures={captures} history14={history14} key={i+':'+(restarts.current[i]||0)} id={w.id} slot={i} ticket={tickets.current[i]} moved={moved} report={code=>Exits(prev=>({...prev,[i]:code}))} active={slot===i} visible={slot===i||side===i} error={E}/>)}
 </div>
 </div></div>}</div>
}
function Terminal({captures,history14,id,slot,ticket,moved,active,visible,error,report}){
 const moved27=useRef(moved)
 React.useLayoutEffect(()=>{moved27.current=moved},[moved])
 const [trust,Trust]=useState(false)
 const host=useRef(),term=useRef()
 useEffect(()=>{
 const x=new Xterm({fontFamily:'Consolas, monospace',fontSize:13,scrollback:4000,cursorBlink:true,theme:{background:'#171923',foreground:'#dde3f0'},allowProposedApi:false})
 const fit=new FitAddon()
 term.current=x;x.loadAddon(fit);x.open(host.current)
 captures.current[slot]=()=>{
  const b=x.buffer.normal,lines=[]
  for(let i=Math.max(0,b.length-500);i<b.length;i++)lines.push(b.getLine(i)?.translateToString(true)||'')
  return lines.join('\n').trimEnd().slice(-65536)
 }
 const prior=history14.current[slot]
 delete history14.current[slot]
 if(prior)x.write(prior.replace(/\n/g,'\r\n')+'\r\n',()=>{
  if(host.current&&captures.current[slot]?.().length)host.current.dataset.restored14='yes'
 })
 let alive=true,timer,idle=0
 const send=(name,v)=>call(name,{id,slot,ticket,...v}).catch(e=>{if(alive)error(e.message)})
 x.onData(data=>{for(let i=0;i<data.length;i+=32768)send('input',{data:data.slice(i,i+32768)})})
 x.onResize(size=>send('resize',size))
 const resize=()=>{if(host.current?.clientWidth>50&&host.current.clientHeight>30)fit.fit()}
 const ro=new ResizeObserver(resize);ro.observe(host.current);resize()
 async function poll(){
 const result=await send('drain',{withState:true})
 if(!alive||result===undefined)return
 if(result.moved){moved27.current(slot);return}
 const {data,done,code}=result
 if(done){report(code??'?');if(data)x.write(data);return}
 if(data)idle=0
 if(data)x.write(data,()=>{if(!alive)return
 const b=x.buffer.active
 const screen=Array.from({length:x.rows},(_,i)=>b.getLine(b.baseY+i)?.translateToString(true)||'').join(' ')
 Trust(/Review hooks|Continue without trusting|Trust and continue|信任并继续/i.test(screen))
 timer=setTimeout(poll,8)})
 else timer=setTimeout(poll,++idle<5?65:host.current?.getClientRects().length?100:500)
 }
 poll()
 return ()=>{alive=false;clearTimeout(timer);ro.disconnect();delete captures.current[slot];x.dispose()}
 },[id,slot])
 useEffect(()=>{if(active)term.current?.focus()},[active])
 return <>{active&&trust&&<button data-trust112="" style={{position:'absolute',right:12,zIndex:3}} onClick={()=>term.current?.focus()}>核对仓库后在终端选择 · Esc 返回</button>}<div data-work={id} data-pty={slot} ref={host} className="pty11" hidden={!visible} aria-label={'终端 '+(slot+1)} onKeyDown={e=>e.stopPropagation()}/></>
}
