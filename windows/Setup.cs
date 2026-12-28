using System;
using System.IO;
using System.IO.Compression;
using System.Windows.Forms;
using System.Diagnostics;
using System.Security.Cryptography;
class Setup {
 static string folder(Environment.SpecialFolder kind) { return Environment.GetFolderPath(kind); }
 static void Shortcut(string location,string exe,bool silent) {
  dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
  dynamic link=shell.CreateShortcut(location);
  link.TargetPath=exe;
  link.WorkingDirectory=Path.GetDirectoryName(exe);
  link.Arguments=silent?"--silent":"";
  link.IconLocation=Path.Combine(link.WorkingDirectory,@"resources\app\desktop\Aincrad.ico")+",0";
  link.Description="Aincrad 1.0";
  link.Save();
  dynamic check=shell.CreateShortcut(location);
  if(check.TargetPath!=exe||check.Arguments!=(silent?"--silent":""))throw new IOException("Shortcut verification failed");
 }
 [STAThread] static int Main(string[] args) {
  bool test=args.Length==2&&args[0]=="--verify";
  string root=test?Path.GetFullPath(args[1]):Path.Combine(folder(Environment.SpecialFolder.LocalApplicationData),"Programs");
  string desk=test?Path.Combine(root,"Desktop"):folder(Environment.SpecialFolder.DesktopDirectory);
  string boot=test?Path.Combine(root,"Startup"):folder(Environment.SpecialFolder.Startup);
  string target=Path.Combine(root,"Aincrad-1.0.11");
  string a=Path.Combine(desk,"Aincrad 1.0.11.lnk"),b=Path.Combine(boot,"Aincrad 1.0.11.lnk");
  try{
   if(test&&Directory.Exists(root))return 4;
   if(!test&&MessageBox.Show("安装至 "+target+"，创建社区版桌面图标？\n保留旧版本，不导入个人账号。","Aincrad 1.0",MessageBoxButtons.OKCancel)!=DialogResult.OK)return 2;
   bool startup=test || MessageBox.Show("登录 Windows 后静默启动到托盘？","Aincrad",MessageBoxButtons.YesNo)==DialogResult.Yes;
   if(Directory.Exists(target)||File.Exists(a)||(startup&&File.Exists(b)))throw new IOException("已存在同版本文件或快捷方式，不覆盖。");
   byte[] payload;
   using(var stream=File.OpenRead(Application.ExecutablePath)){
    stream.Seek(-8,SeekOrigin.End);
    long size=new BinaryReader(stream).ReadInt64();
    if(size<1||size>512000000||size>stream.Length-8)return 5;
    stream.Seek(-size-8,SeekOrigin.End);
    payload=new BinaryReader(stream).ReadBytes((int)size);
   }
   using(var sha=SHA256.Create())if(BitConverter.ToString(sha.ComputeHash(payload)).Replace("-","")!="PAYLOAD_SHA256")throw new IOException("安装包校验失败");
   Directory.CreateDirectory(desk); Directory.CreateDirectory(boot);
   string stage=Path.Combine(root,"aincrad-stage-"+Guid.NewGuid().ToString("N"));
   Directory.CreateDirectory(stage);
   using(var zip=new ZipArchive(new MemoryStream(payload),ZipArchiveMode.Read)){
    foreach(var entry in zip.Entries){
     string path=Path.GetFullPath(Path.Combine(stage,entry.FullName));
     if(!path.StartsWith(stage+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException();
     Directory.CreateDirectory(Path.GetDirectoryName(path));
     using(var input=entry.Open())using(var output=new FileStream(path,FileMode.CreateNew))input.CopyTo(output);
    }
   }
   Directory.Move(stage,target);
   string exe=Path.Combine(target,"Aincrad.exe");
   Shortcut(a,exe,false);if(startup)Shortcut(b,exe,true);
   if(!test)Process.Start(exe);
   return 0;
  } catch(Exception ex){if(!test)MessageBox.Show(ex.Message,"Aincrad");else File.WriteAllText(root+".error",ex.ToString());return 1;}
 }
}
