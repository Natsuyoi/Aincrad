import React,{useState} from 'react'
import {Plus,ChevronLeft,ChevronRight,Trash2,RefreshCw} from 'lucide-react'
const money=n=>'¥'+(n/10000).toFixed(4).replace(/0{1,2}$/,'').replace(/\.$/,'')
const units=x=>Math.round(Number(x)*10000)
const protocols={openai:'OpenAI 兼容',anthropic:'Anthropic',gemini:'Gemini',ollama:'Ollama'}
export function Models20({s,confirmOp}){
 const {items,sources,amount,unknown,calls,cap,reset}=s.meter20
 const [page,P]=useState('list'),[error,E]=useState(''),[busy,B]=useState(false)
 const [budget,C]=useState(cap/10000)
 const edit=items.find(x=>x.name===page)
 const [policy,V]=useState(null)
 const [cfg,D]=useState({protocol:'openai',url:'',alias:'',model:'',key:''})
 const src=sources.find(x=>x.name===page)
 const go=k=>{P(k);E('');D(c=>({...c,key:''}))}
 async function save(v){
  B(true);E('')
  try{
   await desk.call('meter20',v)
   if(v.op==='add')D({protocol:'openai',url:'',alias:'',model:'',key:''})
   go('list')
  }catch(e){E(e.message.split('Error: ').pop())}finally{B(false)}
 }
 const ranked=items.slice().sort((a,b)=>Number(b.auto)-Number(a.auto)||b.calls-a.calls)
 const field=(key,label,type='text',placeholder='')=><label>{label}<input type={type} autoComplete="off" placeholder={placeholder} data-field20={key} value={cfg[key]} onChange={e=>D({...cfg,[key]:e.target.value})}/></label>
 const flag=(k,title)=><label className="row"><span className="grow">{title}</span><input data-flag20={k} type="checkbox" checked={!!policy[k]} onChange={e=>V({...policy,[k]:e.target.checked})}/></label>
 return <section className="models20">
 {page!=='list'&&<button className="back20" onClick={()=>go('list')}><ChevronLeft/>模型与额度</button>}
 {page==='list'?<>
 <button data-budget20="" className="summary20" onClick={()=>{C(cap/10000);go('budget')}}>
 <span className="row"><small className="grow">今日预估 · 本机</small><ChevronRight/></span>
 <strong>{money(amount)} <small>/ {cap?money(cap):'不限额'}</small></strong>
 {cap>0&&<progress max={cap} value={Math.min(amount,cap)}/>}
 <small>{calls} 次调用{unknown?' · '+unknown+' 次未计价':''} · {new Date(reset).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} 重置</small>
 </button>
 <div className="row"><b className="grow">模型服务</b><button title="重新检测" onClick={()=>desk.call('scan')}><RefreshCw/></button><button data-new20="" className="tint" onClick={()=>go('add')}><Plus/>接入</button></div>
 <small>仅已开启的模型参与智能路由。次数为本机日限，不代表供应商余额。</small>
 {ranked.map(m=><button key={m.name} data-edit20={m.name} className="line20" onClick={()=>{V({...m,price:m.cost===null?'':String(m.cost/10000)});go(m.name)}}>
 <span className="grow"><strong>{m.name}</strong>
 <small>{m.reason||(m.remaining===null?m.calls+' 次调用':'剩余 '+m.remaining+' / '+m.limit+' 次')} · {m.cost===null?'未计价':money(m.cost)+'/次'}</small></span>
 <small className={m.auto?'active20':''}>{m.auto?'自动':'手动'}</small><ChevronRight/></button>)}
 </>:page==='budget'?<>
 <b>每日预估预算</b>
 <label>人民币 · 0 表示不限额<input type="number" data-cap20="" min="0" step="0.0001" value={budget} onChange={e=>C(e.target.value)}/></label>
 <small>所有模型共享。在发出请求前计入一次，包括失败、探测与重试。设置上限后，未计价模型将暂停调用。实际账单以服务商为准。</small>
 <button className="tint" disabled={busy||budget===''} data-save20="" onClick={()=>save({op:'budget',cap:units(budget)})}>保存预算</button>
 </>:page==='add'?<>
 <b>添加连接</b>
 <select data-protocol20="" value={cfg.protocol} onChange={e=>D({...cfg,protocol:e.target.value,key:'',url:''})}>{Object.entries(protocols).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select>
 {field('alias','别名','text','英文字母、数字、点、短横线')}
 {field('url','服务根地址','url',cfg.protocol==='ollama'?'http://127.0.0.1:11434':'https://…/v1')}
 {field('model','模型 ID')}{field('key','API 密钥（可选）','password')}
 <small>远程服务限 HTTPS。密钥使用系统加密保存在本机。新连接默认不参加自动路由。</small>
 <button data-save20="" className="tint" disabled={busy||!cfg.url||!cfg.alias||!cfg.model} onClick={()=>save({op:'add',...cfg})}>保存连接</button>
 </>:edit&&policy?<><b>{edit.name}</b>
 <small>{src?protocols[src.protocol]+' · '+src.model+' · '+src.url:'沿用现有服务，不改动原始配置'}</small>
 {flag('auto','参与智能路由')}{flag('code','适合代码任务')}{flag('tools','支持工具规划')}
 <label>能力评分 · {policy.quality}<input data-quality20="" type="range" min="0" max="100" value={policy.quality} onChange={e=>V({...policy,quality:Number(e.target.value)})}/></label>
 <label>单次预估成本（¥）<input type="number" min="0" step="0.0001" placeholder="未知" data-price20="" value={policy.price} onChange={e=>V({...policy,price:e.target.value})}/></label>
 <label>每日调用上限 · 0 不限<input type="number" min="0" data-limit20="" value={policy.limit} onChange={e=>V({...policy,limit:e.target.value})}/></label>
 <small>今日成功 {edit.success} / {edit.calls} · {money(edit.amount)}{edit.reason?' · '+edit.reason:''}{edit.until>Date.now()?' · '+new Date(edit.until).toLocaleTimeString()+' 后重试':''}</small>
 <div className="row">{src&&<button title="移除连接" onClick={()=>confirmOp('移除该模型连接和密钥？',()=>save({op:'remove',id:src.id}))}><Trash2/></button>}<button onClick={()=>desk.call('probe',edit.name)}>测试连接</button><div className="grow"/><button data-save20="" className="tint" disabled={busy||policy.limit===''} onClick={()=>save({...policy,op:'policy',limit:Number(policy.limit),cost:policy.price===''?null:units(policy.price)})}>保存</button></div>
 <small>{s.health?.[edit.name]}</small>
 </>:null}
 {error&&<small role="alert">{error}</small>}
 </section>
}
