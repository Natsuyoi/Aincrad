import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {inspect} from './workspace'
export function init(db){
 db.exec("CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, folder TEXT UNIQUE COLLATE NOCASE, name TEXT);CREATE TABLE IF NOT EXISTS threads(id TEXT PRIMARY KEY,project TEXT DEFAULT '',name TEXT DEFAULT '',pin INTEGER DEFAULT 0,archived INTEGER DEFAULT 0);INSERT OR IGNORE INTO threads(id) SELECT DISTINCT thread FROM tasks")
}
export function manage({op,v,db,run,all,refresh,win,dialog,test,base}){
 return (async()=>{
 const n=String(v?.name||'').trim().slice(0,90)
 const project=all('SELECT * FROM projects WHERE id=?',v?.project||'')[0]
 const thread=v?.thread||''
 const idle=()=>{if(all("SELECT 1 FROM tasks WHERE thread=? AND status IN ('ready','dispatched')",thread).length)throw Error('请先结束该会话中的任务')}
 function tx(f){db.exec('BEGIN IMMEDIATE');try{f();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
 let result
 switch(op){
 case 'project.add':{
 const dir=test?path.resolve(base,'..'):(await dialog.showOpenDialog(win,{properties:['openDirectory']})).filePaths[0]
 if(!dir)return
 run('INSERT OR IGNORE INTO projects VALUES(?,?,?)',randomUUID(),dir,path.basename(dir)||dir)
 result=all('SELECT id FROM projects WHERE folder=?',dir)[0].id;break}
 case 'project.read':
 if(!project)return null
 try{return await inspect(project.folder)}catch{return {error:'无法读取 Git 信息，仍可在此项目新建会话。'}}
 case 'project.rename':if(n)run('UPDATE projects SET name=? WHERE id=?',n,v.project);break
 case 'project.remove':tx(()=>{run("UPDATE threads SET project='' WHERE project=?",v.project);run('DELETE FROM projects WHERE id=?',v.project)});break
 case 'thread.move':run('UPDATE threads SET project=? WHERE id=?',project?.id||'',thread);break
 case 'thread.rename':if(n)run('UPDATE threads SET name=? WHERE id=?',n,thread);break
 case 'thread.pin':run('UPDATE threads SET pin=1-pin WHERE id=?',thread);break
 case 'thread.archive':idle();run('UPDATE threads SET archived=1-archived WHERE id=?',thread);break
 case 'thread.delete':idle();if(!all('SELECT 1 FROM threads WHERE archived=1 AND id=?',thread).length)throw Error('只能删除归档会话')
 tx(()=>{run('DELETE FROM tasks WHERE thread=?',thread);run('DELETE FROM threads WHERE id=?',thread)});break
 case 'thread.fork':{
 const end=all("SELECT rowid AS seq,* FROM tasks WHERE thread=? AND id=? AND status='completed'",thread,v.task)[0]
 if(!end)throw Error('请从已完成的回复创建分支')
 const key=randomUUID()
 tx(()=>{
 run("INSERT INTO threads(id,project,name) SELECT ?,project,? FROM threads WHERE id=?",key,'分支 · '+(all('SELECT name FROM threads WHERE id=?',thread)[0]?.name||end.title).slice(0,40),thread)
 for(const r of all("SELECT * FROM tasks WHERE thread=? AND rowid<=? AND status='completed' ORDER BY rowid",thread,end.seq))
 run('INSERT INTO tasks VALUES(?,?,?,?,?,?,?,?,?,?,?)',randomUUID(),key,r.title,r.member,r.question,r.model,r.other,r.team,r.status,r.answer,r.trace)
 })
 result={thread:key,member:end.member,model:end.model};break}
 default:throw Error('不支持的操作')
 }
 refresh();return result
 })()
}
