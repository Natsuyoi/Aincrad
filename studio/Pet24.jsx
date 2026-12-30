import React,{useState} from 'react'
export function Pet24(){
 const [answer,set]=useState('设置 AINCRAD_LOCAL_MODEL 后可使用本机 Ollama。')
 const [text,input]=useState(''),[busy,lock]=useState(false)
 async function send(e){
 e.preventDefault();if(busy||!text.trim())return
 lock(true);try{set((await window.desk.call('localChat',{text})).text);input('')}catch{set('请检查 Ollama 和本机模型名称。')}finally{lock(false)}
 }
 return <form onSubmit={send} style={{padding:20,display:'grid',gap:16}}>
 <header style={{WebkitAppRegion:'drag'}}>Nova · 本机助手</header>
 <img width="60" alt="" src="avatars/a.svg"/>
 <div style={{maxHeight:155,overflow:'auto'}}>{answer}</div>
 <input placeholder="发送给本机模型" value={text} onChange={e=>input(e.target.value)}/>
 <div className="row"><button disabled={busy}>{busy?'等待回复':'发送'}</button>
 <button type="button" onClick={()=>window.desk.call('petHome')}>工作台</button>
 <button type="button" onClick={()=>window.close()}>关闭</button></div></form>
}
