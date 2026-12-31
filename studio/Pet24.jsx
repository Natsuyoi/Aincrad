import {bridge28} from './companion15.cjs'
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
import {Care14,useCare14,settings14,quiet14} from './Care14'
export function Pet24({floating=false}){
 const companion=useCare14()
 const portrait=usePortrait()
 const [answer,set]=useState('连接本机 Ollama 后即可开始对话。')
 const [text,input]=useState(''),[busy,lock]=useState(false)
 async function send(e){
 e.preventDefault();if(busy||!text.trim())return
 lock(true);try{const answer=await window.desk.call('localChat',{text,memory14:companion.c.memory,style14:companion.c.style,prior28:bridge28(localStorage).read()});bridge28(localStorage).save(text,answer.tone15);set(answer.text);input('')}catch{set('请检查 Ollama 和本机模型名称。')}finally{lock(false)}
 }
 if(!floating)return <><Conversation/><Care14 state={companion} floating={false}/></>
 return <form onSubmit={send} style={{padding:20,display:'grid',gap:16}}>
 <header style={{WebkitAppRegion:'drag'}}>Asuna · 本机助手</header>
 <img width="60" alt="" src={portrait||'avatars/a.svg'}/>
 <div style={{maxHeight:155,overflow:'auto'}}>{answer}</div>
 <Conversation resting={!busy&&!text&&!companion.muted} companion={companion} draft={input}/><input placeholder="发送给本机模型" value={text} onChange={e=>input(e.target.value)}/>
 <div className="row"><button disabled={busy}>{busy?'等待回复':'发送'}</button>
 <button type="button" onClick={()=>window.desk.call('petHome')}>工作台</button>
 <button type="button" onClick={()=>window.close()}>关闭</button></div></form>
}
function Conversation({resting=false,companion,draft}){
 const [phase,show]=useState(''),[note,say]=useState(''),[invite,ask]=useState(false)
 const [care,setCare]=useState(()=>localStorage.getItem('pet.care12')==='1')
 const [due,remind]=useState(false)
 React.useEffect(()=>{
  if(!resting||!care||phase||invite||due)return
  const start=Date.now()
  const t=setInterval(()=>{
   if(document.hidden||Date.now()-start<2700000||document.activeElement?.matches('input,textarea,[contenteditable=true]'))return
   remind(true)
  },30000)
  return ()=>clearInterval(t)
 },[resting,care,phase,invite,due])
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
 {resting&&!phase&&!invite&&<div>
 <label><input type="checkbox" checked={care} onChange={e=>{setCare(e.target.checked);remind(false);localStorage.setItem('pet.care12',e.target.checked?'1':'0')}}/>休息提醒 · 45 分钟</label>
 {care&&due&&<button type="button" onClick={()=>remind(false)}>休息一下吧 · 知道了</button>}
 </div>}
 {companion&&<Care14 state={companion} resting={resting&&!phase&&!invite&&!due} onDraft={draft}/>}<small role="status">{note}</small></div>
}
