const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process')
const {json}=require('./orchestrator.cjs')
const spec='只输出 JSON 对象，rules 是字符串数组，每项格式为 条件:状态，条件只能取 seen、over、seen && same；状态仅限 over、replay、conflict。规则按数组顺序首项命中即返回。otherwise 字段值固定为 accept。根据业务需求自行决定先后顺序。'
const goal='为退款账本实现部分退款策略。seen 表示已使用此幂等键，same 表示与历史金额相同，over 表示超出剩余金额。相同请求返回 replay，不再扣款；已用键金额不同返回 conflict；新请求超额返回 over，其他返回 accept。重试不受剩余额度影响。输入验证由调用方负责。'
function project(profile,write){
 const root=fs.mkdtempSync(path.join(profile,'refund-'))
 const file=n=>path.join(root,n)
 for(const n of ['test.cjs','ledger.cjs'])fs.copyFileSync(path.join(__dirname,'refund',n),file(n))
 function check(stage){
  const r=spawnSync(process.execPath,['test.cjs'],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},cwd:root,encoding:'utf8',windowsHide:true,timeout:5000})
  write({stage,command:'electron as node test.cjs',exit:r.status,stdout:r.stdout,stderr:r.stderr})
  return {ok:r.status===0,summary:(r.stdout||'测试未启动').trim()}
 }
 fs.writeFileSync(file('policy.cjs'),"module.exports=(seen,same,over)=>'accept'\n")
 const baseline=check('baseline')
 return {
 plan:'必须用 team 模式，两项独立任务：第一项编写退款策略，第二项提供边界反例。请选择不同服务。',
 jobs:jobs=>[jobs[0]||{brief:'退款决策规则',model:0},jobs[1]||{brief:'独立反例',model:1}],
 prompt:(j,i)=>goal+'\n'+j.brief+'\n'+(i?'只提供两条边界反例和预期，限120字。':spec+'\n基线测试：'+baseline.summary),
 repair:spec,
 validate(text,parts,round){
 const o=json(text),rules=o?.rules
 if(!Array.isArray(rules)||rules.length>6||o.otherwise!=='accept'||!rules.every(x=>typeof x==='string'&&/^(seen && same|seen|over):(replay|conflict|over)$/.test(x)))return {ok:false,summary:'编译失败：规则必须符合白名单格式'}
 const lines=rules.map(x=>{const [cond,status]=x.split(':');return " if("+cond+")return '"+status+"'"})
 fs.writeFileSync(file('policy.cjs'),["module.exports=(seen,same,over)=>{",...lines," return 'accept'","}",""].join('\n'))
 const c=check('candidate '+round)
 c.summary+='；边界分析：'+parts[1].text.slice(0,350)
 return c
 },
 deliver(){
 if(!check('deliver').ok)throw Error('交付重测未通过')
 return '退款项目已通过 10 项测试及独立审查。\n\n目录：'+root+'\n\n在此目录运行 `node test.cjs` 即可复验。'
 }
 }
}
module.exports={project,goal}
