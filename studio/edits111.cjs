const {toLf,restoreEol,detectDominantEol}=require('./out/guard7.cjs')
const {json}=require('./orchestrator.cjs')
function change(original,text){
 const jobs=json(text)?.edits
 if(!Array.isArray(jobs)||!jobs.length||jobs.length>10)throw Error('需要 edits 数组')
 const src=toLf(original),eol=detectDominantEol(original)
 if(restoreEol(src,eol)!==original)throw Error('混合换行，请先统一')
 const lines=src.split('\n')
 const spans=jobs.map(q=>{
 if(!q||typeof q.old!=='string'||!q.old.trim()||typeof q.new!=='string')throw Error('无效替换')
 const old=toLf(q.old),value=toLf(q.new)
 let pos=src.indexOf(old),actual=old,after=value
 if(q.line!=null){
 if(!Number.isInteger(q.line)||q.line<1||q.line>lines.length)throw Error('行号越界')
 pos=lines.slice(0,q.line-1).reduce((n,l)=>n+l.length+1,0)
 if(!src.startsWith(old,pos))throw Error('行号与原文不符')
 }else if(pos<0){
 // An insertion may repeat a miscopied anchor. Never replace the actual anchor.
 const prefix=value.startsWith(old+'\n'),suffix=value.endsWith('\n'+old)
 if(prefix===suffix||old.length<32||!old.includes('\n'))throw Error('未定位：'+old.slice(0,80))
 const group=old.split('\n'),matches=[]
 let offset=0
 for(let i=0;i<=lines.length-group.length;i++){
 if(lines[i]===group[0]&&group[0].trim().length>=10){
 const candidate=lines.slice(i,i+group.length).join('\n')
 if(candidate.replace(/[ \t]/g,'')===old.replace(/[ \t]/g,'')&&Math.abs(candidate.length-old.length)<=3)matches.push({offset,candidate})
 }
 offset+=lines[i].length+1
 }
 if(matches.length!==1)throw Error('插入锚点不唯一')
 pos=matches[0].offset;actual=matches[0].candidate
 after=prefix?actual+value.slice(old.length):value.slice(0,-old.length)+actual
 }else if(src.indexOf(old,pos+1)!==-1)throw Error('重复片段，请给出完整行和 line')
 return {pos,end:pos+actual.length,after}
 }).sort((a,b)=>b.pos-a.pos)
 let s=src,last=src.length
 for(const {pos,end,after} of spans){
 if(end>last)throw Error('编辑重叠')
 s=s.slice(0,pos)+after+s.slice(end);last=pos
 }
 if(s===src||s.length>src.length+12000)throw Error('未修改或改动过大')
 return restoreEol(s,eol)
}
function guard(original,after,goal){
 const names=new Set(goal.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/gi)||[])
 for(const key of names)if(original.includes(key)&&!after.includes(key))throw Error('修订丢失合同字段 '+key)
 return after
}
module.exports={change,guard}
