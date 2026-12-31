import {usePortrait} from './Assistant'
function LiveSignal(){
 const ref=React.useRef()
 React.useEffect(()=>{
 const update=e=>{if(ref.current)ref.current.value=e.detail}
 window.addEventListener('duplex-level',update);return ()=>window.removeEventListener('duplex-level',update)
 },[])
 return <meter aria-label="麦克风电平" className="liveSignal" ref={ref} min={0} max={1}/>
}
import {duplex} from './duplex'
import React,{useState} from 'react'
export function Pet24({floating=false}){
 const portrait=usePortrait()
 const [answer,set]=useState('连接本机 Ollama 后即可开始对话。')
 const [text,input]=useState(''),[busy,lock]=useState(false)
 async function send(e){
 e.preventDefault();if(busy||!text.trim())return
 lock(true);try{set((await window.desk.call('localChat',{text})).text);input('')}catch{set('请检查 Ollama 和本机模型名称。')}finally{lock(false)}
 }
 if(!floating)return <Conversation/>
 return <form onSubmit={send} style={{padding:20,display:'grid',gap:16}}>
 <header style={{WebkitAppRegion:'drag'}}>Asuna · 本机助手</header>
 <img width="60" alt="" src={portrait||'avatars/a.svg'}/>
 <div style={{maxHeight:155,overflow:'auto'}}>{answer}</div>
 <Conversation/><input placeholder="发送给本机模型" value={text} onChange={e=>input(e.target.value)}/>
 <div className="row"><button disabled={busy}>{busy?'等待回复':'发送'}</button>
 <button type="button" onClick={()=>window.desk.call('petHome')}>工作台</button>
 <button type="button" onClick={()=>window.close()}>关闭</button></div></form>
}
function Conversation(){
 const [phase,show]=useState(''),[note,say]=useState(''),[invite,ask]=useState(false)
 const session=React.useRef(null)
 function stop(msg=''){
 if(!session.current)return
 session.current.release();session.current=null;show('');say(msg);desk.call('talkEnd').catch(()=>{})
 }
 React.useEffect(()=>{
 const key=e=>{if(e.key==='Escape')stop()}
 window.addEventListener('keydown',key)
 const off=desk.onPet(e=>{if(e.kind==='ended')stop()})
 return ()=>{stop();off();window.removeEventListener('keydown',key)}
 },[])
 function begin(){
 if(session.current)return
 ask(false);show('连接中')
 session.current=duplex({phase:p=>show(({mic:'正在听',decode:'识别中',chat:'思考中',speak:'回复中'})[p]),note:say,heard:say,end:stop})
 }
 return <div>{phase&&<LiveSignal/>}{phase?<button type="button" data-end-b3="" onClick={()=>stop()}>{phase} · 结束</button>:<button type="button" className="tint" data-talk-b3="" onClick={()=>{if(!invite)desk.call("voiceWarm").catch(()=>{});ask(!invite)}}>与 Asuna 语音对话</button>}
 {invite&&<><small>播放中可插话。本机识别和回复，最多 8 轮或 5 分钟，失焦即停。</small><button type="button" data-begin-b3="" onClick={begin}>开启麦克风</button></>}
 <small role="status">{note}</small></div>
}
