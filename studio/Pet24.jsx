import React,{useState} from 'react'
export function Pet24({floating=false}){
 const [answer,set]=useState('连接本机 Ollama 后即可开始对话。')
 const [text,input]=useState(''),[busy,lock]=useState(false)
 async function send(e){
 e.preventDefault();if(busy||!text.trim())return
 lock(true);try{set((await window.desk.call('localChat',{text})).text);input('')}catch{set('请检查 Ollama 和本机模型名称。')}finally{lock(false)}
 }
 if(!floating)return <Conversation/>
 return <form onSubmit={send} style={{padding:20,display:'grid',gap:16}}>
 <header style={{WebkitAppRegion:'drag'}}>Asuna · 本机助手</header>
 <img width="60" alt="" src="avatars/a.svg"/>
 <div style={{maxHeight:155,overflow:'auto'}}>{answer}</div>
 <Conversation/><input placeholder="发送给本机模型" value={text} onChange={e=>input(e.target.value)}/>
 <div className="row"><button disabled={busy}>{busy?'等待回复':'发送'}</button>
 <button type="button" onClick={()=>window.desk.call('petHome')}>工作台</button>
 <button type="button" onClick={()=>window.close()}>关闭</button></div></form>
}
function Conversation(){
 const [phase,show]=useState(''),[note,say]=useState(''),[invite,ask]=useState(false)
 const session=React.useRef(null)
 function stop(){
 const turn=session.current;if(!turn)return
 session.current=null;turn.cancel?.();show('');desk.call('talkEnd').catch(()=>{})
 }
 React.useEffect(()=>{
 const key=e=>{if(e.key==='Escape')stop()}
 window.addEventListener('blur',stop);window.addEventListener('keydown',key)
 const off=desk.onPet(e=>{if(e.kind==='ended')stop()})
 return ()=>{stop();off?.();window.removeEventListener('blur',stop);window.removeEventListener('keydown',key)}
 },[])
 async function begin(){
 if(session.current)return
 const turn={};session.current=turn;const live=()=>turn===session.current
 ask(false);say('');show('连接中')
 try{
 if(!await desk.call('localReady')){if(live())say('请启动 Ollama 并设置 AINCRAD_LOCAL_MODEL');return}
 if(!live())return
 await desk.call('talkBegin')
 for(let i=0;i<8&&live();i++){
 show('正在听')
 const text=await desk.call('dictate24',{loop:true})
 if(!live()||!text||/^(请)?(结束对话|停止对话|再见)[。！.!？?]*$/.test(text.trim()))return
 show('思考中');say(text)
 const r=await desk.call('localChat',{text,voice:true,loop:true})
 if(!live())return
 say(r.text)
 if(!r.audio?.[0]?.length)return
 show('回复中')
 const src=URL.createObjectURL(new Blob([r.audio[0]],{type:'audio/wav'}))
 const audio=new Audio(src)
 try{await new Promise((resolve,reject)=>{
 turn.cancel=()=>{audio.pause();resolve()};audio.onended=resolve;audio.onerror=reject;audio.play().catch(reject)
 })}finally{turn.cancel=null;URL.revokeObjectURL(src)}
 }
 }catch{if(live())say('语音已停止，请检查 Windows 中文语音包、麦克风及本机模型。')}
 finally{if(live())stop()}
 }
 return <div>{phase?<button type="button" onClick={stop}>{phase} · 结束</button>:<button type="button" className="tint" data-talk-b3="" onClick={()=>ask(!invite)}>与 Asuna 语音对话</button>}
 {invite&&<><small>Windows 本机听写、Ollama 回复及系统语音。最多 8 轮或 5 分钟，失焦即停。</small><button type="button" data-begin-b3="" onClick={begin}>开启麦克风</button></>}
 <small role="status">{note}</small></div>
}
