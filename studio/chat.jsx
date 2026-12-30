import React,{useState} from 'react'
import {Pencil,Check,X,Clipboard,Quote} from 'lucide-react'
export function Queue({rows,notice}){
 const [editing,E]=useState(''),[text,T]=useState('')
 const change=async(j,remove=false)=>{
 try{await window.desk.call('queue',{id:j.id,remove,text});E('')}catch{notice('该消息已开始执行，不能再修改')}
 }
 return <div className="queue">{rows.filter(j=>j.status==='ready').map(j=><div className="row" key={j.id}>
 <small>待发送</small>{editing===j.id?<input autoFocus maxLength={6000} value={text} onChange={e=>T(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')E('');if(e.key==='Enter'&&!e.nativeEvent.isComposing&&text.trim())change(j)}}/>:<span className="grow clip">{j.question}</span>}
 {editing===j.id?<button title="确认修改" disabled={!text.trim()} onClick={()=>change(j)}><Check/></button>:<button title="修改排队消息" onClick={()=>{E(j.id);T(j.question)}}><Pencil/></button>}
 <button title="撤回排队消息" onClick={()=>change(j,true)}><X/></button>
 </div>)}</div>
}
export function hint(row){
 if(!row||row.status!=='completed')return ''
 if(row.question.startsWith('〔图片〕'))return '把刚才识别出的内容整理成可复制的纯文本，保留数字和原有大小写。'
 if(row.team&&/验收|测试/.test(row.question))return '再补充异常输入和重复提交两种情况，按前置条件、操作、预期整理成测试表格。'
 const topic=row.question.split(/[，。；\n]/)[0].replace(/\s+/g,' ').slice(0,26)
 if(row.answer.includes('```'))return '针对「'+topic+'」补充边界测试，列出运行命令和预期结果。'
 if(/方案|计划|步骤|流程/.test(row.question))return '把「'+topic+'」整理成可勾选的执行清单，每项写出验收标准。'
 if(row.team)return '结合刚才的协作记录，指出「'+topic+'」还有哪些分歧和未验证事项。'
 return '针对「'+topic+'」，给我一个具体例子和容易出错的地方。'
}
export function Code({text}){
 const [ok,set]=useState(false)
 return <div className="code"><button title="复制代码" onClick={async()=>{await window.desk.call('copy',text);set(true);setTimeout(()=>set(false),1600)}}>{ok?<Check/>:<Clipboard/>}</button><pre>{text}</pre></div>
}
export function Services({s}){
 const [checking,C]=useState('')
 return <><label>模型服务 · {s.models.length}</label>{s.models.map(m=><div key={m} className="service row"><div className="grow">{m}<small>{s.health?.[m]||'已发现 · 未验证'}</small></div>
 <button title="发送一道算术题验证连接" disabled={!!checking} onClick={async()=>{C(m);try{await window.desk.call('probe',m)}finally{C('')}}}>{checking===m?'检测中':'测试'}</button>
 </div>)}<small>测试会发送一道算术题，外部服务可能计费。团队模式会在所选两项服务间共享本次任务与产出。</small></>
}
