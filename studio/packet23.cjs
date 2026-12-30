const {createHash}=require('node:crypto')
const sha=text=>createHash('sha256').update(text).digest('hex')
function encode(text){
 if(typeof text!=='string'||!text.trim()||text.length>5000)throw Error('交接文本过长或为空')
 return JSON.stringify({format:'aincrad-note-1',body:text,sha256:sha(text)})
}
function decode(raw){
 if(typeof raw!=='string'||raw.length>40000)throw Error('交接包过大')
 const x=JSON.parse(raw)
 if(encode(x.body)!==raw)throw Error('交接包校验失败')
 return x.body
}
module.exports={encode,decode}
