"""Run after npm run portable, from a Windows x64 source checkout."""
from pathlib import Path
import os, subprocess, zipfile, tempfile, hashlib, struct
root=Path(__file__).resolve().parents[1]
release=root/'release'
build=release/'Aincrad-1.0.12-x64'
output=release/'Aincrad-1.0.12-Setup.exe'
assert (build/'Aincrad.exe').exists()
csc=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
common=['/nologo','/target:winexe','/codepage:65001','/platform:x64','/win32icon:'+str(root/'desktop/Aincrad.ico'),'/reference:System.Windows.Forms.dll','/reference:Microsoft.CSharp.dll',str(root/'windows/Maintenance.cs')]
subprocess.run([str(csc),'/define:UNINSTALL','/out:'+str(build/'Uninstall.exe'),*common],check=True)
with tempfile.TemporaryDirectory(dir=release) as tmp:
 tmp=Path(tmp)
 with zipfile.ZipFile(tmp/'payload.zip','w',8,compresslevel=3) as z:
  for p in sorted(build.rglob('*')):
   if p.is_file():z.write(p,p.relative_to(build).as_posix())
 payload=(tmp/'payload.zip').read_bytes()
 (tmp/'Setup.cs').write_bytes((root/'windows/Setup.cs').read_bytes().replace(b'PAYLOAD_SHA256',hashlib.sha256(payload).hexdigest().upper().encode()))
 subprocess.run([str(csc),'/nologo','/target:winexe','/codepage:65001','/platform:x64','/win32icon:'+str(root/'desktop/Aincrad.ico'),'/reference:System.Drawing.dll','/reference:System.Windows.Forms.dll','/reference:System.IO.Compression.dll','/reference:Microsoft.CSharp.dll','Setup.cs',str(root/'windows/Maintenance.cs')],cwd=tmp,check=True)
 with output.open('xb') as f:
  f.write((tmp/'Setup.exe').read_bytes());f.write(payload);f.write(struct.pack('<q',len(payload)))
(release/'SHA256SUMS.txt').write_bytes((hashlib.sha256(output.read_bytes()).hexdigest()+'  '+output.name+'\n').encode('ascii'))
print(output,output.stat().st_size,hashlib.sha256(output.read_bytes()).hexdigest())
