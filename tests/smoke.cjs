const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
module.exports=async({app,win,db,home})=>{
 const w=win.webContents,run=s=>w.executeJavaScript(s),pause=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<100&&!db.state();i++)await pause(50);
 const data=db.state(),lead=data.members.find(x=>x.id==='asuna');
 assert(lead);assert.equal(data.layout.theme,'system');
 const reload=async()=>{const loaded=new Promise(done=>w.once('did-finish-load',done));w.reload();await loaded;await pause(850)};
 const click=async selector=>{await run("document.querySelector("+JSON.stringify(selector)+").click()");await pause(450)};
 const snap=async name=>{
  if(process.env.AINCRAD_FRAMES)fs.writeFileSync(path.join(process.env.AINCRAD_FRAMES,name+".png"),(await w.capturePage()).resize({width:1200}).toPNG());
 };
 const {safeStorage}=require('electron');
  if (
    safeStorage.isEncryptionAvailable() &&
    (process.platform !== "linux" ||
      safeStorage.getSelectedStorageBackend() !== "basic_text")
  ) {
    const probe = {
      kind: "openai",
      url: "https://example.org/v1",
      name: "probe",
      model: "test",
      key: "ephemeral-test-value",
    };
    const { id, list } = db.provider(probe);
    assert(!JSON.stringify(list).includes(probe.key));
    assert.equal(db.get(id).key, probe.key);
    assert.throws(() =>
      db.draft({ ...probe, id, key: "", url: "https://example.net/v1" }),
    );
    db.remove(id);
    console.log("PASS OS secret roundtrip and endpoint isolation");
  }
 lead.character='asuna-studio';
 data.members.push({...lead,id:'nova',name:'Nova',role:'开发工程师',character:'gpt-dragon · Q版'},{...lead,id:'kai',name:'Kai',role:'测试工程师',character:'deepseek-whale · Q版'});
 const members=['asuna','nova','kai'];
 members.forEach((id,i)=>{
  const m=data.members.find(x=>x.id===id);
  m.provider=db.provider({name:['Planner','Builder','Reviewer'][i],kind:'openai',url:'http://127.0.0.1:'+(9010+i),model:'demo'}).id;
 });
 data.thread='qa';data.threads=[{id:'qa',members,title:'版本发布 · 验收清单',project:'',room:true,manager:'asuna',messages:[]}];db.save(data);
 const goal='请团队为预约系统写一份上线检查清单，覆盖并发预约和取消后的名额恢复。';
 const result='## 预约系统 · 上线检查清单\n\n1. **并发预约**：两个账号同时抢最后一个名额，只有一个成功。\n2. **取消恢复**：取消成功后，剩余名额从 0 恢复到 1。\n3. **重复取消**：再次提交同一请求，剩余名额仍为 1。';
 const replies=[JSON.stringify({mode:'team',author:'M3',reviewer:'M2',why:'Nova 熟悉预约流程，Kai 独立检查边界条件。',plan:'整理验收步骤，复核名额变化。'}),'检查并发预约与取消后的名额恢复。','退回：请补充重复取消的幂等性检查。',result,'通过：已覆盖重复取消与名额上限。',result];
 const engine=require('../desktop/workflow.cjs').engine(db,async()=>replies.shift());
 engine.dispatch({thread:'qa',project:'',members,goal});
 for(let i=0;i<=7;i++){
  if(i)await engine.tick();
  await reload();
  const job=db.jobs()[0];console.log(i,job.status,job.events?.at(-1));
  await snap('0'+i);
 }
 assert.equal(db.jobs()[0].status,'已交付');assert.equal(replies.length,0);
 assert(await run("document.body.innerText.includes('重复取消')"));
 await click('.trail summary');await snap('08');
 await click('[title="编辑 Nova"]');await click('#chooseLook');
 assert.equal(await run("document.querySelectorAll('.lookCard').length"),7);
 assert(await run("Array.from(document.querySelectorAll('.lookCard img')).every(i=>i.naturalWidth>0)"));
 await snap('gallery');
 console.log('PASS group revision, delivery, gallery');app.exit(0);
};
