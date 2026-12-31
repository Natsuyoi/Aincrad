const {randomUUID}=require('node:crypto')
const {git}=require('./stack6.cjs')
const {desktop}=require('./adapters.cjs')
const legacy=require('path').join(desktop,'memory.cjs')
const extract=require('fs').existsSync(legacy)?require(legacy).extract:()=>[]
const unsafe=/密码|私钥|密钥|口令|身份证|助记词|验证码|银行卡|(?:token|secret|password|api[ _-]?key|authorization|cookie|bearer)\b|sk-[\w-]{10,}|-----BEGIN|[\w.+-]+@[\w.-]+\.\w+|\d{11,}|[a-z\d_=-]{36,}/i
// Folio hybrid.py: Chinese bigrams, identifier matching and reciprocal rank fusion.
function terms(s){
 const out=[]
 for(const t of s.normalize('NFKC').toLowerCase().match(/[a-z0-9_]+|[\u3400-\u9fff]+/g)||[]){
  if(t.charCodeAt(0)>127&&t.length>1){for(let i=1;i<t.length;i++)out.push(t.slice(i-1,i+1))}
  else out.push(t)
 }
 return out
}
// Filter only at retrieval. Never purge, rewrite, or expire pinned/manual data.
function activeNotes(rows,now=Date.now(),archive=false){
 const seen=new Set(),result=[]
 for(const row of rows){
  if(!archive&&!row.pin&&row.slot&&row.source==='待办'&&row.at>0&&now-row.at>30*86400000)continue
  const key=row.body.normalize('NFKC').trim().replace(/\s+/g,' ')
  if(!key||seen.has(key))continue
  seen.add(key)
  const {body,source,pin}=row
  result.push({body,source,pin})
 }
 return result
}
function rank(rows,q,k=5){
 const query=[...new Set(terms(q.slice(0,1200)))].slice(0,120)
 const codes=q.toLowerCase().match(/[a-z][a-z0-9]*-\d+(?:-[a-z0-9]+)*/g)||[]
 const df=new Map(),items=[]
 let sum=0
 for(const r of rows){
  const tokens=terms(r.source+' '+r.body),tf=new Map()
  for(const t of tokens)tf.set(t,(tf.get(t)||0)+1)
  sum+=tokens.length
  const hits=query.filter(t=>tf.has(t))
  for(const t of hits)df.set(t,(df.get(t)||0)+1)
  if(hits.length)items.push({r,tf,hits,len:tokens.length,score:0})
 }
 const mean=sum/rows.length||1
 for(const x of items){
  x.lex=x.hits.reduce((n,t)=>n+Math.log((rows.length+1)/(df.get(t)+.5))*x.tf.get(t)*2.2/(x.tf.get(t)+1.2*(.25+.75*x.len/mean)),0)
  const body=x.r.body.toLowerCase()
  x.exact=codes.filter(c=>body.match(/[a-z0-9_-]+/g)?.includes(c)).length*100+x.hits.length
 }
 for(const key of ['lex','exact'])items.sort((a,b)=>b[key]-a[key]).forEach((x,i)=>x.score+=1/(61+i))
 return items.sort((a,b)=>b.score-a.score).slice(0,k).map(x=>x.r)
}
function create(db,refresh,valid){
 const all=(q,...args)=>db.prepare(q).all(...args),run=(q,...args)=>db.prepare(q).run(...args)
 db.exec(`CREATE TABLE IF NOT EXISTS auto18(member TEXT PRIMARY KEY,enabled INTEGER);
 CREATE TABLE IF NOT EXISTS meta18(id TEXT PRIMARY KEY,member TEXT,slot TEXT,kind TEXT,pin INTEGER DEFAULT 0,at INTEGER,UNIQUE(member,slot));
 CREATE TABLE IF NOT EXISTS library18(id TEXT PRIMARY KEY,project TEXT,source TEXT,body TEXT,commit18 TEXT);
 CREATE INDEX IF NOT EXISTS byProject18 ON library18(project);
 CREATE TRIGGER IF NOT EXISTS removeLibrary18 AFTER DELETE ON projects BEGIN DELETE FROM library18 WHERE project=old.id; END;
 CREATE TRIGGER IF NOT EXISTS forget18 AFTER DELETE ON notes BEGIN DELETE FROM meta18 WHERE id=old.id; END;`)
 const project=id=>all('SELECT * FROM projects WHERE id=?',id)[0]
 const enabled=m=>all('SELECT enabled FROM auto18 WHERE member=?',m)[0]?.enabled!==0
 const notes=()=>all("SELECT n.*,m.kind,m.pin,m.at FROM notes n LEFT JOIN meta18 m ON n.id=m.id ORDER BY m.pin IS 1 DESC,n.rowid DESC")
 function transaction(fn){
  db.exec('BEGIN IMMEDIATE')
  try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 function capture(member,text){
  if(!enabled(member)||unsafe.test(text)||/不要记|不必记|不要保存|不用记|不要记录|无需记|别记录/.test(text))return
  transaction(()=>{
   for(const fact of extract(text,'member')){
    const old=all('SELECT * FROM meta18 WHERE member=? AND slot=?',member,fact.slot)[0]
    if(old?.pin)continue
    if(old){
     run('UPDATE notes SET body=? WHERE id=?',fact.body,old.id)
     run('UPDATE meta18 SET at=?,kind=? WHERE id=?',Date.now(),fact.kind,old.id)
    }else{
     if(all('SELECT id FROM notes WHERE member=? AND body=?',member,fact.body).length)continue
     const id=randomUUID()
     run('INSERT INTO notes VALUES(?,?,?)',id,member,fact.body)
     run('INSERT INTO meta18 VALUES(?,?,?,?,0,?)',id,member,fact.slot,fact.kind,Date.now())
    }
   }
   run('DELETE FROM notes WHERE id IN (SELECT id FROM meta18 WHERE member=? AND slot IS NOT NULL AND pin=0 ORDER BY at DESC LIMIT -1 OFFSET 120)',member)
  })
 }
 async function index(p){
  const head=(await git(p.folder,'rev-parse','HEAD')).trim()
  const paths=(await git(p.folder,'ls-tree','-r','--name-only','-z',head,'--','README.md','docs')).split('\0').filter(f=>/^(README\.md|docs\/[\p{L}\d ._\/-]+\.md)$/iu.test(f)&&!unsafe.test(f)).slice(0,40)
  const chunks=[]
  for(const f of paths){
   if(chunks.length>=240)break
   const ref=head+':'+f
   if(Number(await git(p.folder,'cat-file','-s',ref))>64000)continue
   const text=(await git(p.folder,'cat-file','blob',ref)).split('\n').filter(line=>!unsafe.test(line)).join('\n')
   for(let i=0;i<text.length&&chunks.length<240;i+=740){
    const body=text.slice(i,i+860).trim()
    if(body&&!unsafe.test(body))chunks.push([randomUUID(),p.id,f+' #'+(1+i/740),body,head])
   }
  }
  if(!project(p.id)||(await git(p.folder,'rev-parse','HEAD')).trim()!==head)throw Error('项目已改变，请重新索引')
  transaction(()=>{
   run("DELETE FROM library18 WHERE project=? AND commit18<>''",p.id)
   for(const row of chunks)run('INSERT INTO library18 VALUES(?,?,?,?,?)',...row)
  })
  return chunks.length
 }
 async function retrieve(member,pid,q,team=false){
  let refs=[]
  if(!team){
   const rows=activeNotes(all("SELECT n.body,m.at,m.slot,coalesce(m.kind,'手动') AS source,coalesce(m.pin,0) AS pin FROM notes n LEFT JOIN meta18 m ON n.id=m.id WHERE n.member=? ORDER BY m.pin IS 1 DESC,m.at DESC,n.rowid DESC",member).filter(r=>!unsafe.test(r.body)),Date.now(),/^(?:请)?(?:查找|查看|回顾|找回)(?:一下)?(?:过期|历史|旧)待办/.test(q.trim()))
   refs=[...new Set([...rows.filter(r=>r.pin).slice(0,2),...rank(rows,q,4)])].slice(0,5)
  }
  const p=pid&&project(pid)
  if(p){
   const rows=all('SELECT * FROM library18 WHERE project=?',pid)
   let head=''
   if(rows.some(x=>x.commit18))head=(await git(p.folder,'rev-parse','HEAD')).trim()
   const hits=rank(rows.filter(x=>!x.commit18||x.commit18===head),q,3)
   refs.push(...hits)
  }
  return refs.map(({source,body})=>({source,body}))
 }
 async function handle(v){
  const {op,member,project:pid,id}=v,p=pid&&project(pid)
  let result
  if(op==='auto'&&valid(member))run('INSERT OR REPLACE INTO auto18 VALUES(?,?)',member,+!!v.enabled)
  else if(op==='correct'&&valid(member)){
   const body=typeof v.body==='string'?v.body.trim():''
   if(!body||body.length>500||unsafe.test(body))throw Error('请检查长度或敏感信息')
   transaction(()=>{
    const old=all('SELECT body FROM notes WHERE member=? AND id=?',member,id)[0]
    if(!old||old.body!==v.expected)throw Error('记忆已变化，请重新打开')
    if(all('SELECT id FROM notes WHERE member=? AND body=? AND id<>?',member,body,id).length)throw Error('相同记忆已存在')
    run('UPDATE notes SET body=? WHERE id=? AND member=?',body,id,member)
    // Keep the slot to protect the correction from subsequent auto capture.
    run("INSERT INTO meta18(id,member,kind,pin,at) VALUES(?,?,'已纠正',1,?) ON CONFLICT(id) DO UPDATE SET kind='已纠正',pin=1,at=excluded.at",id,member,Date.now())
   })
  }
  else if(op==='pin')run("INSERT INTO meta18(id,member,pin,at) SELECT id,member,1,? FROM notes WHERE id=? ON CONFLICT(id) DO UPDATE SET pin=1-pin",Date.now(),id)
  else if(op==='index'&&p)result=await index(p)
  else if(op==='share'&&p){
   const body=v.body.trim()
   if(!body||body.length>500||unsafe.test(body))throw Error('请检查长度或敏感信息')
   if(!all('SELECT id FROM library18 WHERE project=? AND body=?',pid,body).length)run("INSERT INTO library18 VALUES(?,?,'团队约定',?,'')",randomUUID(),pid,body)
  }else if(op==='remove'&&p)run('DELETE FROM library18 WHERE id=? AND project=?',id,pid)
  else if(op==='clear'&&p)run("DELETE FROM library18 WHERE project=? AND commit18<>''",pid)
  else if(op==='browse'&&p){
   const rows=all('SELECT * FROM library18 WHERE project=? ORDER BY rowid DESC',pid)
   const start=Math.max(0,Number(v.page)||0)*40
   const stale=rows.some(x=>x.commit18)?await git(p.folder,'rev-parse','HEAD').then(h=>rows.some(x=>x.commit18&&x.commit18!==h.trim()),()=>true):false
   return {stale,count:rows.length,rows:v.q?rank(rows,v.q,12):rows.slice(start,start+40)}
  }else throw Error('无效的知识库操作')
  refresh();return result
 }
 return {capture,retrieve,handle,notes,disabled:()=>all('SELECT member FROM auto18 WHERE enabled=0').map(x=>x.member)}
}
module.exports={create,rank}
