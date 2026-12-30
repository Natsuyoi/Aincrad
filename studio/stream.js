export async function readOllama(response,emit){
 if(!response.ok)throw Error('Ollama HTTP '+response.status)
 const dec=new TextDecoder()
 let buf='',text='',done=false,last=0
 const line=x=>{
 if(!x.trim())return
 const data=JSON.parse(x)
 if(data.error)throw Error('Ollama 生成失败')
 text+=data.message?.content||''
 if(data.done)done=true
 if(Date.now()-last>100){last=Date.now();emit(text)}
 }
 for await(const bytes of response.body){
 buf+=dec.decode(bytes,{stream:true})
 const rows=buf.split('\n');buf=rows.pop();rows.forEach(line)
 }
 line(buf+dec.decode())
 if(!done||!text.trim())throw Error('Ollama 回复不完整')
 return text.trim()
}
