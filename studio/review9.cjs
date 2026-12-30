const {git,checked,root}=require('./stack6.cjs')
const fs=require('fs'),p=require('path'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
async function review({all,run,profile,lockTree,refresh,limit},v,approve){
 const row=all("SELECT t.trace,p.folder FROM tasks t JOIN threads h ON h.id=t.thread JOIN projects p ON h.project=p.id WHERE t.id=? AND h.archived=0 AND t.status='completed' AND t.team=1",v.id)[0]
 if(!row)throw Error('请回到原项目')
 const events=JSON.parse(row.trace),meta=events.findLast(e=>e.task==='审批快照'&&e.work)
 if(!meta||events.some(e=>e.task==='已合入'))throw Error('没有待审批版本')
 const {folder,commit,files,sha}=JSON.parse(meta.text),patch=events.findLast(e=>e.task==='Git Diff'&&e.work===meta.work).text
 if(row.folder!==folder||hash(patch)!==sha||!files.length||approve&&v.sha!==sha)throw Error('项目或差异已变更')
 const work=root(profile,meta.work)
 return lockTree(folder,undefined,async()=>{
 const current=await git(work,'diff','--no-ext-diff','--no-color','HEAD','--',...files)
 if(current!==patch)throw Error('验收后工作区已变更，请重新验收')
 limit({originalContent:'',modifiedContent:patch},1000000)
 const branch=(await git(folder,'symbolic-ref','--short','HEAD')).trim()
 if(!approve)return {patch,files,sha,branch,folder,commit}
 if(branch!==v.branch||(await git(folder,'rev-parse','HEAD')).trim()!==commit||(await git(folder,'status','--porcelain','--untracked-files=normal')).trim())throw Error('分支、版本或工作目录已变化，未合入')
 for(const k of files)checked(folder,k)
 const temp=p.resolve(work,'..',require('crypto').randomUUID()+'.patch')
 fs.writeFileSync(temp,patch,{flag:'wx'})
 try{
 const args=['apply','--index','--whitespace=nowarn']
 await git(folder,...args,'--check',temp)
 if(hash(fs.readFileSync(temp))!==sha||!all('SELECT id FROM tasks WHERE id=? AND trace=?',v.id,row.trace).length)throw Error('审批已过期')
 await git(folder,...args,temp)
 events.push({history21:[{at:Date.now(),seq:events.reduce((n,x)=>Math.max(n,x.history21?.at(-1)?.seq||0),0)+1,status:'完成'}],id:'a',task:'已合入',model:'Worktree',status:'完成',text:branch+' · 已暂存，未提交或推送'})
 run('UPDATE tasks SET trace=?,answer=? WHERE id=?',JSON.stringify(events),'已合入 '+branch+' · '+files.length+' 个文件已暂存，未提交或推送。',v.id)
 refresh()
 return true
 }finally{fs.unlinkSync(temp)}
 })
}
module.exports={review,hash}
