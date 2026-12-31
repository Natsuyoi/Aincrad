// Local, transient cues only. Never infer mood from background sensors.
function tone(style,text,interrupted=false,previous=""){
 if(style!=='随语境')return ['温柔','明快','专注'].includes(style)?style:null
 if(/温柔点|说慢点|慢慢说|想听你安慰/.test(text))return '温柔'
 if(/轻快点|活泼点/.test(text))return '明快'
 if(interrupted||/简短|只说|直接|别说太多|说重点/.test(text))return '专注'
 if(/不累了|不紧张了|不难受了|好多了|换个话题/.test(text))return null
 const comfort=/有点累|好累|烦躁|心烦|难受|失落|沮丧|紧张|担心|焦虑|陪陪我|慢点|放慢|想静静|好难过|压力好大/
 if(comfort.test(text)||(/^(嗯|是啊|对啊|然后呢|那怎么办|再说一点|还有呢)[。？?！!]*$/.test(text)&&comfort.test(previous)))return '温柔'
 if(/太好了|搞定了|成功了|好开心|通过了|庆祝/.test(text)&&!/没有|没通过|不开心|没成功/.test(text))return '明快'
 return null
}
function mayRecall(text){
 return typeof text==='string'&&!/(?:不要|不想|不用|不)(?:再)?(?:参考|使用|读取|查|看|提|用)?(?:我的|以前的|之前的|长期)?(?:记忆|笔记)|别(?:查|用|提)(?:记忆|笔记)|只看当前|忽略(?:之前的|我的)?(?:记忆|笔记)|^换个话题/.test(text)
}
function selectNotes(text,query,notes,rank){
 if(!notes.length||!mayRecall(text))return []
 const matches=rank(notes,query,2)
 const explicit=/回忆|还记得|我的偏好|记忆里|笔记里/.test(text)
 const result=explicit?[...matches,...notes]:matches
 return [...new Map(result.map(x=>[x.body.trim(),x])).values()].slice(0,2)
}
function recall(text,previous){
 return previous&&mayRecall(previous)&&text.length<=40&&/^(那|接着|上次|刚才|继续|再说|它|这个|那个|然后|还有呢|为什么|怎么做)/.test(text.trim())
  ?text+'\n'+previous.slice(-120):text
}
function greeting(running,done,hour,index,mode='均衡'){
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
module.exports={tone,recall,greeting,mayRecall,selectNotes}
