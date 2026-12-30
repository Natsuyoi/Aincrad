import React,{useState} from 'react'
import {Monitor,ArrowUpRight} from 'lucide-react'
export function Office22({s}){
 const [open,O]=useState(false),[url,U]=useState(''),[goal,G]=useState(''),[error,E]=useState('')
 const [handoff,H]=useState(false)
 const [mode,D]=useState('local'),[host,T]=useState(''),[port,P]=useState('22'),[user,R]=useState(''),[muse,V]=useState(false)
 const [wins,W]=useState([]),[controls,C]=useState([]),[token,K]=useState(''),[text,X]=useState('')
 const [raw,F]=useState('')
 const target=controls.find(x=>x.token===token)
 async function load(id){
  C([]);K('');X('');E('')
  try{if(id){const rows=await desk.call('controls23',id);C(rows);if(!rows.length)E('未找到可操作的标准控件')}else W(await desk.call('windows23'))}catch(e){E(e.message)}
 }
 async function read(f){
  F('');if(!f)return
  try{if(f.size>40000)throw Error('交接包过大');const data=await f.text();G(await desk.call('decode23',data));F(data);E('')}catch(e){E(e.message)}
 }
 const [a,A]=useState(''),[b,B]=useState('')
 const first=a||s.models.find(m=>m==='Codex')||s.models[0],second=b||s.models.find(m=>m==='DeepSeek Harness'&&m!==first)||s.models.find(m=>m!==first)
 async function send(op,v){E('');try{await desk.call(op,v);O(false);if(op==='office22')H(false);if(op==='device23'){F('');K('');C([]);X('');W([])}}catch(e){E(e.message)}}
 return <section className="office22">
 <button data-office22="" onClick={()=>O(!open)}><Monitor/>办公助手<span className="grow"/>{open?'收起':'新建'}<ArrowUpRight/></button>
 {open&&<form onSubmit={e=>{e.preventDefault();mode==='review'?send('device23',{kind:'muse',raw}):mode==='desktop'?send('device23',{token,text}):mode==='rdp'?send('device23',{kind:'rdp',host,port}):send('office22',{goal,url,a:first,b:second,open:handoff,muse,remote:mode==='ssh'?{host,user,port}:null})}}>
 <select data-mode23="" aria-label="操作环境" value={mode} onChange={e=>{D(e.target.value);F('');P(e.target.value==='rdp'?'3389':'22');E('');C([]);K('');W([]);X('')}}>
 <option value="local">本机 · 网页简报</option><option value="desktop">桌面 · 应用控件</option><option value="ssh">SSH · 远端网页</option>{s.models.includes('Muse')&&<option value="review">Muse · 交接复核</option>}<option value="rdp">云电脑 · 远程桌面</option></select>
 {mode==='review'?<>
 <input type="file" accept=".json" data-import23="" onChange={e=>read(e.target.files[0])}/>
 <small>从另一台设备导入交接包。仅校验内容一致性，请核对来源。授权不会随包转移。</small>
 {raw&&<pre>{goal}</pre>}<button data-review23="" className="tint" disabled={!raw}>预览并请求复核</button>
 </>:mode==='desktop'?<>
 <button type="button" data-list23="" onClick={()=>load()}>读取应用窗口</button>
 {!!wins.length&&<select key={wins[0].token} aria-label="窗口" defaultValue="" onChange={e=>load(e.target.value)}><option disabled value="">选择窗口</option>{wins.map(w=><option key={w.token} value={w.token}>{w.name}</option>)}</select>}
 {!!controls.length&&<select aria-label="控件" value={token} onChange={e=>K(e.target.value)}><option value="">选择控件</option>{controls.map(c=><option key={c.token} value={c.token}>{{fill:'填写',invoke:'点击',toggle:'切换'}[c.op]} · {c.name} {c.state}</option>)}</select>}
 {target?.op==='fill'&&<textarea data-fill23="" required value={text} maxLength={4000} placeholder="仅填入空白非密码框" onChange={e=>X(e.target.value)}/>}
 <small>仅本地检查标准控件，不向模型发送窗口信息。点击可能立即提交，请核对目标。</small>
 <button data-preview23="" disabled={!target} className="tint">预览操作</button></>:<>
 {mode!=='local'&&<><input data-host23="" required value={host} onChange={e=>T(e.target.value)} placeholder="主机名或 IPv4"/>
 <label>端口<input data-port23="" required type="number" min="1" max="65535" value={port} onChange={e=>P(e.target.value)}/></label></>}
 {mode==='rdp'?<><small>审核后交给 Windows 远程桌面，不保存密码。</small><button data-rdp23="" className="tint">请求连接</button></>:<>
 {mode==='ssh'&&<><input data-user23="" required value={user} onChange={e=>R(e.target.value)} placeholder="SSH 用户名"/><small>使用系统 OpenSSH 已信任的主机。下方填写远端回环网页地址。</small></>}
 <input required data-url22="" value={url} placeholder="http://127.0.0.1:端口/路径" onChange={e=>U(e.target.value)}/>
 <details><summary>导入交接包</summary><small>只导入文本，校验不代表发送者可信，请核对后再继续。</small><input type="file" accept=".json" onChange={e=>read(e.target.files[0])}/></details>
 <textarea required data-goal22="" maxLength={5000} value={goal} placeholder="例如：核查页面功能，起草一页简报" onChange={e=>G(e.target.value)}/>
 {[[first,A,'定位'],[second,B,'撰写']].map(([m,set,label])=><label key={label}>{label}<select value={m} onChange={e=>set(e.target.value)}>{s.models.map(x=><option key={x}>{x}</option>)}</select></label>)}
 {s.models.includes('Muse')&&<label><input data-muse23="" type="checkbox" style={{width:'auto'}} checked={muse} onChange={e=>V(e.target.checked)}/>请求 Muse 独立复核</label>}
 <label><input data-handoff22="" type="checkbox" style={{width:'auto'}} checked={handoff} onChange={e=>H(e.target.checked)}/>完成后请求用默认应用打开</label>
 <small>读取显示器尺寸与窗口数量，隔离打开指定网页。发送可见文字、导出 PDF 时分别审批。</small>
 <button className="tint" data-start22="">读取并规划</button></>}</>}</form>}
 {s.office22.map(g=><div key={g.token}><b>{g.title}</b><pre>{g.preview}</pre>
 <div className="row">{[false,true].map(allow=><button key={String(allow)} data-allow22={String(allow)} className={allow?'tint':''} onClick={()=>send('approve22',{token:g.token,allow})}>{allow?'仅允许本次':'拒绝'}</button>)}</div></div>)}
 {error&&<small data-error22="">{error}</small>}</section>
}
