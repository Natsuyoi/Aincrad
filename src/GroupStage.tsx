import React,{useEffect,useState} from "react";
import {Avatar,defaultLook} from "./Avatar";
import type {Member,Thread,Flow} from "./domain";
import "./group-stage.css";

type Phase="making_something"|"idle"|"connecting"|"working"|"waiting"|"done";
type Turn={id:string;thread:string;member:string;phase:Phase;label:string;stamp:number};
type Lane={member:string;phase:Phase;label:string;stamp:number};
export function useTurns(){
  const [turns,set]=useState<Turn[]>([]);
  async function track<T>(thread:string,member:string,id:string,request:()=>Promise<T>){
    const remove=()=>set(list=>list.filter(x=>x.id!==id));
    const show=(phase:Phase,label:string)=>set(list=>list.map(x=>x.id===id?{...x,phase,label,stamp:Date.now()}:x));
    set(list=>[...list.filter(x=>x.thread!==thread||x.member!==member),{id,thread,member,phase:"connecting",label:"连接中",stamp:Date.now()}]);
    const working=window.setTimeout(()=>show("working","正在回答"),350);
    const waiting=window.setTimeout(()=>show("waiting","等待回复"),8000);
    try{
      const answer=await request();
      show("done","已回复");
      window.setTimeout(remove,2000);
      return answer;
    }catch(error){remove();throw error}
    finally{clearTimeout(working);clearTimeout(waiting)}
  }
  return {turns,track};
}
function activity(flow:Flow,now:number):Lane|undefined{
  const step=flow.steps.find(s=>!s.text);
  const last=flow.steps.slice().reverse().find(s=>s.text);
  const event=flow.events.at(-1)?.at||0;
  if(flow.status==="已取消")return;
  if(flow.status==="执行中"&&step){
    return {member:flow.activeMember||step.id,phase:/^(执行|修订|定稿|制作|生成)$/.test(step.name)?"making_something":"working",label:step.name,stamp:event};
  }
  if(flow.status==="等待恢复"||flow.status==="暂停"){
    return {member:flow.activeMember||step?.id||flow.manager,phase:"waiting",label:flow.status,stamp:event};
  }
  if(last&&now-(last.at||event)<2000){
    return {member:last.by||last.id,phase:"done",label:last.name+"完成",stamp:last.at||event};
  }
  if(flow.status==="排队"&&step)
    return {member:step.id,phase:"waiting",label:"待"+step.name,stamp:event};
}
const rank={making_something:0,working:0,connecting:1,waiting:2,done:3,idle:4};
export function GroupStage({thread,flows,turns,team,assistant}:{thread:Thread;flows:Flow[];turns:Turn[];team:Member[];assistant?:Member}){
  const [,tick]=useState(0);
  const now=Date.now(), ids=new Set(thread.messages.map(x=>x.flow).filter(Boolean));
  const jobs=flows.filter(f=>f.thread===thread.id&&ids.has(f.id));
  const cards:Lane[]=turns.filter(x=>x.thread===thread.id);
  for(const f of jobs){const x=activity(f,now);if(x)cards.push(x)}
  const until=Math.max(0,...cards.filter(c=>c.phase==="done").map(c=>c.stamp+2000));
  useEffect(()=>{
    if(!until)return;
    const timer=window.setTimeout(()=>tick(n=>n+1),Math.max(30,until-Date.now()+10));
    return ()=>clearTimeout(timer);
  },[until]);
  const latest=thread.messages.at(-1);
  const recent=thread.messages.reduce<typeof latest>((best,msg)=>msg.role==="assistant"&&!msg.error&&!msg.flow&&(!best||(msg.at||0)>=(best.at||0))?msg:best,undefined);
  const job=jobs.find(f=>f.id===latest?.flow);
  const last=job?.steps.slice().reverse().find(s=>s.text);
  const speaker=latest?.role==="assistant"&&!latest.flow?recent?.member:job?.status==="已交付"?last?.by||last?.id:"";
  const people=new Map(team.map(m=>[m.id,m]));
  if(assistant)people.set(assistant.id,assistant);
  const distinct=new Map<string,Lane>();
  for(const x of cards.sort((a,b)=>rank[a.phase]-rank[b.phase]||b.stamp-a.stamp)){
    if(people.has(x.member)&&!distinct.has(x.member))distinct.set(x.member,x);
  }
  const resting=people.get(speaker||"")||people.get(thread.manager||"")||assistant||team[0];
  if(!distinct.size&&resting)distinct.set(resting.id,{member:resting.id,label:"待机",phase:"idle",stamp:0});
  const lanes=[...distinct.values()].sort((a,b)=>thread.members.indexOf(a.member)-thread.members.indexOf(b.member));
  return <div className="groupStage" data-count={lanes.length} aria-label="工作群活动">
    {lanes.map((lane,i)=>{
      const m=people.get(lane.member)!;
      const lead=m.id==="asuna",photo=!lead&&!m.character?m.avatar:undefined;
      const character=lead?m.character:m.character||defaultLook(m.name,m.id);
      return <div className="stageTile" data-actor={m.id} data-phase={lane.phase} key={m.id}>
        <Avatar character={character} photo={photo} name={m.name} phase={lane.phase} staticOnly={i>=4}/>
        <div className="stageCaption"><b title={m.name}>{m.name}</b><span>{lane.label}</span></div>
      </div>
    })}
  </div>
}
