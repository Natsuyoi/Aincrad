function clean(error){
 const t=String(error?.message||error)
 return t.match(/Codex 认证失败（401），请检查登录或服务凭据|Codex 无权访问（403）|Codex 启动失败|HTTP \d+ · [^\r\n]{1,20}|余额不足|限流|额度不足|未登录|账号被占用|无法解密|进程失败|超时|未能确认发送|草稿未确认|有未发草稿|离线|未找到插件程序或入口|无法连接|未返回正文|已停止|请退出旧版|连接中断/)?.[0]||'服务未能完成请求'
}
const unavailable=()=>{throw Error('离线')}
module.exports={desktop:require('node:path').join(__dirname,'core'),read:unavailable,discover:()=>new Map(),clean,invoke:unavailable}
