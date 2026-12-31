// Local, transient cues only. Never infer mood from background sensors.
function tone(style,text,interrupted=false,previous=""){
 if(style!=='随语境')return ['温柔','明快','专注'].includes(style)?style:null
 if(/先别说话|到这里吧|我想自己待会|想一个人待|不聊这个了/.test(text))return null
 if(/现在可以给建议|帮我想办法|现在谈方案/.test(text))return '专注'
 if(/别急着回答|只要陪着我|我还没讲完|想说给你听/.test(text))return '倾听'
 if(/不要给我建议|别给我建议|不用给我建议|别急着出主意|让我说完|只想有人听|不用帮我分析|先听我说|只听我说|就听我说|别给建议|听我说完|只想倾诉|只想吐槽|别急着解决/.test(text))return '倾听'
 if(/温柔点|说慢点|慢慢说|想听你安慰/.test(text))return '温柔'
 if(/给我建议|现在可以分析|说说你的建议/.test(text))return '专注'
 if(/轻快点|活泼点/.test(text))return '明快'
 if(interrupted||/简短|只说|直接|别说太多|说重点/.test(text))return '专注'
 if(/我们说点别的|不用安慰了|我缓过来了|已经没事了|不累了|不紧张了|不难受了|好多了|换个话题/.test(text))return null
 const comfort=/有点累|好累|烦躁|心烦|难受|失落|沮丧|紧张|担心|焦虑|陪陪我|慢点|放慢|想静静|好难过|压力好大/
 if(/^(嗯|嗯嗯|我在听|你接着说|再陪我一会儿|接着说|我在呢|接着呢|然后呢|继续|再说一点|再陪我一下|我还在|接下来呢|是的|对啊|还有呢|是啊)[。？?！!]*$/.test(text.trim())&&previous){
  const prior=tone(style,previous,false,'')
  if(['倾听','温柔','明快'].includes(prior))return prior
 }
 if(comfort.test(text)||(/^(嗯|是啊|对啊|然后呢|那怎么办|再说一点|还有呢)[。？?！!]*$/.test(text)&&comfort.test(previous)))return '温柔'
 if(/太好了|搞定了|成功了|好开心|通过了|庆祝/.test(text)&&!/没有|没通过|不开心|没成功/.test(text))return '明快'
 return null
}
function mayRecall(text){
 return typeof text==='string'&&!/别再提|那条记忆不对|记错了|别记这个|不要记住|先别回忆|这次不看以前|不要翻旧账|只听我说|就听我说|先听我说|别联想|别联系以前/.test(text)&&!/(?:不要|不想|不用|不)(?:再)?(?:参考|使用|读取|查|看|提|用)?(?:我的|以前的|之前的|长期)?(?:记忆|笔记)|别(?:查|用|提)(?:记忆|笔记)|只看当前|忽略(?:之前的|我的)?(?:记忆|笔记)|^换个话题/.test(text)
}
function selectNotes(text,query,notes,rank){
 if(!notes.length||!mayRecall(text))return []
 const matches=rank(notes,query,2)
 // A specific memory question must not pull in unrelated pinned notes.
 const explicit=/^(你)?(还记得吗|记得我吗|我的偏好|回忆一下)[？?。！!]*$/.test(text.trim())
 const result=explicit?[...matches,...notes]:matches
 return [...new Map(result.map(x=>[x.body.trim(),x])).values()].slice(0,2)
}
function followUp17(text,history){
 if(!mayRecall(text)||!Array.isArray(history))return ''
 const prompts=history.filter(x=>x.role==='user').map(x=>x.content).slice(-5).reverse()
 for(const prompt of prompts){
  if(/到这里吧|先别说话|想一个人待|别再提|我好多了|换个话题|先不聊|我们说点别的|不用安慰了|忘掉刚才/.test(prompt))break
  if(/先听我说|只听我说|就听我说/.test(prompt))return '先听我说'
  if(!mayRecall(prompt))break
  if(!/^(嗯|嗯嗯|我在听|你接着说|再陪我一会儿|我在呢|嗯好的|接着呢|接着说|是的|对啊|是啊|然后呢|继续|还有呢|那呢|再陪我一下|我还在|接下来呢|为什么|怎么做|再说一点)[？?。！!]*$/.test(prompt.trim()))return prompt
 }
 return ''
}
function recall(text,previous){
 return previous&&mayRecall(previous)&&text.length<=40&&/^(说到这|后来呢|刚刚聊的|那|接着|上次|刚才|继续|再说|它|这个|那个|然后|还有呢|为什么|怎么做)/.test(text.trim())
  ?text+'\n'+previous.slice(-120):text
}
function greeting(running,done,hour,index,mode='均衡',missed=false){
 if(missed&&mode==='休息')return ['不用回我，安心歇会儿。','安静陪我一会儿，不聊工作。']
 if(missed&&mode==='工作'&&running)return ['我先不打扰你，进度随时可以看。','只概括当前进度，不启动新任务。']
 if(missed&&mode==='倾听')return ['我在这儿，想说的时候再说。','我想说一会儿，先听我说。']
 if(missed&&mode==='均衡'&&!done&&running)return ['任务还在跑，不用现在回复。','帮我看一下当前进度，不要启动新任务。']
 if(missed&&mode==='均衡'&&!done)return ['我在，等你有空再聊。','陪我聊一会儿，先不聊任务。']
 if(mode==='倾听')return index%2?['想聊聊刚才发生的事吗？我先听你说。','先听我说，暂时不用给建议。']:['如果想说点什么，我在。','我只想倾诉，先陪我聊一会儿。']
 if(mode==='休息')return index%2?['累了就停一会儿，我在。','陪我放松一下，先不聊工作。']:['想歇两分钟吗？','陪我做个简短的放松练习。']
 if(running&&index%2)return ['任务还没结束。要先看看进度吗？','请帮我概括当前进度，不要启动新任务。']
 if(done&&!running&&index%2)return ['有结果了。要一起看看吗？','打开工作台查看结果。']
 if(mode==='工作'&&!running&&!done)return index%2?['要一起排排优先级吗？','陪我梳理接下来的优先级。']:['现在最想推进哪一步？','帮我把当前目标拆成一个小步骤。']
 if(running)return ['任务还在跑，要一起理一下下一步吗？','等结果的空当，要不要整理一下思路？']
 if(done)return ['这一轮结束了，要看看结果吗？','打开工作台看看刚才的结果。']
 const options=hour>=22||hour<6?[['夜深了，今天想停在哪一步？','帮我整理今天的进度和明天的第一步。'],['要不要把剩下的事留到明天？','和我一起列个简短的明日计划。']]:
 hour<12?[['早呀，今天想先做什么？','陪我选一件今天最重要的事。'],['要不要先定个小目标？','帮我把今天的目标拆成第一步。']]:
 [['歇一会儿，还是聊聊手头的事？','陪我梳理一下接下来的安排。'],['有什么想一起想想的吗？','我想和你聊聊最近的进展。']]
 return options[index%options.length]
}
// Carry only a short-lived delivery preference, never the transcript.
function bridge28(store,now=Date.now()){
 const key='care28.cue'
 const clear=()=>store.removeItem(key)
 const enabled=()=>{
  const p=JSON.parse(store.getItem('asuna.care14')||'{}')
  return p.continuity28===true&&p.style==='随语境'
 }
 function read(){
  try{
   const cue=JSON.parse(store.getItem(key)||'null')
   if(enabled()&&cue&&Number.isFinite(cue.at)&&now>=cue.at&&now-cue.at<1800000&&['温柔','倾听','明快'].includes(cue.tone))return cue.tone
   clear()
  }catch{}
  return ''
 }
 function save(text,style){
  try{
   if(!enabled()||!mayRecall(text)||/换个话题|别再提|不聊了|不用安慰|好多了|到这里吧/.test(text))return clear()
   if(['温柔','倾听','明快'].includes(style))store.setItem(key,JSON.stringify({tone:style,at:now}))
   else clear()
  }catch{}
 }
 return {read,save}
}
function continuity28(text,prior){
 if(!mayRecall(text)||!/^(嗯嗯?|再陪我一下|接着聊|我回来了|接着说|继续聊|刚才说到哪了)[。？?！!]*$/.test(text.trim()))return null
 return ['温柔','倾听','明快'].includes(prior)?prior:null
}
module.exports={bridge28,continuity28,followUp17,tone,recall,greeting,mayRecall,selectNotes}
