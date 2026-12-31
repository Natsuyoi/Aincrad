import React,{useState,useEffect} from 'react'
const key='asuna.care14'
const defaults={pace:0,style:'自然',memory:false,schedule:false,start:'22:30',end:'08:00',until:0}
export function settings14(){
 try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return defaults}
}
export function quiet14(c,now=new Date()){
 const t=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')
 return now.getTime()<c.until||!!(c.schedule&&c.start&&c.end&&(c.start<c.end?t>=c.start&&t<c.end:t>=c.start||t<c.end))
}
export function useCare14(){
 const [c,set]=useState(settings14),[time,clock]=useState(Date.now)
 useEffect(()=>{
  const sync=ev=>{if(ev.key===key)set(settings14())}
  window.addEventListener('storage',sync)
  const tick=setInterval(()=>clock(Date.now()),15000)
  return ()=>{clearInterval(tick);window.removeEventListener('storage',sync)}
 },[])
 function change(p){const next={...settings14(),...p};localStorage.setItem(key,JSON.stringify(next));set(next);clock(Date.now())}
 return {c,change,muted:quiet14(c,new Date(time))}
}
export function Care14({state,resting,running,done,floating=true,onDraft}){
 const {c,change,muted}=state
 const [show,set]=useState(false)
 useEffect(()=>{
  set(false)
  if(!floating||!resting||muted||!c.pace)return
  let since=Date.now()
  const check=setInterval(()=>{
   if(document.hidden||document.activeElement?.matches('textarea,input,[contenteditable=true]')){since=Date.now();set(false);return}
   const now=Date.now()
   if(now-since<c.pace*60000||now-Number(localStorage.getItem('care14.last'))<c.pace*60000||quiet14(settings14()))return
   since=now;localStorage.setItem('care14.last',String(now));set(true)
  },15000)
  return ()=>clearInterval(check)
 },[resting,running,done,muted,c.pace,floating])
 const question=running?'还在运行中。要不要一起梳理下一步？':done?'这一轮结束了，想先看看结果吗？':'要聊聊今天最想完成的一件事吗？'
 return <div className="care14">
 {show&&resting&&!muted&&<div role="status"><p>{question}</p>
 <button type="button" onClick={()=>{set(false);if(done&&!running)window.desk.call('petHome');else onDraft?.('陪我梳理一下接下来的安排。')}}>{done&&!running?'看结果':'一起想想'}</button>
 <button type="button" onClick={()=>{set(false);change({until:Date.now()+3600000})}}>一小时后再说</button></div>}
 <details><summary>陪伴设置 · {muted?'免打扰':c.style}</summary>
 <label>本机表达<select value={c.style} onChange={e=>change({style:e.target.value})}>{['自然','温柔','明快','专注'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label><input type="checkbox" checked={c.memory} onChange={e=>change({memory:e.target.checked})}/>本机对话参考 Asuna 记忆</label>
 <small>仅检索已有个人笔记，不自动写入。切换后下一轮生效。</small>
 {floating&&<><label>主动问候<select value={c.pace} onChange={e=>change({pace:Number(e.target.value)})}>{[0,15,30,60,120].map(n=><option key={n} value={n}>{n?n+' 分钟':'关闭'}</option>)}</select></label>
 <label><input type="checkbox" checked={c.schedule} onChange={e=>change({schedule:e.target.checked})}/>定时免打扰</label>
 {c.schedule&&<label>从 <input type="time" value={c.start} onChange={e=>change({start:e.target.value})}/> 到 <input type="time" value={c.end} onChange={e=>change({end:e.target.value})}/></label>}
 <button type="button" onClick={()=>change({until:c.until>Date.now()?0:Date.now()+3600000})}>{c.until>Date.now()?'结束临时静音':'静音一小时'}</button></>}
 </details></div>
}
