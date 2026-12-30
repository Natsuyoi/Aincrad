import {getWorktreeGitIdentityDisplay} from '../src/shared/worktree/row-display/git-identity-display'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {basename,relative,dirname} from 'node:path'
import {parseWorktreeList} from '../src/shared/git/worktrees/git-worktree-porcelain-parser'
import {StatusPorcelainParser} from '../src/shared/git/status/git-status-porcelain-parser'
import {parseGitHistoryLog,GIT_HISTORY_COMMIT_FORMAT} from '../src/shared/git/history/git-history-log-parser'
export async function inspect(dir){
 const git=async(...args)=>(await promisify(execFile)('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.quotePath=false',...args],{cwd:dir,windowsHide:true,timeout:13000,maxBuffer:4*1024*1024})).stdout
 const p=new StatusPorcelainParser()
 const raw=await git('status','--porcelain=v2','--branch','--ignore-submodules=all')
 p.update(raw,0);p.finish()
 const trees=parseWorktreeList(await git('worktree','list','--porcelain','-z'),{nulDelimited:true})
 const hist=p.branch.head==='(initial)'?[]:parseGitHistoryLog(await git('log','--decorate=full','-z','-n','6','--format='+GIT_HISTORY_COMMIT_FORMAT))
 const base=dirname(trees[0]?.path||dir)
 const rows=trees.map(t=>{
  const identity=getWorktreeGitIdentityDisplay(t)
  const ref=identity?.kind==='branch'?identity.branchName:identity?.sidebarLabel||'未提交'
  return {id:t.path,ref,label:ref+' · '+(relative(base,t.path)||basename(t.path))}
 })
 return {name:basename(dir),branch:p.branch.branch?.replace('refs/heads/','')||'游离 HEAD',trees:rows.map(row=>row.label),worktrees:rows,changed:[...new Set(p.entries.map(t=>t.path))],conflicts:p.unmergedLines.length,log:hist.map(t=>t.subject)}
}
