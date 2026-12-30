module.exports=async(win,app)=>{
 const v=win.webContents,wait=n=>new Promise(r=>setTimeout(r,n))
 if(process.argv.includes('--real-model')){
 const text=require('fs').readFileSync(process.env.AINCRAD_SAMPLE,'utf8').slice(0,220)
 const result=await v.executeJavaScript("desk.call('localChat',"+JSON.stringify({text:"请用中文说明文档所述产品的名称和体验方式："+text})+")")
 if(!result.text?.toLowerCase().includes('folio')||!result.tokens)throw Error('Folio answer not verified')
 console.log('PASS Folio via local model',result.model,result.tokens);app.exit(0);return
 }
 for(const n of ['workspace','commands']){
 if(n==='commands')await v.executeJavaScript('document.querySelector(\'button[title*="Ctrl+K"]\').click()')
 await wait(700);v.invalidate();await wait(240)
 const img=await v.capturePage(undefined,{stayHidden:true,stayAwake:true})
 if(img.isEmpty())throw Error(n)
 require('fs').writeFileSync(require('path').join(process.env.AINCRAD_DEMO_OUT,n+'.png'),img.resize({width:1120}).toPNG())
 }app.exit(0)
}
