import React,{useEffect,useRef,useState} from "react";
import manifest from "./avatar/manifest.json";
import "./avatar.css";
declare const __AVATAR_FILES__:string[];
import studio from "./avatar/asuna-studio/manifest.json";
type State=keyof typeof manifest.states|"making_something";
const studioVideos={idle:studio.states.idle,connecting:studio.states.connecting,working:studio.states.working,making_something:studio.states.making_something,waiting:studio.states.waiting_for_subagents,done:studio.states.milestone_level_up};
const classic=(s:State)=>s==="making_something"?"working":s;
export const assistantPoster=(id?:string)=>id===studio.id?studio.poster:manifest.base;
const available=new Set(__AVATAR_FILES__);
const events=new EventTarget();
let current:State="idle",end=0;
export function setAvatarState(value:State){
  if(!Object.hasOwn(studioVideos,value))return;
  clearTimeout(end);
  current=value;
  events.dispatchEvent(new Event("change"));
  if(value==="done")end=window.setTimeout(()=>setAvatarState("idle"),2000);
}
export const portrait=manifest.base;
type Look={id:string;name:string;poster:string;videos:Partial<Record<State,string>>};
const looks:Look[]=manifest.characters;
export const lookFor=(id?:string)=>looks.find(a=>a.id===id);
export function Gallery({chosen,onSelect}:{chosen?:string;onSelect:(id:string)=>void}){
  const [phase,setPhase]=useState<State>("idle");
  const active=lookFor(chosen);
  return <div className="lookShelf"><div className="lookFilter">
    <strong>动态形象 · {looks.length}</strong><button onClick={()=>onSelect("")}>恢复默认</button></div>
    {active&&<div className="dragonPreview"><Avatar key={active.id} character={active.id} phase={phase} name={active.name}/>
    <div><strong>{active.name}</strong><div className="skinStates">{(Object.keys(active.videos) as State[]).map(s=><button type="button" key={s} data-preview={s} aria-pressed={s===phase} onClick={()=>setPhase(s)}>{s==="making_something"?"制作中":manifest.states[s].label}</button>)}</div></div></div>}
    <div className="lookGrid">{looks.map(a=>{
      const n=Object.keys(a.videos).length;
      return <button key={a.id} className="lookCard" data-look={a.id} title={a.name} aria-pressed={chosen===a.id} onClick={()=>{setPhase("idle");onSelect(a.id)}}>
        <img src={a.poster} loading="lazy" alt=""/><span>{a.name}</span><small>{n===6?"六状态":n===5?"五状态":"待机动画"}</small>
      </button>
    })}</div></div>
}
export function defaultLook(name:string,id:string){
  const index=["codex","dsh","muse"].indexOf(name.toLowerCase());
  const n=index<0?[...(id||name)].reduce((sum,c)=>sum+c.charCodeAt(0),0)%3:index;
  return ["gpt-dragon · 全身","deepseek-whale · Q版","claude-nun · 全身"][n];
}
export function TeamFace({name,id}:{name:string;id:string}){
  const preset=lookFor(defaultLook(name,id));
  return <img alt={name} src={preset?.poster||portrait}/>;
}
const still=(s:State)=>available.has(manifest.states[classic(s)].poster)?manifest.states[classic(s)].poster:portrait;
export function Avatar({photo,character,name="Asuna",phase,staticOnly=false}:{photo?:string;character?:string;name?:string;phase?:State;staticOnly?:boolean}){
  const stateRef=useRef(phase);
  const swapRef=useRef<()=>void>(()=>{});
  useEffect(()=>{stateRef.current=phase;swapRef.current()},[phase]);
  const look:Look|undefined=character===studio.id?{id:studio.id,name:"工坊",poster:studio.poster,videos:studioVideos}:lookFor(character);
  const source=(s:State)=>look?(look.videos[s]||look.videos[classic(s)]||look.videos.idle||""):manifest.states[classic(s)].video;
  const poster=(s:State)=>photo||look?.poster||still(s);
  const root=useRef<HTMLDivElement>(null);
  const [state,render]=useState(phase||current);
  useEffect(()=>{
    const box=root.current!,motion=matchMedia("(prefers-reduced-motion: reduce)");
    const videos=Array.from(box.querySelectorAll("video"));
    const cover=box.querySelector("img")!;
    let front=-1,epoch=0,timeout=0,fade=0,garbage=false;
    function swap(){
      const id=++epoch,s=stateRef.current??current,clip={video:source(s)};
      render(s);
      clearTimeout(timeout);clearTimeout(fade);
      for(const v of videos){v.onplaying=null;v.onerror=null}
      const fallback=()=>{
        if(garbage||id!==epoch)return;
        clearTimeout(timeout);
        const img=new Image();
        const show=(url:string)=>{
          if(garbage||id!==epoch)return;
          cover.src=url;cover.style.opacity="1";
          for(const v of videos){v.style.opacity="0";v.pause();v.onerror=null;v.onplaying=null}
          front=-1;
        };
        img.onload=()=>show(img.src);
        img.onerror=()=>show(portrait);
        img.src=poster(s);
      };
      if(staticOnly||photo||motion.matches||!available.has(clip.video)){fallback();return}
      if(document.hidden)return;
      if(front>=0)videos[front].play().catch(()=>{});
      const target=front===0?1:0,video=videos[target];
      if(front>=0&&videos[front].dataset.path===clip.video){
        videos[front].onerror=fallback;
        videos[front].play().catch(fallback);return;
      }
      video.pause();video.style.opacity="0";video.style.zIndex="0";video.poster=poster(s);
      video.onplaying=()=>{
        if(id!==epoch||garbage||document.hidden)return;
        clearTimeout(timeout);
        video.onplaying=null;
        video.style.zIndex="2";video.style.opacity="1";
        cover.style.opacity="0";
        const other=videos[1-target];
        other.style.zIndex="1";front=target;
        fade=window.setTimeout(()=>{other.pause();other.style.opacity="0"},240);
      };
      video.onerror=fallback;
      if(video.dataset.path===clip.video&&video.readyState>=1)video.currentTime=0;
      if(video.error||video.dataset.path!==clip.video){video.src=clip.video;video.dataset.path=clip.video}
      timeout=window.setTimeout(fallback,8000);
      video.play().catch(fallback);
    }
    function visibility(){
      if(document.hidden){++epoch;clearTimeout(timeout);for(const v of videos)v.pause()}
      else swap();
    }
    if(!staticOnly&&!motion.matches&&!photo)for(const [i,s] of (["idle","working"] as const).entries()){
      const url=source(s);
      if(available.has(url)){videos[i].preload="auto";videos[i].dataset.path=url;videos[i].src=url;videos[i].load();videos[i].pause()}
    }
    swapRef.current=swap;swap();if(phase===undefined)events.addEventListener("change",swap);motion.addEventListener("change",swap);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{garbage=true;clearTimeout(timeout);clearTimeout(fade);events.removeEventListener("change",swap);
      motion.removeEventListener("change",swap);document.removeEventListener("visibilitychange",visibility);
      videos.forEach(v=>{v.onerror=null;v.onplaying=null;v.pause()})};
  },[photo,character,staticOnly,phase===undefined]);
  return <div className="portrait" data-character={look?.id||"muse-previous"} data-state={state}>
    <div ref={root}><img src={poster(state)} alt={name}/>
      {[0,1].map(i=><video key={i} muted autoPlay playsInline loop preload="none" aria-hidden="true"/>)}
    </div><span role="status">{state==="making_something"?"制作中":state==="waiting"&&character===studio.id?"等待协作":manifest.states[classic(state)].label}</span>
  </div>;
}

export function Crop({src,close}:{src:string;close:(url?:string)=>void}){
  const ref=useRef<HTMLImageElement>(null),drag=useRef<number[]>([]);
  const [scale,z]=useState(1),[xy,position]=useState([0,0]),[size,set]=useState([0,0]);
  const factor=scale/Math.max(1,Math.min(...size)),w=size[0]*factor,h=size[1]*factor;
  const limit=(n:number,s:number)=>Math.max(0.5-s/2,Math.min(s/2-0.5,n));
  const x=limit(xy[0],w),y=limit(xy[1],h);
  function accept(){
    const c=document.createElement("canvas");c.width=c.height=512;
    const ctx=c.getContext("2d")!;ctx.imageSmoothingQuality="high";
    ctx.drawImage(ref.current!,512*((1-w)/2+x),512*((1-h)/2+y),512*w,512*h);
    close(c.toDataURL("image/webp",.94));
  }
  return <div className="cropShade"><div role="dialog" aria-label="裁剪头像">
    <h3>裁剪头像</h3>
    <div className="cropFrame" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,x,y]}}
      onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
        const [a,b,u,v]=drag.current,r=e.currentTarget.clientWidth;
        position([limit(u+(e.clientX-a)/r,w),limit(v+(e.clientY-b)/r,h)])}}>
      <img ref={ref} draggable={false} onLoad={e=>set([e.currentTarget.naturalWidth,e.currentTarget.naturalHeight])} src={src} alt="拖动选择头像范围"
        style={{width:w*100+"%",height:h*100+"%",left:((1-w)/2+x)*100+"%",top:((1-h)/2+y)*100+"%"}}/>
    </div>
    <label>拖动取景 · 缩放 {scale.toFixed(1)}×<input aria-label="头像缩放" type="range" min="1" max="4" step=".05" value={scale} onChange={e=>z(+e.target.value)}/></label>
    <footer><button onClick={()=>close()}>取消</button><button onClick={()=>{position([0,0]);z(1)}}>重置</button>
    <button className="primary" id="cropAccept" disabled={!size[0]} onClick={accept}>使用头像</button></footer>
  </div></div>
}

export function AssistantLooks({value,select}:{value?:string;select:(id?:string)=>void}){
 const [preview,choose]=useState<State>("idle");
 const active=value===studio.id;
 const choices:[State,string][]=[["idle","待机"],["working","工作"],["making_something","制作"],["waiting","等待"],["done","完成"],["connecting","连接"]];
 return <div className="asunaLooks">
   <Avatar key={active?"studio":"classic"} character={active?studio.id:undefined} phase={preview} name="Asuna"/>
   <div><strong>助理形象</strong>
     <div className="skinTabs">{["经典","工坊"].map((name,i)=><button type="button" data-skin={i} key={name} aria-pressed={active===!!i} onClick={()=>{select(i?studio.id:undefined);choose("idle")}}>{name}</button>)}</div>
     <div className="skinStates">{choices.filter(([id])=>active||id!=="making_something").map(([id,label])=><button type="button" key={id} data-preview={id} aria-pressed={preview===id} onClick={()=>choose(id)}>{label}</button>)}</div>
   </div>
 </div>
}
