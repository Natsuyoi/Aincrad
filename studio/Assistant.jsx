import React,{useState,useEffect} from 'react'
import {ImagePlus,Undo2} from 'lucide-react'
const key='assistant.idle.local'
export function usePortrait(){
 const [src,set]=useState('')
 useEffect(()=>{
 let url=''
 function load(){
 if(url)URL.revokeObjectURL(url)
 const b64=localStorage.getItem(key)
 try{url=b64?URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))])):''}catch{url=''}
 set(url)
 }
 load();window.addEventListener('portrait',load);window.addEventListener('storage',load)
 return ()=>{window.removeEventListener('portrait',load);window.removeEventListener('storage',load);if(url)URL.revokeObjectURL(url)}
 },[])
 return src
}
export function Assistant({Avatar}){
 const [inputs,list]=useState([]),[device,choose]=useState(()=>localStorage.getItem('duplex.input')||'')
 useEffect(()=>{let active=true
 const scan=()=>navigator.mediaDevices?.enumerateDevices().then(ds=>{if(active)list(ds.filter(d=>d.kind==='audioinput'&&d.deviceId&&!['default','communications'].includes(d.deviceId)))}).catch(()=>{})
 scan();navigator.mediaDevices?.addEventListener('devicechange',scan)
 return ()=>{active=false;navigator.mediaDevices?.removeEventListener('devicechange',scan)}
 },[])
 const [cfg,set]=useState(null),[message,status]=useState('')
 useEffect(()=>{desk.call('assistant.get').then(set)},[])
 function image(e){
 const f=e.target.files[0];if(!f)return
 if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>1048576)return status('请选择 1 MiB 以内的 PNG、WebP 或 JPEG')
 const reader=new FileReader()
 reader.onload=async()=>{try{
 const bitmap=await createImageBitmap(f)
 const invalid=bitmap.width>4096||bitmap.height>4096;bitmap.close()
 if(invalid)throw Error()
 localStorage.setItem(key,reader.result.split(',')[1]);window.dispatchEvent(new Event('portrait'));status('已更换本机形象')
 }catch{status('图片无法读取或尺寸过大')}}
 reader.readAsDataURL(f)
 }
 if(!cfg)return null
 return <section className="assistantPrefs">
 <div className="row"><Avatar who="a"/><strong>Asuna</strong><span className="grow"/>
 <label className="pickPic"><ImagePlus size={16}/> 更换形象<input type="file" accept="image/png,image/webp,image/jpeg" onChange={image}/></label>
 <button title="恢复默认形象" onClick={()=>{localStorage.removeItem(key);window.dispatchEvent(new Event('portrait'));status('已恢复默认形象')}}><Undo2/></button></div>
 <label>对话麦克风<select aria-label="对话麦克风" value={device} onChange={e=>{choose(e.target.value);localStorage.setItem('duplex.input',e.target.value)}}>
 <option value="">系统默认</option>
 {device&&!inputs.some(d=>d.deviceId===device)&&<option value={device}>上次设备不可用</option>}
 {inputs.map((d,k)=><option key={d.deviceId} value={d.deviceId}>{d.label||'输入设备 '+(k+1)}</option>)}</select></label>
 <label>人设与沟通习惯<textarea aria-label="人设与沟通习惯" rows={5} maxLength={1200} placeholder={cfg.placeholder} value={cfg.instructions} onChange={e=>set({...cfg,instructions:e.target.value})}/></label>
 <small>留空沿用原设定。图片只保存在本机；文字会随对话发送给所选模型。不修改记忆和音色。</small>
 <div className="row"><small role="status" className="grow">{message}</small><button className="tint" onClick={async()=>{try{await desk.call('assistant.set',cfg.instructions);status('已保存')}catch{status('保存失败')}}}>保存人设</button></div></section>
}
