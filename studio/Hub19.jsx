import React,{useState} from 'react'
import {Box,BookOpen,Plus,ChevronLeft,Settings2,Trash2,Check} from 'lucide-react'
const types={core:'MCP · 本机',skill:'Skill',http:'MCP · HTTP'}
const starter='---\nname: brief\ndescription: 汇总资料，突出关键数字\n---\n优先回答用户的问题，附上关键数字和来源。'
function Online34({item,busy,send,confirmOp}){
 const [url,U]=useState(''),[sha,S]=useState('')
 return <details><summary>{item?'在线更新':'从 GitHub 安装技能'}</summary>
 <small>仅 Markdown，不执行代码。使用固定提交和独立核对的摘要；安装后默认停用，仅限单项目、单成员。</small>
 {item?.source34&&<small style={{overflowWrap:'anywhere'}}>{item.source34.url} · {item.source34.sha}</small>}
 <input aria-label="固定提交链接" placeholder="https://raw.githubusercontent.com/…/提交号/SKILL.md" value={url} onChange={e=>U(e.target.value.trim())}/>
 <input aria-label="内容摘要" placeholder="SHA-256" value={sha} onChange={e=>S(e.target.value.trim().toLowerCase())}/>
 <button disabled={busy||!url||sha.length!==64} onClick={()=>confirmOp('从 GitHub 下载文本技能？更新会清空旧权限。',()=>send({op:item?'update32':'install',kind:'skill',id:item?.id,rev:item?.rev,remote34:{url,sha}}))}>校验并{item?'更新':'安装'}</button></details>
}
export function Hub19({s,names,confirmOp}){
 const {items,audit}=s.hub19||{items:[],audit:[]}
 const [mode,M]=useState('installed'),[id,I]=useState(''),[kind,K]=useState('core')
 const [name,N]=useState(''),[url,V]=useState(''),[text,T]=useState(starter),[error,E]=useState(''),[busy,B]=useState(false)
 const [market33,Market33]=useState('')
 const [q30,Q30]=useState(''),[filter30,F30]=useState('all'),[member30,M30]=useState('')
 const [project31,Project31]=useState('')
 const issues31=i=>[i.project&&!s.projects.some(p=>p.id===i.project)&&'项目不可用',i.kind==='core'&&!i.project&&'未绑定项目',!i.members.length&&'未授权成员',i.members.some(m=>!names[m])&&'成员已失效'].filter(Boolean)
 const visible30=items.filter(x=>{
  const scope=s.projects.find(p=>p.id===x.project)?.name
  return (!project31||x.project===project31||(!x.project&&x.kind!=='core'))&&(!member30||x.members.includes(member30))&&
   (filter30==='all'||(filter30==='issues'?issues31(x).length>0:filter30==='on'?x.enabled:filter30==='off'?!x.enabled:filter30==='global'?x.enabled&&!x.project:x.kind===filter30))&&
   [x.name,types[x.kind],scope,...(x.tools||[]).map(t=>t.name)].some(t=>t?.toLowerCase().includes(q30.trim().toLowerCase()))
 })
 const item=items.find(i=>i.id===id)
 function go(mode,id=''){M(mode);I(id);E('')}
 const [online38,O38]=useState({})
 async function send(v){
  B(true);E('')
  try{const result=await desk.call('hub19',v)
   if(v.op==='compare38')return O38(old=>({...old,[v.name]:result}))
   if(v.op==='auto37'||v.op==='install'||v.op==='update32'||v.op==='rollback33')go('edit',result)
   else go('installed')
  }catch(e){E(e.message.split('Error: ').pop())}finally{B(false)}
 }
 return <section className="hub19">
 {id?<><button onClick={()=>go('installed')}><ChevronLeft/>已安装</button>
 {item?<Editor key={id+item.rev} {...{s,names,item,busy,send,confirmOp}}/>:<small>正在读取扩展…</small>}</>:<>
 <div className="switch18">{[['installed','已安装'],['store','插件市场'],['log','权限审计']].map(([key,title])=><button key={key} data-page19={key} className={key===mode?'selected':''} onClick={()=>go(key)}>{title}</button>)}</div>
 {mode==='installed'&&<>
 {!items.length?<div className="empty19"><Box size={26}/><strong>连接你的第一个工具</strong><small>从项目分析或一项技能开始。新安装的扩展默认关闭。</small><button className="tint" onClick={()=>go('store')}><Plus/>添加扩展</button></div>:<>
 <small>在聊天框或自主开发中开启工具选择。每次执行都需要审批。</small>
 <input type="search" aria-label="搜索扩展" placeholder="搜索扩展、工具或项目" value={q30} onChange={ev=>Q30(ev.target.value)}/>
 <div className="row"><select aria-label="扩展筛选" value={filter30} onChange={ev=>F30(ev.target.value)}>{Object.entries({all:'全部扩展',on:'已启用',off:'已关闭',global:'跨项目启用',issues:'待配置或失效',...types}).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>
 <select aria-label="授权成员" value={member30} onChange={ev=>M30(ev.target.value)}><option value="">全部成员</option>{Object.entries(names).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></div>
 <select aria-label="项目范围" value={project31} onChange={ev=>Project31(ev.target.value)}><option value="">全部项目</option>{s.projects.map(p=><option key={p.id} value={p.id}>{p.name} · 含跨项目</option>)}</select>
 <small>{visible30.length} / {items.length} 项 · 已启用 {items.filter(i=>i.enabled).length} 项</small>
 {!visible30.length&&<button onClick={()=>{Q30('');Project31('');F30('all');M30('')}}>无匹配项 · 清除筛选</button>}
 {visible30.map(i=><div key={i.id} className="row"><button className="item19 grow" data-edit19={i.name} onClick={()=>go('edit',i.id)}>
 {i.kind==='skill'?<BookOpen/>:<Box/>}<span className="grow"><strong>{i.name}</strong><small>{types[i.kind]} · {i.tools?i.tools.length+' 个工具':i.description}</small><small>{i.project?s.projects.find(p=>p.id===i.project)?.name||'项目不可用':i.kind==='core'?'未绑定项目':'所有会话'} · {i.members.map(m=>names[m]).filter(Boolean).join('、')||'未授权成员'}</small>{issues31(i).length>0&&<small className="issue31">{issues31(i).join(' · ')}</small>}</span><small className={i.enabled?'on19':''}>{i.enabled?'已启用':'已关闭'}</small><Settings2/></button>
 {i.enabled&&<button type="button" disabled={busy} aria-label={'停用 '+i.name} onClick={()=>confirmOp('停用 '+i.name+' 并撤销待审批的调用？保留成员和项目配置。',()=>send({...i,op:'save',enabled:false}))}>停用</button>}</div>)}</>}
 </>}
 {mode==='store'&&<>
 <small>本地目录 · 安装后默认停用，更新或回退后重新授权</small>
 <Online34 {...{busy,send,confirmOp}}/>
 <button disabled={busy} onClick={async()=>{for(const x of s.hub19.catalog35||[])await send({op:'compare38',name:x.name})}}>检查全部上游版本</button>
 {(s.hub19.catalog35||[]).filter(x=>(x.name+x.title+' Orca').toLowerCase().includes(market33.trim().toLowerCase())).map(({name,title,url,sha})=>{
 const prior=items.find(x=>x.name===name),same=prior?.source34?.sha===sha
 const foreign=prior&&!same&&!prior.source34?.url?.startsWith('https://raw.githubusercontent.com/stablyai/orca/')
 return <div className="catalog35" key={name}><span><b>{title}</b><small>Orca · 文本技能 · {sha.slice(0,8)}</small>
 <button disabled={busy} onClick={()=>send({op:'compare38',name})}>对比上游</button>
 {online38[name]&&<details><summary>{online38[name].sha===sha?'与内置版一致':'上游有变化'} · {online38[name].sha.slice(0,10)}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:240,overflow:'auto'}}>{online38[name].diff}</pre></details>}</span>
 <button disabled={busy||same||foreign} onClick={()=>confirmOp('从 stablyai/orca 下载 '+name+'？仅安装说明，不连接外部账户；安装后停用并清空授权。',()=>send({op:prior?'update32':'install',id:prior?.id,rev:prior?.rev,kind:'skill',remote34:{url,sha}}))}>{same?'已安装':foreign?'同名扩展':prior?'切换版本':'安装'}</button></div>
 })}
 <input type="search" placeholder="搜索工具与在线技能" aria-label="搜索市场" value={market33} onChange={x=>Market33(x.target.value)}/>
 <select data-kind19="" aria-label="扩展类型" value={kind} onChange={e=>{K(e.target.value);E('')}}><option value="core">Aincrad 内置工具</option><option value="skill">导入 SKILL.md</option><option value="http">连接本机 MCP 服务</option></select>
 {kind==='core'?<>
 {[['Aincrad Project','模块依赖、测试清单与 CLI 契约','core'],['regression','缺陷定位和回归验证'],['refactor','保持接口兼容的模块重构'],['cli','命令行参数与边界检查']].filter(([n,d])=>(n+' '+d).toLowerCase().includes(market33.trim().toLowerCase())).map(([n,d,k])=><div className="item19" key={n}><span className="grow"><strong>{n}</strong><small>{d}</small></span>
 <button disabled={busy||items.some(i=>i.name===n)} onClick={()=>send({op:'install',kind:k||'builtin',name:n})}>{items.some(i=>i.name===n)?<Check/>:<Plus/>}</button></div>)}
 </>:<>
 {kind==='skill'?<>
 <input type="file" aria-label="读取技能文件" accept=".md" onChange={async e=>{const f=e.target.files[0];if(f){if(f.size>16000)return E('文件过大');T(await f.text())}}}/>
 <textarea data-skill19="" value={text} onChange={e=>T(e.target.value)} maxLength={5000}/>
 <small>只加载文本说明，不执行脚本。请勿包含凭据。</small></>:<>
 <input data-name19="" placeholder="服务名称（英文）" value={name} onChange={e=>N(e.target.value)}/>
 <input data-url19="" placeholder="http://127.0.0.1:端口/mcp" value={url} onChange={e=>V(e.target.value)}/>
 <small>仅连接可信本机服务。安装会读取工具清单，不发送项目数据。支持 MCP 2025-06-18 和简单参数。</small></>}
 <button className="tint" disabled={busy} data-install19="" onClick={()=>send({op:'install',kind,text,name,url})}><Plus/>{busy?'正在检查…':'安装并配置'}</button></>}
 </>}
 {mode==='log'&&<>{!audit.length&&<small>暂无调用记录</small>}{audit.map(a=><div className="item19" key={a.id}><span className="grow"><strong>{a.plugin}</strong><small>{a.task==='policy'?'权限':names[a.member]} · {new Date(a.at).toLocaleString()}</small></span><small>{a.status}</small></div>)}</>}
 </>}
 {error&&<small role="alert">{error}</small>}
 </section>
}
function Editor({s,names,item,busy,send,confirmOp}){
 const [v,set]=useState(item),[body32,Body32]=useState('')
 const update=patch=>set({...v,...patch})
 return <>
 <strong>{v.name} · r{v.release33||1}</strong>
 {v.source34?.url?.startsWith('https://raw.githubusercontent.com/stablyai/orca/')&&s.hub19.catalog35?.some(x=>x.name===v.name)&&<button disabled={busy} onClick={()=>confirmOp('仅跟随工作台内置的固定版本。更新后停用并撤权，回退会取消订阅。',()=>send({op:'auto37',id:v.id,rev:v.rev,value:!v.auto37}))}>{v.auto37?'关闭目录自动更新':'订阅目录自动更新'}</button>}
 {!!v.history36?.length&&<details><summary>版本记录 · {v.history36.length}</summary>
 {v.history36.map(x=><div key={x.hash} className="catalog35"><span>r{x.release}<small>{x.hash.slice(0,12)}</small></span><button disabled={busy} onClick={()=>confirmOp('切换到 r'+x.release+'？扩展将停用，需重新授权。',()=>send({op:'rollback33',id:v.id,rev:v.rev,hash36:x.hash}))}>恢复此版</button></div>)}</details>}
 {v.rollback33&&<button disabled={busy} onClick={()=>confirmOp('回退上一版并清空当前授权？',()=>send({op:'rollback33',id:v.id,rev:v.rev}))}>回退上一版</button>}
 <details><summary>{v.kind==='skill'?'更新技能':'刷新工具清单'}{v.updated32?' · '+new Date(v.updated32).toLocaleDateString():''}</summary>
 {v.kind==='skill'&&<Online34 item={v} {...{busy,send,confirmOp}}/>}
 {v.kind==='skill'&&!v.source34&&<textarea aria-label="新版技能" placeholder="粘贴同名技能的新版本" value={body32} onChange={e=>Body32(e.target.value)}/>}
 {!v.source34&&<button disabled={busy||v.kind==='skill'&&!body32.trim()} onClick={()=>confirmOp('更新后将停用扩展并清空授权，需重新审核。',()=>send({op:'update32',id:v.id,rev:v.rev,text:body32}))}>更新并重审权限</button>}</details><small>{v.url||v.description||types[v.kind]}</small>
 {v.tools?.map(t=><details key={t.name}><summary>{t.name}</summary><small>{t.description}</small></details>)}
 <label className="row"><span className="grow">启用扩展</span><input data-enable19="" type="checkbox" checked={v.enabled} onChange={e=>update({enabled:e.target.checked})}/></label>
 <small>允许选择的成员</small><div className="members19">{Object.entries(names).map(([id,n])=><button key={id} data-person19={id} className={v.members.includes(id)?'tint':''} onClick={()=>update({members:v.members.includes(id)?v.members.filter(x=>x!==id):[...v.members,id]})}>{n}</button>)}</div>
 <label>使用范围</label><select data-project19="" value={v.project} onChange={e=>update({project:e.target.value})}><option value="">{v.kind==='core'?'请选择项目':'所有会话'}</option>{s.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 <label>结果上限</label><select value={v.limit} onChange={e=>update({limit:Number(e.target.value)})}>{[600,1200,2400].map(x=><option key={x} value={x}>{x} 字符</option>)}</select>
 <small>调用前逐次审批。MCP 返回内容需再次确认才会交给模型。启用后工具名称和描述可用于模型选择。</small>
 <div className="row"><button title="卸载" data-remove19="" onClick={()=>confirmOp('卸载 '+v.name+' 并撤销权限？',()=>send({...v,op:'remove'}))}><Trash2/></button><div className="grow"/><button disabled={busy||v.enabled&&!v.members.length} className="tint" data-save19="" onClick={()=>send({...v,op:'save'})}>保存配置</button></div>
 </>
}
