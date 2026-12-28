# Windows x64 安装说明

1. 从 [v1.0.11 发布页](https://github.com/Natsuyoi/Aincrad/releases/tag/v1.0.11) 下载 Aincrad-1.0.11-Setup.exe 和 SHA256SUMS.txt。不要把 GitHub 自动生成的源码压缩包当作安装包。
2. 在下载目录运行以下命令，将 SHA-256 与清单逐字比对。不一致时不要运行。这个版本没有代码签名；校验值不能替代发布者签名。
   
   ~~~powershell
   certutil -hashfile .\Aincrad-1.0.11-Setup.exe SHA256
   ~~~
3. 双击安装包，确认安装至当前用户的 %LOCALAPPDATA%\Programs\Aincrad-1.0.11。安装器创建版本化桌面快捷方式，单独询问是否在登录后静默启动。首次安装完成会打开控制台。
4. 在模型服务页添加连接。没有账号时可连接自行安装的 Ollama，默认地址 http://127.0.0.1:11434。桌宠、Muse 与第三方 CLI 不是启动要求。

### 验收

选用自启后，重新登录 Windows。检查任务栏隐藏图标中有 Aincrad，未主动弹出控制台或 Muse；双击桌面图标恢复窗口。关闭窗口应回到托盘。若未出现，请检查任务管理器中的启动应用和 shell:startup 文件夹。不要同时启用个人版和社区版。

### 退出、升级与卸载

先从托盘退出。使用 Win+R 打开 shell:startup，删除对应版本的快捷方式即可取消自启。卸载时再删除桌面快捷方式和上述安装目录。工作区另存于 %APPDATA%\Aincrad-Community-111；卸载不会自动删除它。升级前退出并备份该目录，不要公开上传备份。重复安装不会覆盖同版本文件。
