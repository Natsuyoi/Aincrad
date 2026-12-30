# Windows x64

从同一 Release 下载 EXE 和 SHA256SUMS.txt。Compare the full hash before running the unsigned installer:

~~~powershell
Get-FileHash .\Aincrad-2.0.0-x64.exe -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
~~~

关闭旧版。安装后启动 / Close older instances and run after installation:

~~~powershell
& "$env:LOCALAPPDATA\Programs\Aincrad\Community-2.0.0\Start-Aincrad.cmd"
~~~

再次运行相同安装包可移除未修改程序文件，保留数据。Re-run the same installer to remove unmodified program files. Keep a backup of your old profile; there is no automatic 1.x import.
