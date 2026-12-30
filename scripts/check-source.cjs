const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict')
process.chdir(require('node:path').resolve(__dirname,'..'))
const files=cp.execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
assert(files.length)
const lock=require('../studio/package-lock.json')
assert(lock.version===require('../studio/package.json').version)
for(const [name,v] of Object.entries(lock.packages)){
 if(!name)continue
 assert(v.resolved.startsWith('https://registry.npmjs.org/')&&v.integrity.startsWith('sha512-'),name)
}
for(const f of files){
 if(/^docs\/screenshots\/(workspace|commands)\.png$/.test(f))continue
 assert(!/(^|[/])([.]env.*|node_modules|evidence|profile[^/]*|updates)([/]|$)|[.](exe|dll|sqlite|pem|key|pfx|wav|db|onnx|log|zip|mp4|png|webp|ico|pyd|node)$/i.test(f),f)
 assert(fs.lstatSync(f).isFile(),f)
}
for(const f of ['LICENSE','src/packages/xterm/LICENSE','SECURITY.md','notices/versions.json'])assert(files.includes(f))
console.log('PASS tracked paths and notices',files.length)
