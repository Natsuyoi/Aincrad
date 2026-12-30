import React,{useEffect,useRef,useState} from 'react'
import {Search,CornerDownLeft} from 'lucide-react'
import {tokenizeSettingsSearchQuery,splitSettingsSearchWords,matchTitleWords} from '../src/renderer/src/components/settings/search/settings-search-fuzzy'

export function Palette({items,dismiss}){
 const ref=useRef(null),[query,change]=useState(''),[index,setIndex]=useState(0)
 const [scope,filter]=useState('全部')
 const groups=['全部','命令','项目','会话']
 const term=query.trim().toLowerCase(),tokens=tokenizeSettingsSearchQuery(term)
 const filtered=items.filter(({name,group,alias=''})=>{
  const kind=group==='命令'?'命令':['开发工作区','交付','项目详情'].includes(group)?'项目':'会话'
  if(scope!=='全部'&&scope!==kind)return false
  if(!term)return true
  const t=(name+' '+group+' '+alias).toLowerCase()
  return !term||t.includes(term)||(tokens&&matchTitleWords(tokens,t,splitSettingsSearchWords(t),true))
 })
 const current=Math.min(index,Math.max(0,filtered.length-1))
 useEffect(()=>{
  const d=ref.current
  d.showModal()
  d.querySelector('input').focus()
  return ()=>d.close()
 },[])
 useEffect(()=>{ref.current.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})},[current,term,scope])
 function run(row){if(row){dismiss();row.act()}}
 function keys(e){
  e.stopPropagation()
  if(e.nativeEvent.isComposing||e.keyCode===229)return
  if(e.target.tagName==='BUTTON')return
  if(e.key==='Enter'){e.preventDefault();run(filtered[current])}
  if(['ArrowDown','ArrowUp'].includes(e.key)&&filtered.length){
   e.preventDefault();setIndex((current+(e.key==='ArrowDown'?1:-1)+filtered.length)%filtered.length)
  }
 }
 return <dialog className="cmd16" aria-label="命令中心" ref={ref} onCancel={dismiss} onKeyDown={keys} onClick={e=>{if(e.target===ref.current)dismiss()}}>
 <section>
 <header><Search/><input role="combobox" aria-label="搜索命令、项目和会话" aria-expanded="true" aria-controls="cmdList" aria-activedescendant={filtered.length?'op16-'+current:undefined} placeholder="搜索命令、项目和会话…" value={query} onChange={e=>{change(e.target.value);setIndex(0)}}/><kbd>Esc</kbd></header>
 <div className="scopeRC" role="group" aria-label="搜索范围">{groups.map(g=><button type="button" key={g} aria-pressed={scope===g} onClick={()=>{filter(g);setIndex(0);ref.current.querySelector('input').focus()}}>{g}</button>)}</div>
 <div id="cmdList"  role="listbox">{filtered.map((row,i)=><button key={row.key} id={'op16-'+i} tabIndex={-1} role="option" aria-selected={current===i} onClick={()=>run(row)}><row.icon/><span className="grow clip">{row.name}</span><small>{row.group}</small>{row.hint&&<kbd>{row.hint}</kbd>}</button>)}
 {!filtered.length&&<p>没有匹配项，试试更短的关键词或切换到「全部」</p>}</div>
 <footer><span className="grow">{filtered.length} 项</span>↑ ↓ 选择 <CornerDownLeft/> 执行</footer>
 </section></dialog>
}
