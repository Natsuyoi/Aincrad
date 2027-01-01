import {Assistant,usePortrait} from './Assistant'
import {Welcome4} from './Welcome4'
import {Office22} from './Office22'
import {Open21,Replay21} from './Replay21'
import {Models20} from './Models20'
import {Gauge,Shuffle} from 'lucide-react'
import {Hub19} from './Hub19'
import {Memory18} from './Memory18'
import {Pet24} from './Pet24'
import {Team17} from './Team17'
import {Seam,scope} from './Seam16'
import {AppWindow,PanelsTopLeft,GitPullRequest} from 'lucide-react'
import {Palette} from './Palette16'
import {Bench,laneActivity} from './Bench6'
import {Queue,Code,hint,Services} from './chat'
import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {marked} from 'marked'
import {Folder,FolderOpen,Columns2,Rows2,GitBranch,Archive,ArchiveRestore,Ellipsis,SquarePen,Search,Users,PanelLeft,PanelRight,BookOpen,Sun,Moon,Monitor,ArrowUp,ChevronDown,ChevronRight,Copy,Pin,RefreshCw,X,Trash2,MessageSquare,Layers,Check,Square,Settings2,Plus,Brain,Code2,PenLine,ListChecks,CheckCircle2,Clock3,Box} from 'lucide-react'
import {textLeftAfterSubmission} from '../src/shared/native-chat/input/drafts/submitted-draft-text'
import {tokenizeSettingsSearchQuery,splitSettingsSearchWords,matchTitleWords} from '../src/renderer/src/components/settings/search/settings-search-fuzzy'
const {call,on}=window.desk
const names={a:'Asuna',b:'Mira',c:'Kai'},jobs={a:'个人助理',b:'方案设计',c:'协作服务'}
const file=id=>'avatars/'+(['a','b','c'].includes(id)?id:'a')+'.svg'
const id=()=>crypto.randomUUID()
function Rich({text}){
 function render(ts){return ts?.map((t,i)=>{
 let node=t.tokens?render(t.tokens):t.text??t.raw
 switch(t.type){
 case 'heading':return <h3 key={i}>{node}</h3>
 case 'strong':return <strong key={i}>{node}</strong>
 case 'paragraph':return <p key={i}>{node}</p>
 case 'code':return <Code key={i} text={t.text}/>
 case 'codespan':return <code key={i}>{node}</code>
 case 'br':return <br key={i}/>
 case 'list':{const Tag=t.ordered?'ol':'ul';return <Tag key={i}>{t.items.map((x,k)=><li key={k}>{render(x.tokens)}</li>)}</Tag>}
 case 'table':return <div className="table" key={i}><table><tbody>{[t.header,...t.rows].map((row,j)=><tr key={j}>{row.map((x,k)=><td key={k}>{render(x.tokens)}</td>)}</tr>)}</tbody></table></div>
 case 'space':return null
 default:return <React.Fragment key={i}>{node}</React.Fragment>
 }})}
 return <div className="rich">{render(marked.lexer(text))}</div>
}
function Avatar({who,large=false,busy=false}){
 const portrait=usePortrait()
 if(who==='a'&&portrait)return <img className="avatar customIdle" src={portrait} alt="Asuna"/>
 if(who?.startsWith('m-'))return <span className="letter17">{names[who]?.slice(0,1)}</span>
 return <img className="avatar" style={large?{width:72,height:72}:undefined} src={file(who)} alt=""/>
}
const images=new Map()
const active=j=>j.status==='dispatched'||j.status==='ready'
const status={pending:'已预约',dispatched:'执行中',ready:'排队中',completed:'已完成',failed:'失败',blocked:'已停止'}
function Delivery({row}){
 const [text,set]=useState(''),[busy,setBusy]=useState(false)
 const trace=JSON.parse(row.trace)
 if(!trace.some(t=>t.meta))return <Rich text={row.answer}/>
 async function run(action){
 setBusy(true)
 try{set(await call('dev.terminal',{id:row.id,action})||'')}catch(e){set(e.message)}finally{setBusy(false)}
 }
 return <><Rich text={row.answer.split('~~~diff')[0].split('工作区：')[0]}/><div className="row pairing"><button onClick={()=>run('open')}>打开工作区</button><button onClick={()=>set(text?'':trace.find(t=>t.task==='Git Diff')?.text)}>{text?'收起':'Git Diff'}</button><button disabled={busy} onClick={()=>run('test')}>{busy?'运行中…':'重新测试'}</button></div>{text&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:340,overflow:'auto'}}>{text}</pre>}</>
}
function Review9({row}){
 const [data,set]=useState(null),[err,error]=useState(''),[busy,block]=useState(false),dialog=useRef()
 const events=JSON.parse(row.trace)
 if(events.some(x=>x.task==='已合入')||!events.some(x=>x.task==='审批快照')||row.status!=='completed')return null
 async function act(apply){
 block(true);error('')
 try{
 const r=await call(apply?'apply9':'review9',{id:row.id,sha:data?.sha,branch:data?.branch})
 if(apply)dialog.current?.close()
 else{set(r);dialog.current.showModal()}
 }catch(e){error(e.message)}finally{block(false)}
 }
 return <><button data-review9="" disabled={busy} onClick={()=>act(false)}><GitPullRequest/>查看差异并审批</button>{!data&&err&&<p>{err}</p>}
 <dialog className="diff9 review16" ref={dialog} onClose={()=>set(null)}>
 {data&&<><header className="row"><GitBranch size={16}/><b className="grow">{data.branch} · {data.commit.slice(0,8)} · {data.files.length} 个文件</b><button onClick={()=>dialog.current.close()}>关闭</button></header>
 <small className="path16">{data.folder}</small><div className="metrics16"><CheckCircle2/>验收快照 <code>{data.sha.slice(0,10)}</code><span className="grow"/><span>+{data.patch.match(/^\+(?!\+\+)/gm)?.length||0}</span><span>−{data.patch.match(/^-(?!--)/gm)?.length||0}</span></div><section>{data.patch.split(/^diff --git /m).slice(1).map((file,i)=>{
 const lines=file.split('\n'),count=prefix=>lines.slice(4).filter(s=>s.startsWith(prefix)).length
 return <details key={i} open><summary>{data.files.find(k=>lines[0].endsWith('b/'+k))||lines[0]}　+{count('+')} −{count('-')}</summary>
 <pre>{lines.slice(4).map((s,j)=><div key={j} className={s.startsWith('+')?'plus9':s.startsWith('-')?'minus9':s.startsWith('@@')?'chunk9':''}>{s||' '}</div>)}</pre></details>
 })}</section>{err&&<p role="alert">{err}</p>}<footer className="row"><span className="grow">仅写入并暂存，不提交或推送</span><button className="tint" data-merge9="" disabled={busy} onClick={()=>act(true)}>批准并合入</button></footer></>}
 </dialog></>
}
import {formatDiffComment,quoteMarkdownNoteExcerpt} from '../src/shared/file-review/diff-comments-format'
import {terminalSafeLine} from '../src/shared/terminal/output/terminal-safe-text'
import {stripTerminalControl} from '../src/shared/terminal/protocol/escape/terminal-control-stripping'
function Gate15({s,row}){
 const paused=s.reviews15?.[row.id]
 if(paused===undefined)return null
 return <button data-pause15="" onClick={()=>call('pause15',{id:row.id,paused:!paused})}>{paused?'继续审阅':'本步后暂停'}</button>
}
function Agent12({s,project,jump,local}){
 const [tools14,Tools14]=useState(true),[backup14,Backup14]=useState(''),[resume14,Resume14]=useState(false)
 const [smart20,Smart20]=useState(false)
 const [rag18,Rag18]=useState(false)
 const [tools19,Tools19]=useState(false)
 const [auto17,Auto17]=useState(true)
 const [mode15,Mode15]=useState('dev')
 const [hours38,H38]=useState(0),[count38,C38]=useState(3)
 const [label38,L38]=useState(''),[,render38]=useState(0)
 const key38='templates38:'+project
 const saved38=(()=>{try{return JSON.parse(localStorage.getItem(key38)||'[]').filter(t=>typeof t.text==='string'&&typeof t.name==='string'&&['guided','dev','review'].includes(t.mode)).slice(0,12)}catch{return []}})()
 const save38=rows=>{localStorage.setItem(key38,JSON.stringify(rows));L38('');render38(x=>x+1)}
 const [due37,Due37]=useState('')
 const templates37=[['缺陷修复','guided','先复现并定位根因，再最小修复并补回归测试：'],['并行开发','dev','按接口契约拆分前后端，独立工作树并行开发，合并后联合验收：'],['风险审阅','review','只读检查以下范围，按风险列出文件、证据与复现步骤：']]
 const key12=scope+'agent12:'+project
 const lock=useRef(false)
 const [goal,G]=useState(''),[thread,K]=useState(()=>localStorage[key12]||''),[busy,B]=useState(false),[error,E]=useState('')
 const services=['Codex','DeepSeek Harness',...s.models.filter(x=>x.startsWith('API · '))].filter(x=>s.models.includes(x))
 const row=s.tasks.filter(j=>j.thread===thread).at(-1)
 const quick=/^(?:请|帮我|请帮我)?(?:查看|显示|检查)?(?:代码改动|代码差异|git\s*diff|修改内容)[。！!]?$/i.test(goal.trim())?'diff':/^(?:请|帮我)?(?:运行测试|跑测试|执行测试|运行项目测试)[。！!]?$/i.test(goal.trim())?'test':/^(?:请|帮我)?安装(?:项目)?依赖[。！!]?$/i.test(goal.trim())?'install':null
 const events=row?JSON.parse(row.trace):[]
 const running=events.filter(x=>x.status==='生成中'&&!x.end)
 async function start(e){
 e.preventDefault()
 if(lock.current||busy||!goal.trim())return
 if(quick){try{local(quick);G('');E('')}catch(err){E(err.message)}return}
 if(goal.trim().startsWith('/'))return E('请直接描述需求，不使用命令前缀')
 if(services.length<2)return E('请先连接两项开发服务')
 lock.current=true;B(true);E('')
 const key=id()
 try{
 if(due37&&(!Number.isFinite(Date.parse(due37))||Date.parse(due37)<=Date.now()))throw Error('请选择未来时间')
 await call('send',{hours38:due37?hours38:0,count38:due37&&hours38?count38:1,due37:due37?Date.parse(due37):0,thread:key,project,smart20,tools19,rag18,auto17,mode15,tools14,backup:backup14,resume14,member:'a',model:services[0],other:services[1],team:true,question:goal.trim()})
 localStorage[key12]=key;K(key);G('');Due37('');H38(0)
 }catch(err){E(err.message)}finally{lock.current=false;B(false)}
 }
 return <>
 {row&&<><div className="row"><b className="grow clip">{row.question}</b><button onClick={()=>jump(row)}>转到会话 ↗</button></div>
 <div aria-live="polite" className="signal12">{row.status==='pending'?(+row.answer<0?'已暂停 · ':'已预约 · ')+new Date(Math.abs(+row.answer)).toLocaleString():active(row)?running.map(x=>x.model+' · '+x.task).join('　')||events.at(-1)?.task||'准备中':row.status==='completed'?(row.answer?.startsWith('待审批')?'待审批 · 检查补丁后再合入':'已交付'):'已停止 · 在会话中查看原因'}</div>
 {active(row)&&<div className="row"><small className="grow">{s.reviews15?.[row.id]?'已请求暂停 · 当前调用结束后等待':'后台执行中 · 可切换会话或最小化'}</small><Gate15 s={s} row={row}/><button onClick={()=>call('stop',row.id)}>停止任务</button></div>}
 {events.some(t=>t.task==='上下文压缩')&&<details><summary>规划记录 · 已压缩 {events.filter(t=>t.task==='上下文压缩').length} 份上下文</summary>{events.filter(t=>t.task==='上下文压缩').map(t=><p key={t.text}>{t.text}</p>)}</details>}
 {s.accepting?.includes(row.id)&&<Append10 key={row.id} id={row.id} row={row}/>}
 <Open21 row={row}/>
 <div className="team14">{[...new Set(events.filter(e=>e.model&&e.model!=='Worktree').map(e=>e.model))].map(m=>{const x=events.findLast(e=>e.model===m);return <div key={m}><strong>{s.people?.find(p=>p.model===m&&events.find(t=>t.task==='Asuna 组队')?.text.includes(p.name+' · '))?.name||m}</strong><small>{terminalSafeLine(x.task)} · {x.status}</small></div>})}</div>
 <Progress8 key={row.id} row={row} draft={t=>G(old=>old?old+'\n'+t:t)} canEdit={s.accepting?.includes(row.id)}/>
 {events.some(x=>x.task?.startsWith('终端 · '))&&<details className="console13"><summary>终端检查</summary>{events.filter(x=>x.task?.startsWith('终端 · ')).slice(-4).map((x,i)=><pre key={i}>{stripTerminalControl(x.text)}</pre>)}</details>}<Review9 row={row}/></>}
  {row&&row.status!=='pending'&&!active(row)&&s.recoverable?.includes(row.id)&&<button data-retry32="" onClick={()=>call('resume8',row.id).catch(e=>window.alert(e.message))}>从断点重试</button>}
 {(!row||!active(row))&&<><small>{quick?'当前工作区 · 不调用模型':'从 HEAD 开始 · '+(auto17?'按职责选两位成员':services.slice(0,2).join(' + ')||'未连接')+' · 不包含编辑器草稿'}</small>
 {!quick&&<label className="tools14"><input type="checkbox" data-use19="" checked={tools19} onChange={e=>Tools19(e.target.checked)}/>Asuna 自主选用扩展 · 逐次审批</label>}
 {!quick&&<label className="tools14"><input type="checkbox" data-rag18="" checked={rag18} onChange={e=>Rag18(e.target.checked)}/>引用项目知识 · 不含个人记忆</label>}
 {!quick&&<label className="tools14"><input type="checkbox" data-smart20="" checked={smart20} onChange={e=>Smart20(e.target.checked)}/>智能路由 · 自动选择主力与备用</label>}
 {!quick&&<label className="tools14"><input type="checkbox" data-auto17="" checked={auto17} onChange={e=>Auto17(e.target.checked)}/>Asuna 自动组队 · 按职责匹配独立模型</label>}
 {!quick&&<div className="row"><select data-mode15="" aria-label="执行模式" value={mode15} onChange={e=>Mode15(e.target.value)}><option value="dev">直接开发</option><option value="guided">动态规划后开发</option><option value="review">自主审阅 · 只读</option></select><select aria-label="备用服务"  data-backup14="" disabled={smart20} value={smart20?'':backup14} onChange={e=>Backup14(e.target.value)}><option value="">{smart20?'自动备用':'仅限两位成员'}</option>{services.slice(2).map(x=><option key={x} value={x}>{mode15==='dev'?'备用':'总结'} · {x}</option>)}</select><label className="tools14"><input data-resume14="" type="checkbox" checked={resume14} onChange={e=>Resume14(e.target.checked)}/>{mode15==='guided'?'审阅、开发各续跑一次':'重启续跑一次'}</label></div>}
 {!quick&&mode15!=='review'&&<label className="tools14"><input type="checkbox" checked={tools14} onChange={e=>Tools14(e.target.checked)}/>允许只读 Git 终端检查</label>}
 {!quick&&<details className="policy14"><summary>工作流模板与定时执行{due37?' · 已设时间':''}</summary>
 <div className="tools36">{templates37.map(([label,mode,text])=><button type="button" key={mode} onClick={()=>{Mode15(mode);G(old=>text+old.replace(/^(先复现并定位根因|按接口契约拆分前后端|只读检查以下范围)[^：]*：/,''))}}>{label}</button>)}</div>
 <div className="tools36"><input placeholder="模板名 · 仅此项目" maxLength={32} value={label38} onChange={e=>L38(e.target.value)}/>
 <button type="button" disabled={!project||!label38.trim()||!goal.trim()||saved38.length>=12||saved38.some(t=>t.name===label38.trim())} onClick={()=>save38([...saved38,{name:label38.trim(),text:goal,mode:mode15}])}>保存目标和模式</button></div>
 {saved38.map(t=><div className="tools36" key={t.name}><button type="button" onClick={()=>{G(t.text);Mode15(t.mode)}}>{t.name}</button><button type="button" onClick={()=>save38(saved38.filter(x=>x!==t))}>删除</button></div>)}
 <label>首次执行 <input data-due37="" aria-label="计划时间" type="datetime-local" step="1" value={due37} onChange={x=>Due37(x.target.value)}/></label>
 {due37&&<><select aria-label="周期" value={hours38} onChange={e=>H38(+e.target.value)}>{['一次','每小时','每24小时','每7天'].map((x,i)=><option key={x} value={[0,1,24,168][i]}>{x}</option>)}</select>
 {!!hours38&&<select aria-label="执行次数" value={count38} onChange={e=>C38(+e.target.value)}>{Array.from({length:9},(_,i)=><option key={i} value={i+2}>共 {i+2} 次</option>)}</select>}</>}
 <button type="button" onClick={()=>{Due37('');H38(0)}}>清除时间</button>
 <small>需运行工作台或后台托盘。成功后续排，跳过错过的周期。锁屏或休眠时等待，超过一小时失效。定时任务不带知识库或插件。</small></details>}
 <details open><summary>自动化中心 · {s.service39?'后台服务在线':'随工作台运行'}</summary>
 <details><summary>最近执行与取消记录</summary>
 {(s.history39||[]).filter(t=>s.threads.some(h=>h.id===t.thread&&h.project===project)).map(t=><div className="row" key={t.id}>
 <small className="grow clip" title={t.question}>{new Date(t.due).toLocaleString()} · {({failed:'失败',blocked:'停止',completed:'完成',ready:'排队',dispatched:'运行中'})[t.status]||t.status} · {t.question}</small>
 <button type="button" onClick={()=>jump(t)}>详情</button>
 <button type="button" disabled={busy||!!goal} onClick={()=>{G(t.question);Due37('');H38(0)}}>填入重跑</button></div>)}</details>
 {s.tasks.filter(t=>t.status==='pending'&&s.threads.some(h=>h.id===t.thread&&h.project===project)).map(t=><div className="row" key={t.id}><small className="grow clip">{+t.answer<0?'已暂停 · ':''}{new Date(Math.abs(+t.answer)).toLocaleString()} · {t.question}</small>
 <button data-pause38="" onClick={()=>call('pause38',{id:t.id,answer:t.answer,pause:+t.answer>0}).catch(e=>E(e.message))}>{+t.answer<0?'恢复':'暂停'}</button><button onClick={()=>call('stop',t.id)}>取消计划</button></div>)}</details>
 <form className="row" onSubmit={start}><input data-goal12="" className="grow" value={goal} maxLength={6000} placeholder="描述开发需求，或输入「运行测试」「查看代码改动」…" onKeyDown={e=>{e.stopPropagation();if(e.nativeEvent.isComposing&&e.key==='Enter')e.preventDefault()}} onChange={e=>G(e.target.value)}/><button data-run12="" disabled={busy||!goal.trim()}>{({diff:'查看差异',test:'运行测试',install:'安装依赖'})[quick]||(due37?'预约执行':mode15==='review'?'开始审阅':'开始开发')}</button></form></>}
 <details className="policy14"><summary>工具与授权</summary><p>只读检查限文件清单、差异统计、空白及状态。安装、测试、运行生成代码另按开发授权执行。撤销后，下次启动任务时重新确认，不中止当前任务。</p><button data-revoke14="" onClick={async()=>{try{const n=await call('revoke14',{project});E(n?'已撤销本项目的会话授权':'没有可撤销的授权')}catch(e){E(e.message)}}}>撤销项目授权</button></details>
 {error&&<small role="alert">{error}</small>}
 </>
}
function Append10({id,row}){
 const events=JSON.parse(row.trace)
 const paused=events.findLast(e=>['暂停已安排','继续执行'].includes(e.task))?.task==='暂停已安排'
 const queued=events.findLast(e=>['追加需求','调整需求','撤回需求','追加已编排'].includes(e.task))
 const pending=['追加需求','调整需求'].includes(queued?.task)
 async function control(mode){
 try{await call('append10',{id,mode,text});T('');E('')}catch(e){E(e.message)}
 }
 const [text,T]=useState(''),[error,E]=useState(''),[busy,B]=useState(false)
 async function submit(e){
 e.preventDefault();B(true)
 try{await call('append10',{id,text,mode:pending?'replace':'add'});T('');E('已排入下一批')}catch(e){E(e.message)}finally{B(false)}
 }
 return <><div className="row tools11">
 <button type="button" data-pause11="" onClick={()=>control(paused?'continue':'pause')}>{paused?'继续执行':'批次后暂停'}</button>
 {pending&&<><button type="button" data-edit11="" onClick={()=>T(queued.text)}>编辑待办</button><button type="button" onClick={()=>control('undo')}>撤回</button></>}</div>
 <form className="row append10"  onSubmit={submit}><input className="grow" placeholder="补充本轮需求…" value={text} maxLength={1200} onChange={e=>{T(e.target.value);E('')}} onKeyDown={e=>e.stopPropagation()}/><small>{error}</small><button disabled={busy||!text.trim()}>{pending?'更新需求':'追加需求'}</button></form></>
}
import {forEachLine} from '../src/renderer/src/components/editor/model-lifetime/buffer-text/text-line-offsets'
const Patch12=React.memo(function Patch12({text,file,feedback,sha}){
 const [expanded,set]=useState(false)
 const data=React.useMemo(()=>{
 let left=0,right=0,added=0,removed=0,inside=false
 const lines=[]
 forEachLine(text,(start,end)=>{
 const x=text.slice(start,end)
 const m=x.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
 if(m){left=Number(m[1]);right=Number(m[2]);inside=true}
 if(!inside||!x)return
 const k=x[0],a=k==='+'||k===' ',r=k==='-'||k===' '
 if(k==='+')added++
 if(k==='-')removed++
 lines.push([r?left++:'',a?right++:'',k,x])
 })
 return {lines,added,removed}
 },[text])
 if(!data.lines.length)return null
 return <details data-path14={file} data-ready14={sha?1:0} className="patch12" onToggle={e=>set(e.currentTarget.open)}><summary>分支改动 · +{data.added} −{data.removed}{text.endsWith('预览已截断')?' · 部分':''}</summary>
 {expanded&&<pre>{data.lines.map(([a,b,k,line],i)=><span key={i} data-kind={k} className={a||b?'line13':''} role={a||b?'button':undefined} tabIndex={a||b?0:undefined} title="针对这行提出修改意见" onClick={()=>{if(a||b)feedback({sha,filePath:file,lineNumber:b||a,side:b?'新':'原',excerpt:line.slice(1,121).trim()})}} onKeyDown={e=>{if(e.key==='Enter'){e.stopPropagation();e.currentTarget.click()}}}><i>{a}</i><i>{b}</i>{line+'\n'}</span>)}</pre>}</details>
})
// A previous attempt in the trace is not evidence that a job is still running.
function jobView22(jobs,events,live){
 const saved=new Set(),latest=new Map()
 for(const ev of events){
  if(ev.task?.startsWith('已保存 '))saved.add(ev.task.slice(4))
  if(ev.task?.startsWith('已中断 '))latest.delete(ev.task.slice(4))
  const match=/^(?:开发|补丁重试) (.+)$/.exec(ev.task)
  if(match)latest.set(match[1],ev)
 }
 return jobs.map(j=>{
  const attempt=latest.get(j.id),blocked=j.needs.filter(id=>!saved.has(id))
  const state=saved.has(j.id)?'已保存':!live?'未完成':j.stopping33?'中断中':j.hold32?'已暂停':attempt?.status==='失败'?'失败':
   attempt?.status==='生成中'&&!attempt.end&&!attempt.restoredUnconfirmed&&!attempt.providerSessionOnly?'开发中':
   blocked.length?'等待依赖':attempt?.end?'待保存':'待执行'
  return {...j,blocked,state,owner:attempt?.model}
 })
}
function links23(view){
 const next=new Map(view.map(j=>[j.id,new Set()]))
 for(const j of view)for(const id of j.needs)if(id!==j.id)next.get(id)?.add(j.id)
 return next
}
function layers24(view){
 const edges=links23(view),left=new Map(),levels=[]
 for(const item of view)left.set(item.id,new Set(item.needs).size)
 let wave=view.filter(item=>!left.get(item.id)).map(item=>item.id)
 while(wave.length){
  levels.push(wave)
  const ready=[]
  for(const id of wave){
   left.delete(id)
   for(const dest of edges.get(id)||[]){
    if(!left.has(dest))continue
    left.set(dest,left.get(dest)-1)
    if(!left.get(dest))ready.push(dest)
   }
  }
  wave=ready
 }
 return {levels,unresolved:[...left.keys()]}
}
function Paths35({levels,nodes,selected}){
 const coords=new Map()
 levels.forEach((ids,i)=>ids.forEach((id,j)=>coords.set(id,[i*164,31+j*48])))
 const height=Math.max(1,...levels.map(a=>a.length))*48+30
 return <svg aria-hidden="true" width={levels.length*164} height={height} className="paths35">
 {[...coords].flatMap(([id,[x,y]])=>nodes.get(id).needs.map(src=>{
  if(!coords.has(src))return null
  const [a,b]=coords.get(src),start=a+128,mid=(start+x)/2
  const active=selected?.id===id||selected?.id===src
  const route=x-a>164?' H'+(start+9)+' V25 H'+(x-17)+' V'+(y+18)+' H'+(x-3):' C'+mid+' '+(b+18)+' '+mid+' '+(y+18)+' '+(x-3)+' '+(y+18)
  return <path key={src+':'+id} className={active?'lit35':''} d={'M'+start+' '+(b+18)+route+' m-5 -4 l5 4 -5 4'}/>
 }))}
 </svg>
}
function Progress8({row,canEdit=false,draft}){
 const drag25=useRef(null)
 const [draft36,Draft36]=useState(null),[saving36,Saving36]=useState(false)
 const [edgeMsg25,edgeNote25]=useState('')
 const [board30,Board30]=useState(false)
 const [bucket29,Bucket29]=useState(null)
 const [scope24,scopeTo24]=useState(null)
 const refs22=useRef(new Map())
 const [focus31,Focus31]=useState(null)
 const cards31=useRef(new Map())
 React.useLayoutEffect(()=>{
  if(!focus31||focus31.row!==row.id)return
  const node=(focus31.card?cards31:refs22).current.get(focus31.id)
  node?.focus({preventScroll:true})
  node?.scrollIntoView({block:'nearest',inline:'nearest'})
 },[focus31,row.id])
 const [pending22,filter22]=useState(false)
 const [anchor,A]=useState(null),[msg,M]=useState(''),[err,E]=useState(''),[busy,B]=useState(false)
 const formatted=()=>formatDiffComment({...anchor,body:msg.trim()})+'\n分支'+anchor.side+'行；先核对最新版本：\n'+quoteMarkdownNoteExcerpt(anchor.excerpt)
 async function submit(){
 if(!msg.trim()||busy)return
 B(true)
 try{await call('append10',{id:row.id,text:formatted(),mode:'line',anchor});A('');M('');E('已提交局部返工')}
 catch(e){E(e.message)}finally{B(false)}
 }
 const events=JSON.parse(row.trace)
 const plan=events.findLast(e=>e.task==='任务图')||events.find(e=>e.task==='仓库定位'&&e.text)
 if(!plan)return null
 let jobs
 try{jobs=plan.task==='任务图'?JSON.parse(plan.text):JSON.parse(plan.text.replace(/^`{3}(json)?|`{3}$/g,'').trim()).jobs}catch{return null}
 if(!Array.isArray(jobs)||!jobs.every(j=>typeof j?.id==='string'&&typeof j.file==='string'&&Array.isArray(j.needs)&&j.needs.every(d=>typeof d==='string')))return null
 const view=jobView22(jobs,events,active(row)),count=view.filter(j=>j.state==='已保存').length
 const revision36=view[0]?.revision36||0
 const lane36=view[0]?.lane36||2
 const stale36=draft36&&(draft36.expected!==JSON.stringify(view.map(t=>[t.id,t.needs]))||revision36!==draft36.rev)
 const preview36=draft36&&!stale36?draft36.rows:view
 async function apply36(anchor){
  if(saving36)return
  Saving36(true)
  try{await call('append10',{id:row.id,mode:'workflow36',text:'工作流',anchor});Draft36(null);edgeNote25('已保存 · 下批生效')}
  catch(e){edgeNote25(e.message)}finally{Saving36(false)}
 }
 const downstream=links23(view)
 const {levels,unresolved}=layers24(preview36)
 const revision25=JSON.stringify(view.map(t=>[t.id,t.needs]))
 async function edit25(from,to,remove=false,expected=revision25){
  if(!canEdit||from===to||saving36)return
  if(draft36){
   if(stale36||expected!==revision25)return edgeNote25('图已变化，请放弃草稿后重试')
   const t=preview36.find(j=>j.id===to)
   if(!t||!view.some(j=>j.id===from)||(!remove&&t.needs.includes(from))||(remove&&!t.manual25?.includes(from)))return edgeNote25('重复或不可撤销的连线')
   if(draft36.changes.length>=16)return edgeNote25('最多 16 条修改')
   const rows=preview36.map(j=>j!==t?j:{...t,needs:remove?t.needs.filter(id=>id!==from):[...t.needs,from],manual25:remove?t.manual25.filter(id=>id!==from):[...(t.manual25||[]),from]})
   if(layers24(rows).unresolved.length)return edgeNote25('会形成循环，未修改')
   Draft36({...draft36,undo:[...(draft36.undo||[]),draft36.rows],rows,changes:[...draft36.changes,{from,to,remove}]})
   edgeNote25('草稿 · '+from+' → '+to);return
  }
  try{
   await call('append10',{id:row.id,mode:'edge25',anchor:{from,to,remove,expected}})
   edgeNote25((remove?'已撤销 ':'已连接 ')+from+' → '+to)
  }catch(err){edgeNote25(err.message)}
 }
 const nodes=new Map(view.map(item=>[item.id,item]))
 const selected=scope24?.row===row.id&&nodes.get(scope24.id)
 function reach28(id,next){
  const found=new Set([id]),todo=[id]
  while(todo.length)for(const child of next(todo.pop())||[])if(!found.has(child)){found.add(child);todo.push(child)}
  found.delete(id)
  return found
 }
 const upstream=selected&&reach28(selected.id,id=>nodes.get(id)?.needs)
 const after28=selected&&reach28(selected.id,id=>downstream.get(id))
 const related=selected&&new Set([selected.id,...upstream,...after28])
 const attention=view.filter(j=>j.state==='失败'||j.blocked.some(id=>!downstream.has(id)))
 const lanes29=['待执行','开发中','中断中','已暂停','等待依赖','失败','待保存','已保存','未完成'].map(state=>[state,view.filter(j=>j.state===state)]).filter(([,items])=>items.length)
 const lane29=bucket29?.row===row.id&&lanes29.find(([state])=>state===bucket29.state)
 async function adjust32(id,field,value,rev){
  if(!canEdit)return
  try{await call('append10',{id:row.id,text:'调度',mode:'dispatch32',anchor:{id,field,value,rev}})
   edgeNote25(id+' · 已更新调度')
  }catch(e){edgeNote25(e.message)}
 }
 const available32=j=>j&&!j.stopping33&&!['开发中','待保存','已保存'].includes(j.state)
 async function handoff33(j,value){
  if(!canEdit||!j?.lease33)return
  try{await call('append10',{id:row.id,text:'中断派发',mode:'handoff33',anchor:{id:j.id,token:j.lease33,value}})
   edgeNote25(j.id+' · 正在中断，其他成员不受影响')
  }catch(e){edgeNote25(e.message)}
 }
 function slot32(field,value,label){
  return <button key={field+value} type="button" data-slot32={field+value}
   aria-pressed={available32(selected)&&(field==='model'?(selected.model===1?1:0):selected.priority32||0)===value}
   onClick={()=>field==='model'&&selected?.lease33?handoff33(selected,value):available32(selected)?adjust32(selected.id,field,value,selected.rev32||0):edgeNote25('请先选择未派发任务')}
   onDragOver={ev=>{if(drag25.current){ev.preventDefault();ev.dataTransfer.dropEffect='link'}}}
   onDrop={ev=>{ev.preventDefault();const src=drag25.current;drag25.current=null
    if(src&&ev.dataTransfer.getData('application/x-aincrad-edge')===src.id){
     if(field==='model'&&src.lease33)handoff33({id:src.id,lease33:src.lease33},value)
     else adjust32(src.id,field,value,src.rev)
    }
   }}>{label}</button>
 }
 function drag31(id){
  return {draggable:canEdit,
   onDragStart:ev=>{drag25.current={id,revision25,lease33:nodes.get(id)?.lease33,rev:nodes.get(id)?.rev32||0};ev.dataTransfer.effectAllowed='link';ev.dataTransfer.setData('application/x-aincrad-edge',id)},
   onDragEnd:()=>{drag25.current=null},
   onDragOver:ev=>{if(canEdit&&drag25.current&&drag25.current.id!==id){ev.preventDefault();ev.dataTransfer.dropEffect='link'}},
   onDrop:ev=>{ev.preventDefault();const src=drag25.current;drag25.current=null
    if(src&&ev.dataTransfer.getData('application/x-aincrad-edge')===src.id)edit25(src.id,id,false,src.revision25)}
  }
 }
 const phase31=events.findLast(e=>e.task==='闭环阶段')?.text
 function reveal22(id){
  Bucket29(null)
  filter22(false);scopeTo24(null)
  Focus31({row:row.id,id})
 }
 return <details className="progress8" open={active(row)}><summary>开发进度 · {active(row)?view.filter(j=>j.state==='开发中').length+' 路开发 · ':''}{count}/{view.length} 个子任务已保存{events.some(e=>e.task==='断点恢复')?' · 已续跑':''}{phase31&&' · '+phase31}</summary>
 <nav className="map22"  aria-label="子任务状态">
 {canEdit&&<div className="tools36">
 <button type="button" disabled={saving36||!!draft36} onClick={()=>apply36({rev:revision36,lanes:lane36===2?1:2})} title="切换下一批并发数">{lane36===2?'双路并行':'串行执行'}</button>
 {!draft36?<button type="button" data-edit36="" onClick={()=>{Board30(false);Draft36({expected:revision25,rev:revision36,changes:[],rows:view});edgeNote25('预览模式 · 尚未改变执行顺序')}}>编辑连线</button>:<>
 <button type="button" disabled={saving36} onClick={()=>{Draft36(null);edgeNote25('已放弃草稿')}}>放弃</button>
 <button type="button" data-undo39="" disabled={saving36||!!stale36||!draft36.undo?.length} onClick={()=>{Draft36({...draft36,rows:draft36.undo.at(-1),undo:draft36.undo.slice(0,-1),changes:draft36.changes.slice(0,-1)});edgeNote25('已撤销上一步')}}>撤销连线</button>
 {draft36.changes.length>0&&<details><summary>变更预览 · {draft36.changes.length}</summary>{draft36.changes.map((x,i)=><div key={i}>{x.remove?'移除':'新增'} · {x.from} → {x.to}</div>)}</details>}
 <button type="button" disabled={saving36||!!stale36||!draft36.changes.length} onClick={()=>apply36({expected:draft36.expected,rev:draft36.rev,changes:draft36.changes})}>{stale36?'图已变化':'应用 '+draft36.changes.length+' 项'}</button></>}
 </div>}
 <button type="button" aria-pressed={board30} onClick={()=>Board30(!board30)}>{board30?'依赖图':'任务看板'}</button>
  {view.some(t=>t.blocked.length>0)&&<button type="button" onClick={()=>{
 const waiting=view.filter(t=>t.blocked.length)
 const target=waiting[(waiting.findIndex(t=>t.id===selected?.id)+1)%waiting.length]
 Focus31({row:row.id,id:target.id,card:true})
 Bucket29(null);filter22(false);scopeTo24({row:row.id,id:target.id});Board30(true)
 }}>查看阻塞 · {view.filter(t=>t.blocked.length).length}</button>}
 {lanes29.length>1&&<select aria-label="按任务状态筛选" style={{maxWidth:'12em'}} value={lane29?.[0]||''} onChange={ev=>{filter22(false);scopeTo24(null);Bucket29({row:row.id,state:ev.target.value})}}>
 <option value="">全部状态 · {view.length}</option>{lanes29.map(([state,items])=><option key={state} value={state}>{state} · {items.length}</option>)}</select>}
 {attention.length>0&&<button type="button" onClick={()=>reveal22(attention[0].id)}>定位异常 · {attention.length}</button>}
 {board30?<div className="board30" aria-label="任务看板">{(lane29?[lane29]:lanes29).map(([state,items])=><section key={state}>
 <strong>{state} · {items.length}</strong>
 {items.map(j=><button key={j.id} type="button" data-task30={j.id} {...drag31(j.id)}
 ref={node=>{if(node)cards31.current.set(j.id,node);else cards31.current.delete(j.id)}}
 onKeyDown={ev=>{
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey)return
  const i=items.indexOf(j),k={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[ev.key]
  if(!Number.isInteger(k))return
  ev.preventDefault();ev.stopPropagation();cards31.current.get(items[k].id)?.focus()
 }} aria-pressed={selected?.id===j.id} title={j.file} onClick={()=>{Bucket29(null);filter22(false);scopeTo24(selected?.id===j.id?null:{row:row.id,id:j.id})}}>
 <b>{j.id}</b><span>{j.file.split('/').pop()}</span>
 <small>{j.stopping33?'等待旧调用结束 · ':j.hold32?'已暂停 · ':j.priority32===1?'优先 · ':j.priority32===-1?'稍后 · ':''}{j.owner||j.members32?.[j.model===1?1:0]||'未派发'}{j.blocked.length?' · 等待 '+j.blocked.join('、'):''}</small>
 </button>)}</section>)}</div>:<div className="flow24 map35"><Paths35 levels={levels} nodes={new Map(preview36.map(t=>[t.id,t]))} selected={selected}/>{[...levels,...(unresolved.length?[unresolved]:[])].map((ids,i)=><div key={i} className="level24">
 <small>{ids===unresolved?'依赖异常':i?'→ 第 '+(i+1)+' 批':'起点'}</small>
 {ids.map(id=>{const j=nodes.get(id);return <button style={lane29&&lane29[0]!==j.state?{opacity:.55}:undefined} key={id} type="button" data-state22={j.state}
 {...drag31(id)} aria-pressed={selected?.id===id} title={j.file+' · '+j.state+' · 前置：'+(j.needs.join('、')||'无')} onClick={()=>{Bucket29(null);filter22(false);scopeTo24(selected?.id===id?null:{row:row.id,id})}}>{j.id} · {j.state}</button>})}</div>)}</div>}
  {board30&&canEdit&&<div className="dispatch32"><small>拖入或选中后点击</small>
 {slot32('priority',1,'优先')}{slot32('priority',0,'普通')}{slot32('priority',-1,'稍后')}
 {view[0]?.members32?.slice(0,2).map((m,i)=>slot32('model',i,(i?'② ':'① ')+m))}
  {selected?.stopping33&&<small role="status">正在中断，旧回复不会写入</small>}{selected?.lease33&&<><button data-cut33="" onClick={()=>handoff33(selected,-1)}>中断并暂停</button><small>选择成员会中断本次生成，下一批重新执行</small></>}
 {!selected?.lease33&&available32(selected)&&<button data-hold32="" onClick={()=>adjust32(selected.id,'hold',!selected.hold32,selected.rev32||0)}>{selected.hold32?'恢复派发':'暂停派发'}</button>}
 </div>}
 {!board30&&selected&&<small className="edge25">前置 {preview36.find(t=>t.id===selected.id).needs.join('、')||'无'}　→　{selected.id}　→　后续 {preview36.filter(t=>t.needs.includes(selected.id)).map(t=>t.id).join('、')||'无'}</small>}
 {canEdit&&<small className="edge25">{board30?'拖动卡片到后续任务以添加依赖，点击查看关联':'拖动前置任务到未派发任务，或选中后指定后续任务'}</small>}
 {canEdit&&selected&&<select aria-label="添加后续任务" value="" onChange={ev=>edit25(selected.id,ev.target.value)}>
 <option value="" disabled>添加后续任务…</option>
 {view.filter(t=>t.id!==selected.id&&!upstream.has(t.id)&&!t.needs.includes(selected.id)&&!['开发中','已保存'].includes(t.state)).map(t=><option key={t.id} value={t.id}>{t.id}</option>)}</select>}
 {canEdit&&preview36.flatMap(t=>(t.manual25||[]).map(src=><button key={src+':'+t.id} type="button" onClick={()=>edit25(src,t.id,true)}>撤销 {src} → {t.id}</button>))}
 {edgeMsg25&&<small role="status">{edgeMsg25}</small>}
 {selected?.handoff33>0&&<small>中断 {selected.handoff33} 次 · {selected.state==='已保存'?'已由 '+selected.owner+' 保存':selected.state}</small>}
 {selected&&selected.blocked.map(id=>nodes.has(id)?<button key={'block:'+id} type="button" onClick={()=>reveal22(id)}>定位阻塞项 · {id}</button>:<small key={'missing:'+id}>缺少依赖 · {id}</small>)}
 {selected&&<><small role="status">上游 {upstream.size} · 影响 {after28.size} 项</small><button type="button" onClick={()=>reveal22(selected.id)}>定位 {selected.id}</button><button type="button" onClick={()=>scopeTo24(null)}>退出关联视图</button></>}
 {count>0&&count<view.length&&<button type="button" aria-pressed={pending22} onClick={()=>{Bucket29(null);scopeTo24(null);filter22(!pending22)}}>{pending22?'显示全部':'仅未完成'}</button>}
 </nav>
 {view.filter(j=>lane29?lane29[0]===j.state:related?related.has(j.id):!pending22||count===view.length||j.state!=='已保存').map(j=>{
 const patch=events.findLast(x=>x.task==='修改中 '+j.id)?.text||events.findLast(x=>x.task==='已保存 '+j.id)?.text
 return <div key={j.id} className="job22" data-job31={j.id} tabIndex={-1}
 onKeyDown={ev=>{if(board30&&ev.target===ev.currentTarget&&ev.key==='Escape'&&cards31.current.has(j.id)){
  ev.preventDefault();ev.stopPropagation();Focus31({row:row.id,id:j.id,card:true})
 }}} ref={node=>{if(node)refs22.current.set(j.id,node);else refs22.current.delete(j.id)}}>
 <div className="row"><b title={j.owner||j.id}>{j.owner||j.id}</b><span className="clip grow" title={j.file}>{j.file}</span><small>{j.state}</small></div>
 {!!j.needs.length&&<div className="needs22">依赖 {j.needs.map(id=><button type="button" key={id} disabled={!view.some(t=>t.id===id)} onClick={()=>reveal22(id)}>{id} · {!downstream.has(id)?'缺失':j.blocked.includes(id)?'未就绪':'已保存'}</button>)}</div>}
 {downstream.get(j.id).size>0&&<div className="needs22">后续 → {[...downstream.get(j.id)].map(id=><button type="button" key={id} onClick={()=>reveal22(id)}>{id}</button>)}</div>}
 {patch&&<Patch12 text={patch} file={j.file} sha={events.findLast(x=>x.task==='分支版本 '+j.id)?.text} feedback={v=>{A(v);M("");E("")}}/>}</div>})}
 {anchor&&<section className="feedback13"><small>{anchor.filePath} · {anchor.side}行 {anchor.lineNumber} · {anchor.excerpt}</small>
 <div className="row"><input data-comment13="" autoFocus className="grow" value={msg} maxLength={800} placeholder="描述这行需要怎样修改…" onKeyDown={e=>e.stopPropagation()} onChange={e=>M(e.target.value)}/>
 {!canEdit&&draft&&!active(row)&&<button data-draft13="" disabled={!msg.trim()} onClick={()=>{draft(formatted());A(null);M('');E('已加入开发草稿 · 从 HEAD 开始')}}>加入开发草稿</button>}
 {canEdit&&anchor.side==='新'&&<button data-rework14="" disabled={busy||!msg.trim()||!anchor.sha} onClick={submit}>局部返工</button>}
 <button onClick={()=>{navigator.clipboard.writeText(formatted()).then(()=>E('已复制'),()=>E('无法复制，请选中内容复制'))}}>复制</button>
 <button onClick={()=>A('')}>关闭</button></div></section>}
 {err&&<small>{err}</small>}</details>
}
function Pane({s,tab,notice,P,U,S,openFork,focus,split,close,focused}){
 const {thread,member:who}=tab
 const [smart,Smart]=remember('smart20:'+thread,false)
 const [use19,Use19]=useState(false)
 const [recall,Recall]=useState(!!tab.kb18)
 const [drafts,setDrafts]=useState(()=>({[thread]:localStorage.getItem(scope+'draft:'+thread)||''}))
 function D(next){setDrafts(prev=>{const v=typeof next==='function'?next(prev):next;localStorage.setItem(scope+'draft:'+thread,v[thread]||'');return v})}
 const [team,T]=useState(()=>localStorage[scope+'team:'+thread]===undefined?Boolean(!tab.kb18&&tab.project&&who==='a'&&s.models.length>=2):localStorage[scope+'team:'+thread]==='true'),[model,M]=useState(localStorage[scope+'model:'+thread]||tab.model||'')
 useEffect(()=>{localStorage[scope+'model:'+thread]=model;localStorage[scope+'team:'+thread]=team},[model,team])
 const input=useRef(),end=useRef(),timer=useRef(),lock=useRef(false)
 const rows=s.tasks.filter(j=>j.thread===thread),latest=rows.at(-1),draft=drafts[thread]||'',person=s.people?.find(m=>m.id===who),chosen=person?.model||(s.models.includes(model)?model:team&&tab.project&&s.models.includes('Codex')?'Codex':s.models.find(m=>!s.external?.includes(m))||s.models[0])
 const busy=rows.find(active)
 const [review,V]=useState(localStorage[scope+'review:'+thread]||''),[image,Y]=useState(images.get(thread)||'')
 const [backup,Bk]=useState(localStorage[scope+'backup:'+thread]||'')
 const alternate=s.models.includes(review)&&chosen!==review?review:(tab.project&&s.models.find(x=>x!==chosen&&x.startsWith('API · ')))||s.models.find(x=>x!==chosen&&!s.external?.includes(x))||s.models.find(x=>x!==chosen)||''
 const suggestion=team&&tab.project?'':!draft&&!busy&&!image?hint(latest):''
 const put=file=>{
 if(!file||person)return
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>4194304)return notice('请选择 4 MB 以内的 PNG、JPEG 或 WebP 图片')
 if(!s.models.includes('Codex'))return notice('当前未发现 Codex 识图服务')
 const reader=new FileReader()
 reader.onload=()=>{images.set(thread,reader.result);Y(reader.result);T(false);M('Codex');input.current?.focus()}
 reader.readAsDataURL(file)
 }
 function clearImage(){images.delete(thread);Y('')}
 function accept(e){
 const f=[...(e.clipboardData||e.dataTransfer).files].find(x=>x.type.startsWith('image/'))
 if(f){e.preventDefault();put(f)}
 }

 useEffect(()=>{end.current?.scrollIntoView()},[thread,rows.length,latest?.status])
 useEffect(()=>{const x=input.current;if(x){x.style.height='auto';x.style.height=Math.min(165,Math.max(rows.length?48:70,x.scrollHeight))+'px'}},[draft,thread,rows.length])
 function fill(t){D(p=>({...p,[thread]:t}));input.current.focus()}
 async function send(j){
 if(lock.current)return
 if(!chosen){P('模型');return}
 if(!j&&!draft.trim()&&!image)return
 lock.current=true
 try{await call('send',{thread,project:tab.project,smart20:smart&&!team&&!image,tools19:use19,rag18:recall,member:who,model:chosen,other:alternate,backup:s.models.includes(backup)&&backup!==chosen&&backup!==alternate?backup:null,image:j?'':image,team:j?!!j.team:team,question:j?.question||draft.trim()||'请描述这张图片。'})
 Recall(false);Use19(false);if(!j&&image)clearImage();if(!j)D(p=>({...p,[thread]:textLeftAfterSubmission(p[thread]||'',draft)?.text??p[thread]}))}
 catch(e){notice(e.message)}finally{lock.current=false}
 }
 const tools=(t,m,j)=><div className="actions">{j&&<button title="从此处分支" onClick={()=>openFork(j)}><GitBranch/></button>}<button title="引用" onClick={()=>fill((draft?draft+'\n':'')+'> '+t.slice(0,1800).replaceAll('\n','\n> ')+'\n\n')}><MessageSquare/></button><button title="复制" onClick={()=>call('copy',t).then(()=>notice('已复制'))}><Copy/></button>{m?<button title="保存到成员记忆" onClick={()=>{S(m);U(t.slice(0,500));P('记忆')}}><Pin/></button>:<button title="重新编辑" onClick={()=>fill(t)}><PenLine/></button>}</div>
 const composer=<div className="compose" onDragOver={e=>e.preventDefault()} onDrop={accept}>
 <Queue rows={rows} notice={notice}/>
 {image&&<div className="thumb"><img src={image}/><button title="移除图片" onClick={clearImage}><X/></button></div>}
 <textarea onPaste={accept} ref={input} maxLength={6000} value={draft} onChange={e=>D({...drafts,[thread]:e.target.value})} onKeyDown={e=>{if(e.key==='Tab'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229&&suggestion){e.preventDefault();fill(suggestion);return}if(!e.nativeEvent.isComposing&&e.keyCode!==229&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}} placeholder={suggestion?suggestion:busy?'补充一句，下一轮发送…':team&&tab.project?'描述要实现的功能，Asuna 会定位源码并验证…':'给 '+names[who]+' 发送消息…'}/>
 {team&&<div className="row pairing"><small>{tab.project?'自主开发':'协作服务'}</small><select aria-label="协作服务" value={alternate} onChange={e=>{V(e.target.value);localStorage[scope+'review:'+thread]=e.target.value}}><option value="" disabled>选择服务</option>{s.models.filter(m=>m!==chosen).map(m=><option key={m}>{m}</option>)}</select><select aria-label="备用服务" value={s.models.includes(backup)&&backup!==chosen&&backup!==alternate?backup:''} onChange={e=>{Bk(e.target.value);localStorage[scope+'backup:'+thread]=e.target.value}}><option value="">不加备用</option>{s.models.filter(m=>m!==chosen&&m!==alternate).map(m=><option key={m}>{m}</option>)}</select>{tab.project?<button title="独立工作区 · 发送前确认源码范围" disabled={draft.startsWith('/dev ')} onClick={()=>{fill('/dev '+draft);input.current?.focus()}}>旧版 JS</button>:<button disabled={!!draft} title="填入 /refund，发送后创建独立退款测试项目" onClick={()=>D(v=>({...v,[thread]:'/refund'}))}>示例</button>}{s.cooling?.filter(x=>[chosen,alternate,backup].includes(x.model)).map(x=><small key={x.model}>{x.model} · {x.until>Date.now()?new Date(x.until).toLocaleTimeString()+' 后重试':'下次请求探测'}</small>)}</div>}
 <div className="row bar"><button data-tool19="" title="本次由成员选择扩展" aria-pressed={use19} className={use19?'tint':''} onClick={()=>s.hub19?.items.some(x=>x.enabled&&x.members.includes(who)&&(!x.project||x.project===tab.project))?Use19(!use19):P('扩展')}><Box/>{use19?'工具':''}</button>{(!team||tab.project)&&<button data-recall18="" aria-pressed={recall} title={team?'本次引用项目知识':'本次检索个人记忆与当前项目知识，发送前确认'} className={recall?'tint':''} onClick={()=>Recall(!recall)}><BookOpen/>{recall?'引用中':''}</button>}{!person&&<label className="upload" title="添加图片 · Codex"><Plus/><input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{put(e.target.files[0]);e.target.value=''}}/></label>}{who==='a'&&<button className={team?'tint':''} title={tab.project?'自主开发会读取所选项目 HEAD，定位文件并在独立工作区运行。':'简单问题直接答复，复杂任务并行处理。'} onClick={()=>{if(image)return notice('识图仅支持 Codex 私聊');if(!team&&s.models.length<2)return notice('需要两个模型服务');T(!team)}}>{team?<Users/>:<MessageSquare/>}{team?(tab.project?'自主开发':'自动协作'):'私聊'}</button>}
  {!team&&!image&&<button data-route20="" className={smart?'tint':''} title="按任务难度、能力、成本和额度选择模型" aria-pressed={smart} onClick={()=>smart||s.meter20?.items.some(m=>m.auto)?Smart(!smart):P('模型')}><Shuffle/>{smart?'智能路由':''}</button>}
 {(!smart||team||image)&&<button className="model" title={person?'在团队中编辑模型':chosen} onClick={()=>person?P('团队'):!s.models.length&&P('模型')}>{chosen?.split(':')[0]||'连接模型'}<ChevronDown size={13}/>{!person&&s.models.length>0&&<select disabled={!!image} aria-label="切换模型服务" value={chosen||''} onChange={e=>M(e.target.value)}><option value="" disabled>选择服务</option>{s.models.map(m=><option key={m}>{m}</option>)}</select>}</button>}
 <div className="grow"/>{busy&&!draft&&!image?<button className="send" title="停止本轮" onClick={()=>call('stop',busy.id)}><Square size={13} fill="currentColor"/></button>:<button data-send="yes" className="send" disabled={!draft.trim()&&!image} title={busy?'排队发送':'发送'} onClick={()=>send()}><ArrowUp size={20}/></button>}</div></div>
 return <main className={focused?'focused':''} onPointerDown={focus} onFocus={focus}>
 {!split&&tab.project&&<div className="projectname">{s.projects.find(p=>p.id===tab.project)?.name} · {names[who]}</div>}
 {split&&<div className="panehead"><span className="clip">{tab.project?s.projects.find(p=>p.id===tab.project)?.name+" / ":""}{tab.name||names[who]}</span><button title="关闭分屏" onClick={close}><X/></button></div>}
  {!rows.length?<section className="home"><div className="center"><div className="portrait"><Avatar who={who} large/></div><div className="identity16">{names[who]}　/　{jobs[who]}</div><h1>{who==='a'?'今天想完成什么？':'和'+names[who]+'聊聊'}</h1>{composer}
 <div className="ideas">{[[ListChecks,'拆解任务','帮我把这个目标拆成可执行的步骤：'],[Code2,'审查代码','请检查这段代码的边界条件和潜在问题：'],[PenLine,'润色文案','请保留原意，让下面的文字更简洁自然：']].map(([I,l,t])=><button key={l} onClick={()=>fill(t)}><I/>{l}</button>)}</div></div></section>:
 <><div className="stream scroll"><div className="center">{rows.filter(j=>j.status!=='ready').map(j=><article key={j.id}><div className="mine"><b>我</b><div className="bubble">{j.question}</div>{tools(j.question)}</div>
 <div className="reply">{!j.team&&JSON.parse(j.trace).some(t=>t.task==='智能路由')&&<details className="refs18"><summary>智能路由 · {j.model}</summary>{JSON.parse(j.trace).filter(t=>['智能路由','自动切换'].includes(t.task)).map(t=><p key={t.task}>{t.text}</p>)}</details>}{JSON.parse(j.trace).filter(t=>t.task==='知识检索'||t.task==='扩展调用'&&t.status!=='待审批').map(t=><div key={t.task} className="refs18">{t.task==='知识检索'?'引用':'工具 · '+t.status} · {t.text}</div>)}<b><small>{j.model}</small><Avatar who={who}/>{names[who]}</b>
  {!!j.team&&<><Open21 row={j}/><Progress8 row={j} canEdit={s.accepting?.includes(j.id)}/>{s.accepting?.includes(j.id)&&<Append10 id={j.id} row={j}/>}<Review9 row={j}/></>}{!!j.team&&!active(j)&&j.status==='completed'&&JSON.parse(j.trace).some(t=>t.task==='Edge · exit 0')&&<button onClick={()=>call('preview7',j.id).catch(e=>notice(e.message))}>查看浏览器验收截图</button>}{!!j.team&&!active(j)&&JSON.parse(j.trace).some(t=>t.work)&&<button className="tint" onClick={()=>window.dispatchEvent(new CustomEvent('bench6',{detail:{task:j.id,project:tab.project}}))}>{j.status==='completed'?'打开交付工作区':'检查工作区'}</button>}{!!j.team&&<details><summary>协作记录 · {JSON.parse(j.trace).length} 条</summary>{JSON.parse(j.trace).map((t,i)=><section key={t.dispatch||i}><strong>{t.task||names[t.id]} · {t.model} · {t.error||t.status}</strong>{t.text&&t.task!=='判断难度'&&<Rich text={/^(已保存|修改中) /.test(t.task)?t.text.split('\n')[0]:t.text}/>}</section>)}</details>}
 {s.partials?.[j.id]&&<div className="bubble"><Rich text={s.partials[j.id]}/></div>}{j.status==='pending'?<div className="row">预约 · {new Date(+j.answer).toLocaleString()}<button onClick={()=>call('stop',j.id)}>取消计划</button></div>:active(j)?<div className="row"><i/>{status[j.status]}<button onClick={()=>call('stop',j.id)}>取消</button></div>:j.status==='completed'?<><div className="bubble">{j.question.startsWith('/dev ')?<Delivery row={j}/>:<Rich text={j.answer}/>}</div>{tools(j.answer,who,j)}</>:<div className="row">{j.answer}{s.recoverable?.includes(j.id)?<button onClick={()=>call('resume8',j.id).catch(e=>notice(e.message))}><RefreshCw/>断点续跑</button>:<button onClick={()=>j.question.startsWith('〔图片〕')?notice('图片不落盘，请重新粘贴后发送'):send(j)}><RefreshCw/>重试</button>}</div>}</div></article>)}<div ref={end}/></div></div>
 <footer className="center">{composer}</footer></>}</main>
}
function remember(key,val){
 key=scope+key
 const [v,f]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))??val}catch{return val}})
 useEffect(()=>{localStorage.setItem(key,JSON.stringify(v))},[key,v])
 return [v,f]
}
function resize(e,set,right=false){
 const x=e.clientX,w=e.currentTarget.parentNode.offsetWidth
 const move=e=>set(Math.max(204,Math.min(390,w+(e.clientX-x)*(right?-1:1))))
 document.addEventListener('pointermove',move)
 document.addEventListener('pointerup',()=>document.removeEventListener('pointermove',move),{once:true})
}
function App(){
 const [welcome,guide]=useState(()=>new URLSearchParams(location.search).get('welcome')==='1'&&localStorage.getItem('intro4')!=='seen'&&(localStorage.getItem('intro4')==='started'||!localStorage.getItem('mode')))
 useEffect(()=>{if(welcome&&localStorage.intro4!=='seen')localStorage.intro4='started'},[welcome])
 function proceed(where){
  guide(false);localStorage.setItem('intro4','seen')
  if(where==='project')add()
  if(where==='models')P('模型')
  if(where==='pet')P('团队')
 }
 useEffect(()=>desk.onPet(event=>{if(event.kind==='team')P('团队')}),[])
 const [replayId,Replay]=useState('')
 useEffect(()=>{
  const open=e=>Replay(e.detail)
  window.addEventListener('open21',open)
  return ()=>window.removeEventListener('open21',open)
 },[])
 const [palette,PaletteOpen]=useState(false)
 useEffect(()=>{
  function shortcut(e){
   if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'&&!e.isComposing&&!document.querySelector('.shade,dialog[open]')){
    e.preventDefault();e.stopPropagation();PaletteOpen(v=>!v)
   }
  }
  window.addEventListener('keydown',shortcut,true)
  return ()=>window.removeEventListener('keydown',shortcut,true)
 },[])
 const [beside16,side16]=useState(false)
 const [bench,focusBench]=useState(null),[spaces,Spaces]=useState([])
 useEffect(()=>{
  for(const project of new Set(spaces.filter(x=>!x.task&&x.project).map(x=>x.project))){
   const group=spaces.filter(x=>x.project===project&&!x.task)
   const focused=group.find(x=>x.key===bench)
   if(focused)localStorage.setItem(scope+'recent13:'+project,String(focused.lane||0))
   localStorage.setItem(scope+'layout14:'+project,JSON.stringify(group.map(x=>x.lane||0)))
  }
 },[spaces,bench])
 function restore14(project){
  const active=Number(localStorage.getItem(scope+'recent13:'+project))
  try{
   const lanes=JSON.parse(localStorage.getItem(scope+'layout14:'+project))
   if(Array.isArray(lanes))for(const lane of lanes.slice(0,3))if([0,1,2].includes(lane))setBench({project,lane})
  }catch{}
  setBench({project,lane:[0,1,2].includes(active)?active:0})
 }
 function setBench(b){
 side16(false)
 P('')
 if(!b){focusBench(null);return}
 const key=b.task||(b.lane?b.project+':lane:'+b.lane:b.project)
 if(b.project&&!b.task)localStorage.setItem(scope+'recent13:'+b.project,String(b.lane||0))
 Spaces(prev=>prev.some(x=>x.key===key)?prev:[...prev,{...b,key}]);focusBench(key)
 }
 function closeBench(key){Spaces(a=>a.filter(x=>x.key!==key));focusBench(null)}
 useEffect(()=>{const fn=e=>setBench(e.detail);window.addEventListener('bench6',fn);return ()=>window.removeEventListener('bench6',fn)},[])
 const [s,set]=useState({tasks:[],projects:[],threads:[],notes:[],models:[],counts:{}})
 for(const m of s.people||[]){names[m.id]=m.name;jobs[m.id]=m.skill}
 const [panel,P]=useState(''),[member,S]=useState('a'),[note,U]=useState(''),[mode,F]=useState(localStorage.mode||'auto'),[q,Q]=useState(''),[toast,B]=useState('')
 const [nav,N]=remember('nav',true),[width,W]=remember('width',234),[wide,R]=remember('wide',300)
 const [fold,L]=remember('folders',{}),[dialog,A]=useState(null),[repo,G]=useState(''),[info,I]=useState(null)
 const first={thread:id(),member:'a'}
 const [layout,H]=remember('layout2',{tabs:[first],view:[first.thread],focus:first.thread,vertical:false})
 const {tabs,view,focus,vertical}=layout
 const paired=bench&&beside16
 const [pairSize,setPair]=remember('pair16',.36)
 const [chatSize,setChat]=remember('chat16',.5)
 const [stacked,stack]=remember('stacked16',false)
 const [flip,swap]=remember('reverse16',false)
 const newWindow=()=>api('window16')
 function pair16(){
  if(!paired&&view.length>1)H({...layout,view:[focus]})
  side16(!paired)
 }
 const timer=useRef(),ticket=useRef(0)
 function meta(k){return s.threads.find(x=>x.id===k)||{}}
 function title(j){return meta(j.thread).name||j.title||'新会话'}
 function find(k){const tab=tabs.find(x=>x.thread===k),j=s.tasks.find(x=>x.thread===k)
 return {...tab,project:meta(k).project??tab?.project,name:j?title(j):'新会话'}}
 const who=find(focus).member
 const recent=Array.from(new Map([...s.tasks].reverse().map(j=>[j.thread,j])).values()).sort((a,b)=>(meta(b.thread).pin||0)-(meta(a.thread).pin||0))
 const hot=s.tasks.filter(active)
 function notice(t){B(t);clearTimeout(timer.current);timer.current=setTimeout(()=>B(''),2500)}
 async function api(op,args){try{return await call(op,args)}catch(e){notice(e.message);return null}}
 function toggle(k){P(panel===k?'':k);Q('')}
 function show(k){focusBench(null);H(p=>({...p,focus:k,view:p.view.includes(k)?p.view:p.view.map(t=>t===p.focus?k:t)}))}
 function open(tab,beside=false){
 side16(false)
 focusBench(null)
 H(p=>{const k=tab.thread;return {...p,tabs:p.tabs.some(t=>t.thread===k)?p.tabs:[...p.tabs,tab],focus:k,view:beside?[p.focus,k]:p.view.includes(k)?p.view:p.view.map(t=>t===p.focus?k:t)}})
 P('');Q('');U('')
 }
 function jump(j,m='a',project=''){open(j?{thread:j.thread,member:j.member,model:j.model}:{thread:id(),member:m,project})}
 function close(k){
 if(images.has(k)||localStorage[scope+'draft:'+k]&&!s.tasks.some(j=>j.thread===k)){notice('新会话有未发送的草稿，请先发送或清空');return}
 H(p=>{
 const left=p.tabs.filter(t=>t.thread!==k)
 if(!left.length)return {...p,tabs:[first],view:[first.thread],focus:first.thread}
 const v=p.view.filter(x=>x!==k);if(!v.length)v.push(left.at(-1).thread)
 return {...p,tabs:left,view:v,focus:v.includes(p.focus)?p.focus:v[0]}
 })
 }
 function divide(){
 side16(false)
 focusBench(null)
 if(view.length>1){H({...layout,view:[focus]});return}
 const other=[...tabs].reverse().find(t=>t.thread!==focus)
 open(other||{thread:id(),member:'a',project:find(focus).project},true)
 }
 async function openFork(j){const a=await api('thread.fork',{thread:j.thread,task:j.id});if(a){show(j.thread);open(a,true)}}
 function confirmOp(label,action,value){A({label,action,value})}
 async function git(k){const t=++ticket.current;G(k);P('项目');I(null);const result=await api('project.read',{project:k});if(t===ticket.current)I(result)}
 async function add(){const k=await api('project.add');if(k){L({...fold,[k]:false});git(k)}}
 async function archive(k){if(await api('thread.archive',{thread:k})!==null){close(k);notice('已移到归档')}}
 function match(t){const a=q.trim().toLowerCase(),b=t.toLowerCase(),tokens=tokenizeSettingsSearchQuery(a);return b.includes(a)||tokens&&matchTitleWords(tokens,b,splitSettingsSearchWords(b),true)}
 useEffect(()=>{
  let alive=true,pending=false,dirty=false,retry,failures=0
  async function sync(){
   if(pending){dirty=true;return}
   pending=true
   try{do{dirty=false;const value=await call('state');if(alive){set(value);failures=0;clearTimeout(retry)}}while(alive&&dirty)}
   catch{if(alive&&++failures<=3){clearTimeout(retry);retry=setTimeout(sync,250*2**failures)}
    else if(alive)notice('同步中断，请重新打开工作台')}
   finally{pending=false}
  }
  const off=on(sync);sync()
  return ()=>{alive=false;clearTimeout(retry);off()}
 },[])
 useEffect(()=>{document.documentElement.dataset.theme=mode;localStorage.mode=mode},[mode])
 useEffect(()=>{window.onkeydown=e=>{
 if(document.querySelector('.replay21[open],.welcome4[open]'))return
 if(e.key==='Escape'){if(dialog)A(null);else P('');return}
 if(dialog||palette||!e.ctrlKey||document.querySelector('dialog[open]'))return
 if(e.shiftKey&&e.key.toLowerCase()==='n'){e.preventDefault();newWindow();return}
 if(bench&&e.key==='w'){e.preventDefault();focusBench(null);return}
 const action={n:()=>jump(),b:()=>N(!nav),'\\':divide,w:()=>close(focus)}[e.key]
 if(action){e.preventDefault();action()}
 }})
 function item(j){
 const k=j.thread,m=meta(k)
 return <div key={k} className={'entry '+(k===focus?'sel':'')} draggable onDragStart={e=>e.dataTransfer.setData('text/aincrad',k)}>
 <button className="grow" data-thread9={j.thread} title={title(j)} onClick={()=>jump(j)}>{!!m.pin&&<Pin size={12}/>}<span className="clip">{title(j)}</span>{hot.some(x=>x.thread===k)&&<i/>}</button>
 <div className="hover"><button title="重命名会话" onClick={()=>confirmOp('重命名会话',name=>api('thread.rename',{thread:k,name}),title(j))}><PenLine/></button>
 <button title={m.pin?'取消置顶':'置顶'} onClick={()=>api('thread.pin',{thread:k})}><Pin/></button>
 <button title="归档会话" onClick={()=>archive(k)}><Archive/></button></div></div>
 }
 function drop(e,project){e.preventDefault();const thread=e.dataTransfer.getData('text/aincrad');if(recent.some(j=>j.thread===thread)){api('thread.move',{thread,project});L({...fold,[project]:false})}}
 const project=s.projects.find(p=>p.id===repo)
 const workspaceName=b=>(s.projects.find(p=>p.id===b.project)?.name||'工作区')+(b.lane?' · 副本 '+b.lane:'')+(b.task?' · '+(s.tasks.find(j=>j.id===b.task)?.title||'交付'):'')
 function commands(){
  const ops=[
   [SquarePen,'新建会话',()=>jump(),'Ctrl N'],
   [Search,'搜索消息内容',()=>{Q('');P('搜索')}],
   [AppWindow,'新建窗口',newWindow,'Ctrl Shift N'],
   [Clock3,'后台任务',()=>P('任务')],
   [Users,'团队成员',()=>P('团队')],
   [FolderOpen,'打开文件夹',add],
   [PanelLeft,nav?'折叠侧栏':'显示侧栏',()=>N(!nav),'Ctrl B'],
   [Columns2,view.length>1?'合并分屏':'并排会话',divide],
   [Settings2,'偏好设置',()=>P('偏好设置')],
   [Users,'打开 Asuna 桌宠',()=>call('petOpen').catch(()=>notice('暂时无法打开桌宠，请检查窗口数量'))],
   [Settings2,'模型与用量',()=>P('模型')],
   [Search,'快速入门',()=>guide(true)]
  ].map(([icon,name,act,hint])=>({icon,name,act,hint,key:name,group:'命令'}))
  return [
   ...hot.map(j=>({key:'task:'+j.id,icon:Clock3,name:j.question,group:'执行中',act:()=>jump(j)})),
   ...ops.slice(0,2),
   ...s.projects.map(p=>({key:'code:'+p.id,icon:Code2,name:p.name,group:'开发工作区',alias:'代码 terminal',act:()=>setBench({project:p.id})})),
   ...s.projects.filter(p=>['0','1','2'].includes(localStorage.getItem(scope+'recent13:'+p.id))).map(p=>({key:'restore13:'+p.id,icon:Code2,name:'继续上次工作区 · '+p.name,group:'恢复',act:()=>restore14(p.id)})),
   ...spaces.filter(b=>b.task).map(b=>({key:'patch:'+b.key,icon:GitBranch,name:workspaceName(b),group:'交付',act:()=>focusBench(b.key)})),
   ...ops.slice(2),
   ...s.projects.map(p=>({key:'project:'+p.id,icon:Folder,name:p.name,group:'项目详情',act:()=>git(p.id)})),
   ...recent.filter(j=>!meta(j.thread).archived).map(j=>({key:'thread:'+j.thread,icon:MessageSquare,name:title(j),group:'会话',act:()=>jump(j)})),
   ...[[Sun,'浅色','light'],[Moon,'深色','dark'],[Monitor,'跟随系统','auto']].map(([icon,name,value])=>({key:value,icon,name,group:'外观',act:()=>F(value)}))
  ]
 }
 const replayRow=s.tasks.find(x=>x.id===replayId)
 const pending19=s.hub19?.pending?.[0]
 return <div className="app">{welcome&&!pending19&&<Welcome4 finish={proceed} count={s.models.length} mode={mode} choose={F}/>}{replayRow&&!pending19&&<Replay21 key={replayId} row={replayRow} close={()=>Replay('')}/>}{pending19&&<Approval19 key={pending19.id} item={pending19} name={names[pending19.member]}/>} {palette&&<Palette items={commands()} dismiss={()=>PaletteOpen(false)}/>}{nav&&<aside className="side" style={{width}}>
 <div className="brand"><img alt="" className="logo" src="avatars/a.svg"/>Aincrad<small title="Aincrad 2.1 预览 · 社区版">社区版</small><button className="helpB4" title="快速入门" onClick={()=>guide(true)}>?</button></div>
 {[[SquarePen,'新建会话',()=>jump(),'Ctrl N'],[Search,'命令与搜索',()=>PaletteOpen(true),'Ctrl K'],[Clock3,'任务',()=>toggle('任务'),s.office22?.length?'待审批':hot.length||''],[Users,'团队',()=>toggle('团队')],[Box,'扩展',()=>toggle('扩展')],[BookOpen,'记忆',()=>{U('');S(who);toggle('记忆')}]].map(([Icon,label,act,h])=><button data-nav18={label} key={label} className={panel===label?'sel':''} onClick={act}><Icon/>{label}<small>{h}</small></button>)}
 <div className="grow scroll">
 <label className="row">项目<div className="grow"/><button title="添加项目" onClick={add}><Plus/></button></label>
 {!s.projects.length&&<button className="muted" onClick={add}><FolderOpen/>打开文件夹</button>}
 {s.projects.map(p=><div key={p.id} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,p.id)}>
 <div className="entry folder"><button className="grow" title={p.folder} onClick={()=>L({...fold,[p.id]:!fold[p.id]})}>{fold[p.id]?<Folder/>:<FolderOpen/>}<span className="clip">{p.name}</span></button>
 <button className="launch16" title="开发工作区" onClick={()=>setBench({project:p.id})}><Code2/></button><div className="hover"><button title="项目详情"  onClick={()=>git(p.id)}><Ellipsis/></button><button title="重命名项目" onClick={()=>confirmOp('重命名项目',name=>api('project.rename',{project:p.id,name}),p.name)}><PenLine/></button><button title="项目新会话" onClick={()=>{L({...fold,[p.id]:false});jump(null,'a',p.id)}}><Plus/></button></div></div>
 {!fold[p.id]&&<div className="children">{recent.filter(j=>meta(j.thread).project===p.id&&!meta(j.thread).archived).map(item)}</div>}</div>)}
 <div onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,'')}><label>独立会话</label>
 {recent.filter(j=>!meta(j.thread).project&&!meta(j.thread).archived).map(item)}
 {!recent.length&&<div className="none">暂无会话</div>}</div></div>
 <button title="偏好设置" className="foot" onClick={()=>toggle('偏好设置')}><Avatar who="a"/><div>Asuna<small>{s.models.length?'模型服务 · '+s.models.length:'未连接'}</small></div><Settings2/></button>
 <div className="grab" onPointerDown={e=>resize(e,W)}/></aside>}
 <div className={'desk grow'+(paired?' pair16'+(stacked?' stack16':'')+(flip?' flip16':''):'')} style={{'--pair':(pairSize*100)+'%','--chat':(chatSize*100)+'%','--offset':(54*(1-pairSize))+'px'}}><header className="top"><button title="侧栏 Ctrl+B" onClick={()=>N(!nav)}><PanelLeft/></button>
 <div className="tabs grow">{tabs.map(t=><div key={t.thread} className={'tab '+(!bench&&focus===t.thread?'selected':'')}><button title={find(t.thread).name} onClick={()=>show(t.thread)}><span className="clip">{find(t.thread).name}</span></button><button title="关闭标签" onClick={()=>close(t.thread)}><X size={13}/></button></div>)}{spaces.map(b=><div key={b.key} className={'tab '+(bench===b.key?'selected':'')}><button data-work16="" title={workspaceName(b)} onClick={()=>{P('');focusBench(b.key)}}><Code2/><span className="clip">{workspaceName(b)}</span></button></div>)}</div>
 <button title="新建窗口 · Ctrl+Shift+N" data-window16="" onClick={newWindow}><AppWindow/><span className="layoutLabel">新窗口</span></button>
 <button title="新建标签" onClick={()=>jump()}><Plus/><span className="layoutLabel">标签</span></button>
 {!nav&&<button title="命令与搜索 Ctrl+K" onClick={()=>PaletteOpen(true)}><Search/></button>}
 {hot.length>0&&<button className="live16" onClick={()=>P('任务')}><i/><span className="clip">{JSON.parse(hot.at(-1).trace).findLast(t=>t.status==='生成中')?.task||'执行中'} · {hot.length}</span></button>}
 <button title="团队" onClick={()=>toggle('团队')} className="stack" aria-pressed={panel==='团队'}><Users/>团队</button>
 {paired&&<><button title="切换布局" data-stack16="" onClick={()=>stack(!stacked)}><PanelsTopLeft/></button><button title="交换面板" data-flip16="" onClick={()=>swap(!flip)}><RefreshCw/></button></>}
 {view.length>1&&<button title="切换分屏方向"  onClick={()=>H({...layout,vertical:!vertical})}><Rows2/></button>}
 {bench?<button data-pair16="" className={paired?'tint':''} title="聊天与开发并排" onClick={pair16}><Columns2/></button>:<button className={view.length>1?'tint':''} title="分屏" onClick={divide}><Columns2/><span className="layoutLabel">分屏</span></button>}</header>
 <div inert={!!bench&&!paired} style={bench&&!paired?{display:'none'}:undefined} className={'panes '+(view.length>1?'split ':'')+(vertical?'vertical':'')}>{view.map((k,i)=><React.Fragment key={k}>{i===1&&<Seam kind="chats" axis={vertical?'y':'x'} ratio={chatSize} set={setChat}/>}<Pane key={k} {...{s,notice,P,U,S,openFork}} tab={find(k)} split={view.length>1} focused={focus===k} focus={()=>{if(focus!==k)show(k)}} close={()=>H(p=>({...p,focus:p.view.find(x=>x!==k),view:p.view.filter(x=>x!==k)}))}/></React.Fragment>)}</div>
 {paired&&<Seam kind="pair" ratio={pairSize} set={setPair} reset={.36}/>}
 {spaces.map(b=><div key={b.key} hidden={bench!==b.key}><Bench activity20={laneActivity(s,b)} assistant={b.project&&!b.task&&!b.lane?<Agent12 s={s} project={b.project} jump={j=>{focusBench(null);jump(j)}}/>:null} models={s.models} target={b} minimize={()=>focusBench(null)} switcher={<select data-space11="" aria-label="切换工作区" value={b.key} onChange={e=>focusBench(e.target.value)}>{spaces.map((x,i)=><option key={x.key} value={x.key}>{[workspaceName(x),laneActivity(s,x)].filter(Boolean).join(' · ')}</option>)}</select>} close={()=>closeBench(b.key)} compose={pair=>{
 if(!b.project)return notice('请从项目页进入')
 const key=id();localStorage[scope+'draft:'+key]='/stack '+pair.join(' ')+' | ';localStorage[scope+'team:'+key]='true'
 setBench(null);P('');open({thread:key,member:'a',project:b.project})
 }}/></div>)}
 </div>
 {dialog&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)A(null)}}><form onSubmit={e=>{e.preventDefault();dialog.action(dialog.value?.trim());A(null)}}><h3>{dialog.label}</h3>{dialog.value!==undefined&&<input maxLength={90} autoFocus onFocus={e=>e.target.select()} value={dialog.value} onChange={e=>A({...dialog,value:e.target.value})}/>}<div className="row"><div className="grow"/><button type="button" onClick={()=>A(null)}>取消</button><button className="tint" disabled={dialog.value!==undefined&&!dialog.value.trim()}>确认</button></div></form></div>}
 {panel&&<aside className="panel" style={{width:['团队','记忆','扩展','模型'].includes(panel)?Math.max(346,wide):wide}}><div className="grab left" onPointerDown={e=>resize(e,R,true)}/><header>{panel}<div className="grow"/><button onClick={()=>P('')}><X/></button></header>
 <div className="scroll grow">
 {panel==='项目'&&project&&<><strong>{project.name}</strong><small>{project.folder}</small><button className="tint" onClick={()=>setBench({project:repo})}>开发工作区</button><label>首次打开基于已提交版本，之后恢复上次工作树</label>
 {['0','1','2'].includes(localStorage.getItem(scope+'recent13:'+repo))&&<button data-resume13="" title="重新打开上次的工作树和已保存文件，不重放命令" onClick={()=>restore14(repo)}>继续上次工作区</button>}
 <div className="row">{[1,2].map(lane=><button key={lane} data-lane={lane} onClick={()=>setBench({project:repo,lane})}>独立副本 {lane}</button>)}</div><button onClick={()=>git(repo)}><RefreshCw/>刷新</button>
 {!info?'读取中…':info.error||<><p>{info.branch} · {info.trees.length} 个工作树</p>{info.worktrees?.map(row=><div key={row.id} title={row.id} style={{overflowWrap:'anywhere',paddingBlock:4}}>{row.label}</div>)}{info.conflicts>0&&<strong>冲突 · {info.conflicts}</strong>}<label>工作区变更 · {info.changed.length} 项</label>{info.changed.slice(0,60).map(f=><div key={f}>{f}</div>)}<label>最近提交</label>{info.log.map((x,i)=><div className="person" key={i}>{x}</div>)}</>}
 <button onClick={()=>confirmOp('移除项目？保留文件和会话',async()=>{await api('project.remove',{project:repo});P('')})}>移除项目</button></>}

 {panel==='归档会话'&&<>{!s.threads.some(t=>t.archived)&&<small>暂无归档</small>}{recent.filter(j=>meta(j.thread).archived).map(j=><div className="row" key={j.thread}><span className="grow clip">{title(j)}</span><button title="恢复" onClick={()=>api('thread.archive',{thread:j.thread})}><ArchiveRestore/></button><button title="删除" onClick={()=>confirmOp('永久删除这段会话？',async()=>{await api('thread.delete',{thread:j.thread});for(const key of ['draft:','team:','model:','smart20:'])localStorage.removeItem(scope+key+j.thread)})}><Trash2/></button></div>)}</>}
 {panel==='团队'&&<Team17 s={s} jump={jump} memory={m=>{U('');S(m);P('记忆')}} Avatar={Avatar} names={names} jobs={jobs} hot={hot}/>}
 {panel==='搜索'&&<input autoFocus placeholder="搜索标题、消息和回答" value={q} onChange={e=>Q(e.target.value)}/>}
 {panel==='任务'&&<Office22 s={s}/>}
 {panel==='任务'&&hot.length>0&&<><label>后台执行 · {hot.length}</label>{hot.map(j=><div key={j.id} className="person"><div className="grow clip"><strong>{j.question}</strong><small>{s.reviews15?.[j.id]?'等待继续':JSON.parse(j.trace).at(-1)?.task||status[j.status]}</small></div><Gate15 s={s} row={j}/><button onClick={()=>call('stop',j.id)}>停止</button></div>)}</>}
 {['任务','搜索'].includes(panel)&&<><label>{panel==='任务'?'共 '+s.total+' 项 · 已完成 '+s.counts.completed:'搜索结果'}</label>{[...s.tasks].reverse().filter(j=>!meta(j.thread).archived).filter(j=>panel==='任务'||match(title(j)+' '+j.question+' '+j.answer)).map(j=><div key={j.id} className="row"><button className="task grow" onClick={()=>jump(j)}><span className="clip">{j.question}</span><small>{names[j.member]} · {status[j.status]}</small></button>{j.status==='completed'&&j.question.startsWith('办公 · ')&&JSON.parse(j.trace).some(t=>t.task==='PDF 交付')&&<><button onClick={()=>call('reveal22',j.id)}>文件</button><button title="导出纯文本交接包" onClick={()=>call('export23',j.id).catch(e=>alert(e.message))}>交接</button></>}<Open21 row={j}/></div>)}</>}
 {panel==='模型'&&s.meter20&&<Models20 {...{s,confirmOp}}/>}
 {panel==='扩展'&&<Hub19 {...{s,names,confirmOp}}/>}
 {panel==='记忆'&&<Memory18 ask={(project,m)=>open({thread:id(),project,member:m,kb18:true})} {...{s,names,member,S,note,U,confirmOp}} project={spaces.find(x=>x.key===bench)?.project||find(focus).project}/>}
 {panel==='偏好设置'&&<><Assistant Avatar={Avatar}/><label>外观</label><div className="row">{[[Monitor,'auto','系统'],[Sun,'light','浅色'],[Moon,'dark','深色']].map(([I,k,l])=><button key={k} className={mode===k?'sel':''} onClick={()=>F(k)}><I/>{l}</button>)}</div><button data-services="" onClick={()=>P('模型')}><Gauge/>模型与路由</button><button onClick={()=>P('归档会话')}><Archive/>归档会话</button></>}
 </div></aside>}
  {toast&&<div className="toast">{toast}</div>}</div>
}
createRoot(document.getElementById('root')).render(new URLSearchParams(location.search).get('pet')==='1'?<Pet24 floating/>:<App/>)

function Approval19({item,name}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 const decide=allow=>call('hub19',{op:'decide',id:item.id,allow}).catch(()=>{})
 return <dialog className="approval19" ref={ref} onCancel={e=>{e.preventDefault();decide(false)}}>
 <small>{name} · {item.project||'独立会话'} · {item.model}</small><h2>{item.label}</h2>
 <strong>{item.title}</strong><p>{item.goal}</p><pre>{item.detail}</pre>
 <div className="row"><button data-deny19="" onClick={()=>decide(false)}>拒绝</button><div className="grow"/><button className="tint" data-allow19="" onClick={()=>decide(true)}>允许一次</button></div></dialog>
}
