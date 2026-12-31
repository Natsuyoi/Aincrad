import {bridge28} from './companion15.cjs'
import React,{useState,useEffect} from 'react'
import {greeting} from './companion15.cjs'
const key='asuna.care14'
const defaults={mode16:'均衡',limit16:4,pace:0,style:'自然',memory:false,schedule:false,start:'22:30',end:'08:00',until:0}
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
 function change(p){const next={...settings14(),...p};localStorage.setItem(key,JSON.stringify(next));bridge28(localStorage).read();set(next);clock(Date.now())}
 return {c,change,muted:quiet14(c,new Date(time))}
}
export function Care14({state,resting,running,done,floating=true,onDraft}){
 const {c,change,muted}=state
 const [show,set]=useState(null)
 const acknowledged=React.useRef(false)
 useEffect(()=>{
  set(false)
  if(!floating||!resting||muted||![15,30,60,120].includes(c.pace))return
  let since=Date.now(),expires=0,lastTick=since
  const strikes='care17.ignored'
  const cool='care17.coolUntil'
  function missed(){
   if(acknowledged.current){dismiss();return}
   const n=Math.min(2,(Number(localStorage.getItem(strikes))||0)+1)
   localStorage.setItem(strikes,String(n))
   if(n===2){localStorage.setItem(cool,String(Date.now()+7200000));localStorage.setItem(strikes,'0')}
   dismiss()
  }
  function dismiss(){since=Date.now();expires=0;set(null)}
  document.addEventListener('visibilitychange',dismiss)
  const check=setInterval(()=>{
   if(document.hidden||document.activeElement?.matches('textarea,input,[contenteditable=true]')){dismiss();return}
   const now=Date.now()
   // A suspended window is not an ignored invitation.
   const gap=now-lastTick;lastTick=now
   if(gap>60000||gap<0||localStorage.getItem('quietB2')==='1'){dismiss();return}
   if(expires&&now>=expires){missed();return}
   // In work mode, leave the user alone while jobs are running.
   if(expires)return
   if(running&&(c.mode16==='工作'||Number(localStorage.getItem(strikes))>0)){since=now;return}
   if(now<Number(localStorage.getItem(cool))||now-since<c.pace*60000||now-Number(localStorage.getItem('care14.last'))<c.pace*60000||quiet14(settings14()))return
   const day=new Date(now).toDateString()
   const key='care15.count'
   const count=localStorage.getItem('care15.day')===day?Number(localStorage.getItem(key)||0):0
   if(count>=([1,2,4].includes(c.limit16)?c.limit16:4)||!Number.isInteger(count)||count<0)return
   acknowledged.current=false;since=now;expires=now+90000
   localStorage.setItem('care15.day',day);localStorage.setItem(key,String(count+1))
   localStorage.setItem('care14.last',String(now));const cue=bridge28(localStorage).read()
   const gentle=!running&&!done&&c.mode16==='均衡'&&!Number(localStorage.getItem(strikes))
   set(gentle&&cue==='倾听'?['我在呢。想接着说，还是静一会儿？','先听我说，不用给建议。']:
    gentle&&cue==='温柔'?['想歇一下吗？不急着回复。','陪我安静地聊一会儿。']:
    greeting(running,done,new Date(now).getHours(),count,c.mode16,Number(localStorage.getItem(strikes))>0))
  },15000)
  return ()=>{document.removeEventListener('visibilitychange',dismiss);clearInterval(check)}
 },[resting,running,done,muted,c.pace,c.mode16,c.limit16,floating])
 const question=show?.[0]
 return <div className="care14">
 {show&&resting&&!muted&&<div role="status"><p>{question}</p>
 <button type="button" onClick={()=>{acknowledged.current=true;set(false);localStorage.setItem('care17.ignored','0');if(done&&!running&&!['休息','倾听'].includes(c.mode16))window.desk.call('petHome');else onDraft?.(show[1])}}>{['倾听','休息'].includes(c.mode16)?'聊一会儿':done&&!running?'看结果':'一起想想'}</button>
 <button type="button" onClick={()=>{acknowledged.current=true;set(false);localStorage.setItem('care17.ignored','0');change({until:Date.now()+3600000})}}>一小时后再说</button></div>}
 <details><summary>陪伴设置 · {muted?'免打扰':c.style}</summary>
 <label>本机表达<select value={c.style} onChange={e=>change({style:e.target.value})}>{['自然','随语境','温柔','明快','专注'].map(x=><option key={x}>{x}</option>)}</select></label>
 {c.style==='随语境'&&<label title="仅保留表达方式 30 分钟，不保存对话原文"><input type="checkbox" checked={!!c.continuity28} onChange={e=>change({continuity28:e.target.checked})}/>跨会话延续语气 · 30 分钟</label>}
 <label><input type="checkbox" checked={c.memory} onChange={e=>change({memory:e.target.checked})}/>本机对话参考 Asuna 记忆</label>
 <small>仅按话题检索，不自动写入。说“不要参考记忆”可跳过本轮检索。</small>
 {floating&&<><label>主动问候<select value={c.pace} onChange={e=>change({pace:Number(e.target.value)})}>{[0,15,30,60,120].map(n=><option key={n} value={n}>{n?n+' 分钟':'关闭'}</option>)}</select></label>
 {c.pace>0&&<><label>陪伴偏好<select value={c.mode16} onChange={e=>change({mode16:e.target.value})}>{['均衡','工作','休息','倾听'].map(v=><option key={v}>{v}</option>)}</select></label>
 <small>连续两次未回应后，暂停问候两小时。</small><label>每日上限<select value={c.limit16} onChange={e=>change({limit16:Number(e.target.value)})}>{[1,2,4].map(v=><option key={v} value={v}>{v} 次</option>)}</select></label></>}
 <label><input type="checkbox" checked={c.schedule} onChange={e=>change({schedule:e.target.checked})}/>定时免打扰</label>
 {c.schedule&&<label>从 <input type="time" value={c.start} onChange={e=>change({start:e.target.value})}/> 到 <input type="time" value={c.end} onChange={e=>change({end:e.target.value})}/></label>}
 <button type="button" onClick={()=>change({until:c.until>Date.now()?0:Date.now()+3600000})}>{c.until>Date.now()?'结束临时静音':'静音一小时'}</button></>}
 </details></div>
}