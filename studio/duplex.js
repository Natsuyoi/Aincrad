import {bridge28} from './companion15.cjs'
import {measureDictationAudioChunk} from '../src/shared/speech/dictation/dictation-audio-meter'
import {watchDictationSilence} from '../src/shared/speech/dictation/dictation-silence-stop'
import {rewrite} from './wordsB1'

// A single continuous, echo-cancelled capture feeds both segmentation and interruption.
export function samePending(first,next){
 const clean=s=>s.trim().replace(/^(?:嗯|呃)[，,、]\s*/u,'').replace(/[。！？!?，,]+$/u,'').replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/gu,'$1')
 if(first===next)return true
 const a=clean(first)
 return a.length>=4&&a===clean(next)&&/[\u3400-\u9fff]/u.test(a)
}
export function duplex({phase,note,heard,end,terms=[]}){
 let lastMeter=0,dead=false,stream,ctx,node,input,output,revision=0,chain=Promise.resolve(),watch,clock,last=performance.now()
 const prefs14=()=>{try{return JSON.parse(localStorage.getItem('asuna.care14')||'{}')}catch{return {}}}
 let tone15=null
 const speed14=()=>({倾听:.95,温柔:.96,明快:1.05,专注:1.02})[tone15||prefs14().style]||1
 let rate14=1
 let tail=null,waiting=false,part=false
 let generating=false,paused=null,offset=0,began=0,cut=false
 let preroll=[],frames=[],loud=0,quiet=0,floor=.0006,turns=0,fixture=false,probe=false,second=false
 const current=id=>!dead&&id===revision
 let ahead=null
 function unschedule(){
  if(!ahead)return
  ahead.player.stop();ahead.player.disconnect();ahead=null
 }
 function silence(){unschedule();tail=null;waiting=false;part=false;paused=null;offset=0;if(output){output.onended=null;output.stop();output.disconnect();output=null}}
 function release(){
 if(dead)return
 dead=true;finishCapture?.();finishCapture=null;queued.length=0;revision++;silence();watch?.();clearTimeout(clock)
 if(node){node.onaudioprocess=null;node.disconnect()}
 input?.disconnect();stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{})
 frames=[];preroll=[];window.removeEventListener('blur',lost)
 }
 function lost(){if(!dead)end('已停止收音')}
 function interrupt(){
 revision++
 unschedule()
 if(output){
 paused=output.buffer;offset+=Math.max(0,ctx.currentTime-began)*rate14;output.onended=null;output.stop();output.disconnect();output=null;cut=true
 }else if(!paused&&!waiting)desk.call('barge').catch(lost)
 phase('mic')
 }
 function discard(interrupted){silence();note('')
 desk.call('barge',interrupted?'spoken':null).catch(lost)
 }
 let finishCapture=null;const queued=[]
 async function respond(id,pcm,recognized){
 if(!current(id))return
 if(turns>=8){end('本次已完成 8 轮');return}
 phase('decode')
 const text=rewrite(recognized??await desk.call('decodePCM',pcm),terms).trim()
 if(!current(id))return
 if(!text||((paused||waiting||output)&&/^(?:嗯+|呃+|啊+)[。！？…]*$/.test(text))){
  if(output||waiting)return // deferred noise must not stop playback that has since started
  if(paused&&offset<paused.duration){play(paused);return}
  if(paused&&tail){
   const task=tail
   waiting=true
   const next=await task
   if(!current(id)||task!==tail)return
   waiting=false;tail=null;paused=null;offset=0;cut=false
   if(next){part=true;play(next);return}
  }
  silence();cut=false;phase('mic');return
 }
 if(cut&&probe)desk.call('probeEvent','cut')
 const interrupted=cut||waiting
 cut=false;discard(interrupted)
 if(/^(请)?(暂停|等一下|停一下|先别说了?|稍等一下|让我想想|先停一下|停)[。！.!？?]*$/.test(text)){
  heard(text);phase('mic');last=performance.now();return
 }
 if(/^(请)?(结束对话|停止对话|退出对话|再见)[。！.!？?]*$/.test(text)){lost();return}
 heard(text);phase('chat')
 generating=true
 let r
 let next=''
 try{
  r=await desk.call('localChat',{text,memory14:prefs14().memory,style14:prefs14().style,prior28:bridge28(localStorage).read(),voice:true,loop:true,duplex:true,interrupted})
  // The Windows worker is now free. Decode before starting stale audio.
  while(current(id)&&(queued.length||frames.length)){
   if(frames.length){await new Promise(resolve=>{finishCapture=resolve});continue}
   const extra=await desk.call('decodePCM',queued.shift()).catch(()=>'')
   if(!extra?.trim()||/^(?:嗯+|呃+|啊+)[。！？…]*$/.test(extra.trim())||samePending(next||text,rewrite(extra,terms).trim()))continue
   if(/^(请)?(结束对话|停止对话|退出对话|再见)[。！.!？?]*$/.test(extra.trim())){next=extra.trim();queued.length=0;break}
   next=(next+' '+extra.trim()).trim()
   if(next.length>=1000)break
  }
 }
 finally{generating=false}
 if(!current(id))return
 if(next){turns++;return respond(id,null,next)}
 bridge28(localStorage).save(text,r.tone15);tone15=r.tone15;note(r.text);turns++
 if(!r.audio?.[0]?.length){end('语音合成不可用，已停止收音');return}
 const buf=await ctx.decodeAudioData(new Uint8Array(r.audio[0]).buffer)
 if(!current(id))return
 if(r.more){
  // Keep paused speech resumable; discard packets only after a confirmed cut.
  const pending=desk.call('voiceNext',r.round).then(bytes=>{
   if(dead||tail!==pending||!bytes?.length)return null
   return ctx.decodeAudioData(new Uint8Array(bytes).buffer)
  }).catch(()=>null)
  tail=pending
 }
 play(buf)
 }
 function play(buf){
 const scheduled=ahead
 ahead=null
 paused=null;began=scheduled?.start??ctx.currentTime
 const player=scheduled?.player??ctx.createBufferSource()
 output=player
 if(!part&&!offset)rate14=speed14()
 if(player.playbackRate)player.playbackRate.value=rate14
 if(!scheduled){player.buffer=buf;player.connect(ctx.destination)}
 // Schedule the decoded successor on the same audio clock instead of waiting
 // for a renderer event between consecutive packets.
 const pending=tail
 if(pending)pending.then(next=>{
  if(!next||next.done||dead||tail!==pending||output!==player||ahead)return
  const start=began+(buf.duration-offset)/rate14
  if(start<=ctx.currentTime)return
  const source=ctx.createBufferSource()
  if(source.playbackRate)source.playbackRate.value=rate14
  source.buffer=next;source.connect(ctx.destination)
  source.start(start);ahead={player:source,start}
 }).catch(lost)
 player.onended=async()=>{if(output!==player||dead)return;output=null;offset=0;cut=false;player.disconnect()
 if(tail){
  const promise=tail
  waiting=true
  const next=await promise
  if(dead||tail!==promise||!waiting)return
  tail=null;waiting=false
  if(next){part=true;play(next);return}
  end('后续语音合成失败');return
 }
 part=false
 desk.call('heardReply').catch(lost);phase('mic');last=performance.now()
 if(turns>=8)end('本次已完成 8 轮')}
 phase('speak');if(!scheduled)player.start(0,offset)
 if(probe&&part&&!offset)desk.call('probeEvent','tailPlaying')
 if(probe&&!offset&&!part)desk.call('probeEvent','playing')
 if(fixture&&!second){const id=revision;second=true;setTimeout(()=>{if(current(id))sample(1).catch(lost)},130)}
 }
 function accept(chunk){
 if(dead)return
 const x=new Float32Array(chunk)
 const {rms,peak}=measureDictationAudioChunk(x)
 if(performance.now()-lastMeter>85){
 lastMeter=performance.now();window.dispatchEvent(new CustomEvent('duplex-level',{detail:Math.min(1,rms*10)}))
 }
 const voiced=rms>Math.max(output ? .006 : .0015,floor*2.6)&&peak>(output ? .011:.003)
 if(!frames.length){
 preroll.push(x);if(preroll.length>14)preroll.shift()
 if(!voiced){floor=Math.min(.012,.96*floor+.04*rms);loud=Math.max(0,loud-2);return}
 if(++loud<(output?5:3))return

 // Windows speech uses a single worker. Defer decoding until TTS releases it.
 // A noise burst while generating must not cancel an unplayed answer.
 if(!generating)interrupt()
 frames=preroll;preroll=[];loud=0;quiet=0
 }else frames.push(x)
 if(voiced){last=performance.now();quiet=0}else quiet++
 // 512 samples @16k. Finish short interruptions sooner.
 const limit=cut?13:frames.length-quiet>=42?15:18
 if(quiet<limit&&frames.length<460)return
 const pcm=new Int16Array(frames.length*512)
 frames.forEach((f,k)=>{for(let m=0;m<f.length;m++)pcm[k*512+m]=Math.round(Math.min(1,Math.max(-1,f[m]))*32767)})
 frames=[];quiet=0;finishCapture?.();finishCapture=null
 if(generating){
  if(queued.length>=8)queued.shift()
  queued.push(pcm);return
 }
 const id=revision
 chain=chain.then(()=>respond(id,pcm)).catch(()=>{if(current(id))end('对话已停止，请检查识别组件和模型服务')})
 }
 async function sample(n){
 const bytes=await desk.call('samplePCM',n)
 const buf=await ctx.decodeAudioData(new Uint8Array(bytes).buffer)
 const f=buf.getChannelData(0)
 for(let k=0;k<f.length;k+=512)accept(f.subarray(k,k+512))
 for(let k=0;k<26;k++)accept(new Float32Array(512))
 }
 async function begin(){
 try{
 if(!await desk.call('localReady'))throw Error()
 if(dead)return
 const access=await desk.call('talkBegin')
 if(dead){desk.call('talkEnd');return}
 fixture=access==='fixture';probe=fixture||access==='live'
 ctx=new AudioContext({sampleRate:16000});await ctx.resume()
 if(dead)return
 if(ctx.sampleRate!==16000)throw Error()
 watch=watchDictationSilence(()=>last,()=>performance.now(),60000,lost)
 clock=setTimeout(lost,access==='live'?30000:300000)
 window.addEventListener('blur',lost)
 if(fixture){await sample(0);return}
 const device=access==='live'?'':localStorage.getItem('duplex.input')
 stream=await navigator.mediaDevices.getUserMedia({audio:{...(device?{deviceId:{exact:device}}:{}),channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
 if(dead){stream.getTracks().forEach(t=>t.stop());return}
 input=ctx.createMediaStreamSource(stream)
 node=ctx.createScriptProcessor(512,1,1)
 node.onaudioprocess=e=>accept(e.inputBuffer.getChannelData(0))
 stream.getAudioTracks()[0].onended=lost
 input.connect(node);node.connect(ctx.destination);phase('mic')
 if(probe)desk.call('probeEvent','open')
 }catch{if(!dead)end('请检查麦克风权限和本机模型')}
 }
 begin()
 return {release,interrupt}
}
