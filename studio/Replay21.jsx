import React,{useState,useEffect,useMemo,useRef} from 'react'
import {Workflow,Play,Pause,SkipBack,SkipForward,X,Activity,RotateCcw} from 'lucide-react'
import {formatNativeChatDuration as duration} from '../src/shared/native-chat/transcript/turns/native-chat-duration'
import {frames,atFrame,jobsOf,layout,crewOf,phase} from './replayModel21'
const running=s=>['生成中','写入中','排队'].includes(s)
const tone=s=>running(s)?'run':/通过|完成|保存/.test(s)?'ok':/拒绝|失败|中断|退回|停止|不足|复核/.test(s)?'bad':'wait'
const clock=n=>n?new Date(n).toLocaleTimeString('zh-CN',{hour12:false}):'—'
const human=m=>m?.replace(/^API · /,'')
export function Open21({row}){
 if(!row.team||row.trace==='[]')return null
 return <button data-open21={row.id} className="open21" onClick={()=>window.dispatchEvent(new CustomEvent('open21',{detail:row.id}))}><Workflow/>{['ready','dispatched'].includes(row.status)?'协作现场':'执行回放'}</button>
}
function Graph({jobs,crew,select,chosen}){
 const {nodes,width,height}=layout(jobs)
 const compact=jobs[0]?.id==='桌面'
 const stride=compact?148:216
 if(compact)for(const n of nodes)n.x=n.col*stride+8
 if(!nodes.length)return <div className="await21">此时尚无任务依赖记录</div>
 return <div className={compact?"graph21 compact22":"graph21"}><div style={{position:'relative',width:compact?width/216*stride:width,height,margin:'auto'}}>
 <svg width={compact?width/216*stride:width} height={height} className="links21" aria-hidden="true">
 {nodes.flatMap(j=>j.needs.map(d=>{
  const parent=nodes.find(n=>n.id===d)
  if(!parent)return null
  const x=parent.x+(compact?118:170),y=parent.y+33,b=j.y+33
  return <path data-edge21={d+'→'+j.id} key={d+'→'+j.id} d={`M${x} ${y} C${x+(compact?14:24)} ${y} ${j.x-(compact?14:24)} ${b} ${j.x} ${b} m-5 -4 5 4 -5 4`} fill="none" stroke="currentColor" strokeWidth="1.6"/>
 }))}</svg>
 {nodes.map(j=><button key={j.id} data-node21={j.id} title={j.file+' · '+j.brief} style={{left:j.x,top:j.y}} className={'node21 '+tone(j.status)+(chosen===j.key?' focus21':'')} onClick={()=>select(j.key)}>
 <strong className="clip">{j.file.split('/').at(-1)}</strong>
 <span><i/>{j.status}<small className="clip">{crew.find(x=>x.model===j.model)?.name||human(j.model)||(compact?'Asuna':j.needs.join(', '))}</small></span></button>)}
 </div></div>
}
export function Replay21({row,close}){
 const modal=useRef(),list=useRef()
 const [pos,setPos]=useState(null),[playing,play]=useState(false),[speed,rate]=useState(1),[filter,F]=useState('全部'),[member,M]=useState(''),[selected,S]=useState(null)
 const events=useMemo(()=>JSON.parse(row.trace),[row.trace])
 const steps=useMemo(()=>frames(events),[events])
 const last=steps.length-1,at=pos===null?last:Math.min(pos,last)
 const frame=steps[at],view=atFrame(events,steps,at),crew=crewOf(view),jobs=jobsOf(view)
 const live=['ready','dispatched'].includes(row.status),follow=pos===null
 const owner=e=>{
  if(e.model==='Worktree'||e.model==='运行时'||e.model==='终端')return '工作区'
  if(e.id==='a'&&(!e.model||/^(规划 |智能路由|自主选工具|工具规划|仓库定位|增量规划|汇总|判断难度|合成草稿)/.test(e.task)))return 'Asuna'
  return crew.find(c=>c.model&&c.model===e.model)?.name||human(e.model)||({a:'Asuna',b:'Mira',c:'Kai'}[e.id]||'成员')
 }
 const actors=[...new Set(['Asuna',...crew.map(x=>x.name),...view.map(owner)])]
 const shown=[...view].sort((a,b)=>(a.seq21||0)-(b.seq21||0)).filter(e=>(!member||owner(e)===member)&&(filter==='全部'||phase(e.task)===filter))
 const focus=shown.find(e=>e.key===(selected??frame?.index))||shown.at(-1)
 const visibleAt=frame?.at
 function seek(n){setPos(Math.min(last,Math.max(0,n)));play(false);S(null);M('');F('全部')}
 function select(i){play(false);S(i);M('');F('全部')}
 useEffect(()=>{const el=modal.current;el.showModal();return ()=>el.close()},[])
 useEffect(()=>{
  if(!playing)return
  if(at>=last){play(false);return}
  const delay=Math.min(1800,Math.max(350,(steps[at+1].at-visibleAt)||500))
  const timer=setTimeout(()=>setPos(at+1),delay/speed)
  return ()=>clearTimeout(timer)
 },[at,last,playing,speed])
 useEffect(()=>{list.current?.querySelector('.selected21')?.scrollIntoView({block:'nearest'})},[focus?.key,filter,member])
 const top=steps.find(f=>f.at)?.at
 const details=useRef()
 const legacy=events.some(e=>!e.history21)
 const eventPos=focus?steps.findLastIndex((s,i)=>i<=at&&s.index===focus.key):-1
 useEffect(()=>{if(details.current)details.current.scrollTop=0},[focus?.key])
 const marker=steps.map((f,i)=>({i,t:events[f.index].task||'',status:f.status})).filter(x=>/^(任务图|操作审批|PDF 交付|断点恢复|测试退回|审批快照|已合入)$/.test(x.t)||x.status==='失败')
 const [now,tick]=useState(Date.now)
 useEffect(()=>{if(live&&follow){const id=setInterval(()=>tick(Date.now()),1000);return ()=>clearInterval(id)}},[live,follow])
 const elapsed=live&&follow?now:visibleAt
 return <dialog ref={modal} className="replay21" onCancel={e=>{e.preventDefault();close()}} aria-label="协作与回放" onKeyDown={e=>{
  if(['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return
  if(e.key==='ArrowLeft')seek(at-1)
  if(e.key==='ArrowRight')seek(at+1)
 }}>
 <div className="head21"><Workflow/><strong>协作视图</strong><span className="clip">{row.question}</span>{legacy&&<small>旧记录 · 部分时间未知</small>}
 <small data-mode21="">{!follow?'历史回放':live?'实时同步':row.status==='completed'?'已完成':'已暂停或停止'}</small><button title="关闭" data-close21="" onClick={close}><X/></button></div>
 <div className="actors21">{actors.map(a=>{
  const lines=view.filter(e=>owner(e)===a),active=lines.filter(e=>running(e.status)),e=active.at(-1)||lines.at(-1)
  const status=active.length&&!live&&at===last?'已停止':e?.status||'等待'
  return <button key={a} data-actor21={a} className={tone(status)+(member===a?' focus21':'')} onClick={()=>{M(a===member?'':a);F('全部');S(null);play(false)}}>
  <span><i/><b className="clip">{a}</b><small>{status}{active.length>1?' ×'+active.length:''}</small></span>
  <small className="clip">{e?.task||crew.find(x=>x.name===a)?.skill||'调度'}</small></button>
 })}</div>
 <div className="body21">
 <div className="left21">
 <div className="sub21"><b>任务依赖</b><small>{jobs.length?jobs.filter(x=>tone(x.status)==='ok').length+' / '+jobs.length+' 已完成':'按执行记录展开'}</small></div>
 <Graph {...{jobs,crew,select}} chosen={focus?.key}/>
 <div className="detail21" ref={details}>{focus?<><div className="sub21"><b>{focus.task}</b><small>{focus.status}</small><button data-locate21="" onClick={()=>seek(eventPos)}>定位到此时</button></div>
 <small>{owner(focus)}{focus.model?' · '+focus.model:''}　{clock(focus.at)} {focus.start&&elapsed?' · '+duration(((focus.end||elapsed)-focus.start)/1000):''}</small>
 <pre data-detail21="">{focus.error||focus.text||'等待结果…'}</pre></>:<small>当前范围没有事件</small>}</div>
 </div>
 <div className="right21"><div className="sub21"><b>执行时间线</b><select aria-label="阶段筛选" value={filter} onChange={e=>{F(e.target.value);S(null);play(false)}}>{['全部','调度','开发','验证','交付'].map(x=><option key={x}>{x}</option>)}</select></div>
 <div className="events21" ref={list}>{shown.map(e=><button data-event21={e.key} key={e.key} className={tone(e.status)+(focus?.key===e.key?' selected21':'')} onClick={()=>{S(e.key);play(false)}}>
 <time>{clock(e.at||e.start)}</time><i/><span className="grow"><strong>{e.task}</strong><small>{owner(e)} · {e.status}</small></span></button>)}
 {!shown.length&&<small>此阶段尚无记录</small>}</div></div></div>
 <div className="controls21">
 <button title="上一步" data-prev21="" disabled={at<=0} onClick={()=>seek(at-1)}><SkipBack/></button>
 <button className="tint" data-play21="" aria-label={playing?'暂停':'播放'} onClick={()=>{if(playing)return play(false);seek(at===last?0:at);play(true)}}>{playing?<Pause/>:<Play/>}</button>
 <button title="下一步" data-next21="" disabled={at===last} onClick={()=>seek(at+1)}><SkipForward/></button>
 <select aria-label="播放速度" value={speed} onChange={e=>rate(+e.target.value)}>{[.5,1,2,4].map(x=><option key={x} value={x}>{x}×</option>)}</select>
 <div className="track21">{marker.map(x=><button key={x.i} className={x.status==='失败'||x.t==='测试退回'?'warn21':''} title={x.t} aria-label={'跳到 '+x.t} style={{left:(x.i/Math.max(1,last))*100+'%'}} onClick={()=>seek(x.i)}/>)}<input type="range" data-seek21="" min="0" max={last} value={at} aria-label="执行位置" onChange={e=>seek(+e.target.value)}/></div>
 <small data-count21="">{at+1} / {steps.length}</small>
 <small>{top&&elapsed?duration((elapsed-top)/1000):'历史记录'}</small>
 <button data-follow21="" title="返回最新进度" onClick={()=>{seek(last);setPos(null)}}>{live?<Activity/>:<RotateCcw/>}{live?'实时':'末尾'}</button></div>
 </dialog>
}
