const fs=require('node:fs'),path=require('node:path')
const modules=process.env.STUDIO_MODULES||path.resolve("node_modules")
const es=require(path.join(modules,"esbuild"))
// Orca xterm desktop variant: omit headless-only Node Buffer modules.
const hideFastPath={name:'desktop-xterm',setup(build){
 build.onLoad({filter:/[\\/]src[\\/]common[\\/]fast[\\/]/},({path:f})=>({
 contents:[...fs.readFileSync(f,'utf8').matchAll(/^export (?:function|let|class) (\w+)/gm)].map(m=>'export let '+m[1]+';').join('\n')
 }))
}}
;(async()=>{
for(const main of [true,false]){
const r=await es.build({plugins:main?[]:[hideFastPath],entryPoints:[main?'main.js':'ui.jsx'],outfile:main?'out/main.cjs':'out/ui.js',nodePaths:[modules,path.resolve('../src/packages/xterm/src')],tsconfigRaw:{compilerOptions:{experimentalDecorators:true,useDefineForClassFields:false}},platform:main?'node':'browser',bundle:true,jsx:'automatic',metafile:true,external:main?['electron']:[],define:{__HEADLESS_FAST_PATH__:"false",'process.env.NODE_ENV':'"production"'},minify:!main})
console.log(Object.keys(r.metafile.inputs).filter(f=>f.startsWith('../src/')))
}

es.buildSync({stdin:{contents:"export {isBranchNameValid} from '../src/shared/git/branch-switch-target';export {StatusPorcelainParser} from '../src/shared/git/status/git-status-porcelain-parser';export {getWorktreeGitIdentityDisplay} from '../src/shared/worktree/row-display/git-identity-display';export {toLf,restoreEol,detectDominantEol} from '../src/shared/editor/saving/editor-line-endings'; export {FileInventoryBudget} from '../src/shared/file-listing/file-inventory-budget'; export {isLoopbackBrowserUrl} from '../src/shared/browser/navigation/loopback-browser-url'; export {BROWSER_WAIT_DEFAULT_TIMEOUT_MS,browserWaitRequestTimeoutMs} from '../src/shared/browser/automation/browser-wait-timeout'",resolveDir:__dirname},outfile:'out/guard7.cjs',platform:'node',bundle:true,format:'cjs'})

})().catch(e=>{console.error(e);process.exitCode=1})
