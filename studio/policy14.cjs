const allowed=new Set(['stats','summary','check'])
exports.plan=(enabled,action,files)=>{
 if(enabled!==true)return []
 const tool=allowed.has(action)?action:/\.(jsx?|tsx?|css|vue)\b/i.test(files)?'stats':'check'
 return tool==='check'?[tool]:[tool,'check']
}
exports.locate=(source,anchor)=>{
 const rows=source.split('\n'),hits=[]
 rows.forEach((s,i)=>{if(s.slice(0,120).trim()===anchor.excerpt)hits.push(i)})
 if(!anchor.excerpt||hits.length!==1)throw Error('行定位不唯一或已变化，已停止局部写入')
 return {rows,index:hits[0]}
}
exports.apply=(source,anchor,line)=>{
 const {rows,index}=exports.locate(source,anchor)
 if(typeof line!=='string'||!line.trim()||/[\r\n\0]/.test(line)||line.length>1500||line===rows[index])throw Error('局部修改必须是单条有效替换行')
 rows[index]=line+(rows[index].endsWith('\r')?'\r':'')
 return rows.join('\n')
}
exports.matches=(diff,anchor)=>{
 let number=null
 for(const s of diff.split('\n')){
  const m=s.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
  if(m){number=Number(m[1]);continue}
  if(number===null||![' ','+'].includes(s[0]))continue
  if(number++===anchor.lineNumber)return anchor.side==='新'&&s.slice(1,121).trim()===anchor.excerpt
 }
 return false
}
