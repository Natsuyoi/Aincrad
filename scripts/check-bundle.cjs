const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
for(const n of ['main.cjs','ui.js','ui.css','guard7.cjs']){
 const b=fs.readFileSync(path.join(__dirname,'../studio/out',n))
 if(!b.length)throw Error(n)
 console.log(n,b.length,crypto.createHash('sha256').update(b).digest('hex'))
}
