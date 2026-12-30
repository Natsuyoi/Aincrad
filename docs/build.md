# Windows build · 本地构建

Git checkout, Node 24, Python 3.11+, .NET Framework 4.x x64 compiler and GitHub CLI. Use a clean tree. Run in PowerShell:

~~~powershell
cd studio
npm ci --ignore-scripts --no-audit --no-fund
npm run check:changed
cd ..
gh release download v43.3.0 --repo electron/electron --pattern electron-v43.3.0-win32-x64.zip
python scripts/package.py electron-v43.3.0-win32-x64.zip
~~~

The packager verifies Electron against the pinned archive digest, embeds the payload, verifies extraction, starts the hidden workbench and companion, then checks uninstall in a temporary directory. Output: dist/. This is not a clean-OS test. No live provider keys are needed for CI.
