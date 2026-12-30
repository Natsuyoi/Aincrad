import React,{useEffect,useRef} from 'react'
import {FolderOpen,Mic,SlidersHorizontal,ChevronRight,X} from 'lucide-react'

export function Welcome4({finish,count,mode,choose}){
 const ref=useRef(null)
 useEffect(()=>{const node=ref.current;node.showModal();return ()=>node.close()},[])
 const options=[
  ['project',FolderOpen,'打开项目','选择本机文件夹，开始第一项任务'],
  ['models',SlidersHorizontal,'检查模型',count?'已发现 '+count+' 个模型选项 · 查看连接与用量':'未发现模型 · 查看接入与路由设置'],
  ['pet',Mic,'认识 Nova','了解本机文字助手']
 ]
 return <dialog ref={ref} className="welcome4" aria-labelledby="welcome-title" onCancel={e=>{e.preventDefault();finish('close')}}>
 <div className="row"><img alt="" src="avatars/a.svg" width="34" height="34"/><strong className="grow">Aincrad</strong><button title="关闭引导" onClick={()=>finish('close')}><X size={16}/></button></div>
 <h2 id="welcome-title">从哪里开始？</h2>
 <p>先选外观，再打开项目。随时可从侧栏的「?」返回。</p>
 <div className="appearance2" role="group" aria-label="外观">{[['auto','跟随系统'],['light','浅色'],['dark','深色']].map(([key,label])=><button key={key} type="button" data-look={key} aria-pressed={key===mode} onClick={()=>choose(key)}>{label}</button>)}</div>
 {options.map(([id,Icon,title,note])=><button key={id} data-pick4={id} className="route4" onClick={()=>finish(id)}><span><Icon size={18}/></span><div><strong>{title}</strong><small>{note}</small></div><ChevronRight size={16}/></button>)}
 <footer>社区版 · 文字交互 · 云模型会接收所发内容<button data-skip4="" onClick={()=>finish('close')}>稍后再说</button></footer>
 </dialog>
}
