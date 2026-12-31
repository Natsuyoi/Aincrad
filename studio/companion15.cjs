// Local, transient cues only. Never infer mood from background sensors.
function tone(style,text,interrupted=false){
 if(style!=='随语境')return ['温柔','明快','专注'].includes(style)?style:null
 if(interrupted||/简短|只说|直接|别说太多|说重点/.test(text))return '专注'
 if(/有点累|好累|烦|难受|失落|沮丧|紧张|担心|焦虑|陪陪我|慢点|放慢/.test(text))return '温柔'
 if(/太好了|搞定了|成功了|好开心|通过了|庆祝/.test(text)&&!/没有|没通过|不开心|没成功/.test(text))return '明快'
 return null
}
function recall(text,previous){
 return previous&&text.length<=40&&/^(那|接着|上次|刚才|继续|再说|它|这个|那个|然后|还有呢|为什么|怎么做)/.test(text.trim())
  ?text+'\n'+previous.slice(-120):text
}
function greeting(running,done,hour,index){
 if(running)return ['任务还在跑，要一起理一下下一步吗？','等结果的空当，要不要整理一下思路？']
 if(done)return ['这一轮结束了，要看看结果吗？','打开工作台看看刚才的结果。']
 const options=hour>=22||hour<6?[['夜深了，今天想停在哪一步？','帮我整理今天的进度和明天的第一步。'],['要不要把剩下的事留到明天？','和我一起列个简短的明日计划。']]:
 hour<12?[['早呀，今天想先做什么？','陪我选一件今天最重要的事。'],['要不要先定个小目标？','帮我把今天的目标拆成第一步。']]:
 [['歇一会儿，还是聊聊手头的事？','陪我梳理一下接下来的安排。'],['有什么想一起想想的吗？','我想和你聊聊最近的进展。']]
 return options[index%options.length]
}
module.exports={tone,recall,greeting}
