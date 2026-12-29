# Windows x64 安装说明 · R2

[下载 Windows x64 安装向导 R2](https://github.com/Natsuyoi/Aincrad/releases/download/v1.0.11/Aincrad-1.0.11-Setup-R2.exe) · [SHA-256 校验清单](https://github.com/Natsuyoi/Aincrad/releases/download/v1.0.11/SHA256SUMS.txt)

![安装位置、浏览按钮和快捷方式选项](docs/installer-r2.png)

1. 将新版安装包 Aincrad-1.0.11-Setup-R2.exe 与对应的 SHA256SUMS.txt 放在同一目录。R2 仅更新安装向导，程序仍为社区版 1.0.11。
2. 在下载目录运行以下命令，将 SHA-256 与清单逐字比对。不一致时不要运行。这个版本没有代码签名；校验值不能替代发布者签名。

   ~~~powershell
   certutil -hashfile .\Aincrad-1.0.11-Setup-R2.exe SHA256
   ~~~
3. 双击安装包，在「安装位置」中输入完整路径（例如 D:\Apps\Aincrad），或点「浏览…」。选择非空文件夹时会建议新建 Aincrad-1.0.11 子目录；选择空文件夹时直接使用它。最终路径以输入框为准，可点击「恢复默认路径」回到 %LOCALAPPDATA%\Programs\Aincrad-1.0.11。

   请使用新的或空的本地目录，不要选择磁盘根目录、网络路径或已有安装目录。若只出现「确定 / 取消」，请检查文件名是否以 -Setup-R2.exe 结尾。

4. 自选桌面图标和登录后静默启动。点击「开始安装」，进度完成后可选择是否立即打开。已有同名快捷方式不会被覆盖，若冲突可取消相应选项。安装目录不影响用户数据路径。
5. 在模型服务页添加连接。没有账号时可连接自行安装的 Ollama，默认地址 http://127.0.0.1:11434。桌宠、Muse 与第三方 CLI 不是启动要求。

### 验收

选用自启后，重新登录 Windows。检查任务栏隐藏图标中有 Aincrad，未主动弹出控制台或 Muse；双击桌面图标恢复窗口。关闭窗口应回到托盘。若未出现，请检查任务管理器中的启动应用和 shell:startup 文件夹。不要同时启用个人版和社区版。

### 退出、升级与卸载

先从托盘退出。使用 Win+R 打开 shell:startup，删除对应版本的快捷方式即可取消自启。卸载时再删除桌面快捷方式和你选择的安装目录。工作区另存于 %APPDATA%\Aincrad-Community-111；卸载不会自动删除它。升级前退出并备份该目录，不要公开上传备份。重复安装不会覆盖同版本文件。
