"""Build from tracked files and a verified upstream Electron archive on Windows."""
import hashlib, json, os, subprocess as sp, sys, tempfile, zipfile
from pathlib import Path as P
root=P(__file__).resolve().parents[1]
os.chdir(root)
if not __debug__ or sys.platform!='win32': raise SystemExit("Use Windows x64, Python 3.11+ without -O")
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def run(cmd,**kw):
 r=sp.run(cmd,timeout=150,creationflags=sp.CREATE_NO_WINDOW,capture_output=True,**kw)
 print(cmd[0],cmd[1],r.returncode,r.stdout[-360:],r.stderr[-320:],flush=True)
 r.check_returncode()
 return r
runtime=P(sys.argv[1]).resolve()
expected=json.loads(P('studio/node_modules/electron/checksums.json').read_bytes())['electron-v43.3.0-win32-x64.zip']
assert sha(runtime)==expected=='18528bedc6a9b04bdc5efb7b803cbc3cb0e5ea6415d54046e23d464d89a00da9'
tracked=sp.check_output(['git','ls-files','-z']).decode().strip('\0').split('\0')
assert 'studio/package.json' in tracked
dist=root/'dist'
dist.mkdir(exist_ok=True)
version=json.loads(P('studio/package.json').read_bytes())['version']
if version not in ('2.0.0','2.1.0-preview.1'):raise ValueError('Unexpected build version')
exe=dist/f'Aincrad-{version}-x64.exe'
with tempfile.TemporaryDirectory(dir=dist) as t:
 d=P(t)
 payload=d/'payload.zip'
 entries={}
 with zipfile.ZipFile(payload,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
  def add(path,data):
   assert path not in entries
   z.writestr(path,data)
   entries[path]=(len(data),hashlib.sha256(data).hexdigest())
  for f in tracked:
   p=P(f)
   if f.startswith('notices/') or f=='LICENSE':add(f,p.read_bytes())
   if f=='src/packages/xterm/LICENSE':add('notices/xterm.txt',p.read_bytes())
   if f.startswith('studio/') and p.name not in ('build.cjs','demo.cjs') and (p.suffix in {'.svg','.cjs','.ps1','.css'} or p.name in {'index.html','package.json','Start-Aincrad.cmd','START-HERE.txt'}):
    add(f[7:],p.read_bytes())
  for f in ['main.cjs','ui.js','ui.css','guard7.cjs']:add('out/'+f,P('studio/out',f).read_bytes())
  with zipfile.ZipFile(runtime) as src:
   for info in src.infolist():
    if not info.is_dir():add('runtime/'+info.filename,src.read(info))
 assert 'runtime/LICENSE' in entries and 'runtime/LICENSES.chromium.html' in entries
 owned=d/'owned.txt'
 owned.write_text(''.join(v[1]+' '+k+'\n' for k,v in entries.items()),encoding='utf8')
 source=d/'Setup.cs'
 source.write_text(P('scripts/Setup.cs').read_text('utf8').replace('DIGEST',sha(payload)).replace('REQUIRED_BYTES',str(sum(v[0] for v in entries.values())+67108864)+'L'),encoding='utf-8-sig')
 run([str(P(os.environ['SystemRoot'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),'/nologo','/target:winexe','/platform:x64','/optimize+','/r:System.Windows.Forms.dll','/r:System.IO.Compression.dll','/resource:'+str(owned)+',owned.txt','/resource:'+str(payload)+',payload.zip','/out:'+str(exe),str(source)])
 app=d/'app'
 for op in ('--extract','--verify'):run([exe,op,app])
 env=dict(os.environ,AINCRAD_TEST_ROOT=str(d/'test'),ORCA_BACKGROUND_LAUNCH='1')
 r=run([app/'runtime/electron.exe','.','--verify-studio','--bundle-check'],cwd=app,env=env)
 assert b'PASS packaged workbench and companion' in r.stdout
 (app/'keep.txt').write_bytes(b'keep')
 run([exe,'--remove',app])
 assert (app/'keep.txt').read_bytes()==b'keep' and not (app/'runtime/electron.exe').exists() and (d/'test/studio.sqlite').exists()
 print('PASS uninstall kept data')
(dist/'SHA256SUMS.txt').write_text(sha(exe)+'  '+exe.name+'\n',encoding='ascii')
print(exe.name,exe.stat().st_size,sha(exe))
