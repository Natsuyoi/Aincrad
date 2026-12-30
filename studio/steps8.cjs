const fs=require('node:fs')
function validate(steps){
 if(!Array.isArray(steps)||steps.length>12)throw Error('验收步骤数量无效')
 for(const s of steps){
 if(!['click','fill','check','uncheck','expect','mobile','download'].includes(s?.op))throw Error('不支持的浏览器操作')
 if(s.op!=='mobile'&&(typeof s.name!=='string'||!s.name.trim()||s.name.length>70||/删除|注销|付款|支付|发布|密码|密钥|令牌|购买|转账|delete|pay|publish|password|token/i.test(s.name)))throw Error('不允许的验收动作')
 if(['fill','download'].includes(s.op)&&(typeof s.value!=='string'||!s.value.trim()||s.value.length>160))throw Error('验收值无效')
 }
 return steps
}
async function run(page,steps){
 const done=[]
 for(const s of validate(steps)){
 const button=()=>page.getByRole('button',{name:s.name,exact:true})
 if(s.op==='click')await button().click()
 if(s.op==='expect')await page.getByText(s.name).first().waitFor()
 if(s.op==='fill'){
 const field=page.getByRole('textbox',{name:s.name,exact:true})
 if((await field.getAttribute('type'))==='password')throw Error('禁止输入凭证')
 await field.fill(s.value)
 }
 if(['check','uncheck'].includes(s.op))await page.getByRole('checkbox',{name:s.name,exact:true})[s.op]()
 if(s.op==='download'){
 const [d]=await Promise.all([page.waitForEvent('download'),button().click()])
 const f=await d.path()
 if(!f||fs.statSync(f).size>2000000||!fs.readFileSync(f,'utf8').includes(s.value))throw Error('下载内容不符合预期')
 }
 if(s.op==='mobile'){
 await page.setViewportSize({width:390,height:844})
 if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))throw Error('移动端溢出')
 }
 done.push(s.op)
 }
 return done.join(' → ')
}
module.exports={validate,run}
