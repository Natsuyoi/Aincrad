using System;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Reflection;
using System.Windows.Forms;
using System.Text;
[assembly: AssemblyProduct("Aincrad Studio")]
[assembly: AssemblyFileVersion("2.0.0.0")]
class Setup {
 static bool Link(string p){return (File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0;}
 static string Hash(Stream s){using(var h=SHA256.Create())return Convert.ToBase64String(h.ComputeHash(s));}
 static int RemoveOwned(string dst,bool silent,bool verify=false){
  var marker=Path.Combine(dst,".aincrad-community-2");
  for(var dir=new DirectoryInfo(dst);dir!=null;dir=dir.Parent)if(Link(dir.FullName))return 4;
  if(!File.Exists(marker)||Link(marker)||File.ReadAllText(marker)!="DIGEST")return 4;
  var files=new System.Collections.Generic.List<string>();
  var dirs=new System.Collections.Generic.HashSet<string>();
  using(var src=Assembly.GetExecutingAssembly().GetManifestResourceStream("owned.txt"))
  using(var reader=new StreamReader(src)){
   string line;
   while((line=reader.ReadLine())!=null){
    string rel=line.Substring(65);
    var path=Path.GetFullPath(Path.Combine(dst,rel));
    if(!path.StartsWith(dst+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)||rel.Contains(":"))return 4;
    if(!File.Exists(path)){if(verify)return 5;continue;}
    for(var parent=Path.GetDirectoryName(path);!string.Equals(parent,dst,StringComparison.OrdinalIgnoreCase);parent=Path.GetDirectoryName(parent)){
     if(parent==null||Link(parent))return 4;
     dirs.Add(parent);
    }
    if(Link(path))return 4;
    using(var disk=File.OpenRead(path))
    using(var sha=SHA256.Create()){
     if(BitConverter.ToString(sha.ComputeHash(disk)).Replace("-","").ToLowerInvariant()==line.Substring(0,64))files.Add(path);else if(verify)return 5;
    }
   }
  }
  if(verify)return 0;
  foreach(var file in files){
   for(int i=0;;i++){
    try{File.Delete(file);break;}
    catch(IOException){if(i>=15)throw;System.Threading.Thread.Sleep(250);}
    catch(UnauthorizedAccessException){if(i>=15)throw;System.Threading.Thread.Sleep(250);}
   }
  }
  File.Delete(marker);
  var ordered=new System.Collections.Generic.List<string>(dirs);
  ordered.Sort((a,b)=>b.Length.CompareTo(a.Length));
  ordered.Add(dst);
  foreach(var dir in ordered){
   try{if(Directory.Exists(dir)&&!Link(dir)&&Directory.GetFileSystemEntries(dir).Length==0)Directory.Delete(dir,false);}
   catch(IOException){}catch(UnauthorizedAccessException){}
  }
  if(!silent)MessageBox.Show("程序已移除，个人数据已保留。","Aincrad");
  return 0;
 }
 [STAThread] static int Main(string[] args) {
  bool silent=args.Length==2 && (args[0]=="--verify"||args[0]=="--extract"||args[0]=="--remove");
  if(args.Length>0&&!silent)return 12;
  string temp=null;
  try {
   if(!Environment.Is64BitOperatingSystem)throw new Exception("需要 Windows x64。");
   string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Aincrad");
   string dst=Path.GetFullPath(silent?args[1]:Path.Combine(root,"Community-2.0.0"));
   if(silent&&args[0]=="--verify")return RemoveOwned(dst,true,true);
   if(!silent&&Directory.Exists(dst)){
    var choice=MessageBox.Show("是：校验已安装的程序文件。\n否：进入卸载确认。","Aincrad · 维护",MessageBoxButtons.YesNoCancel);
    if(choice==DialogResult.Cancel)return 2;
    if(choice==DialogResult.Yes){
     int code=RemoveOwned(dst,true,true);
     MessageBox.Show(code==0?"校验通过。":"文件缺失或已变动，未修改文件。","Aincrad");
     return code;
    }
   }
   if((silent&&args[0]=="--remove")||(!silent&&Directory.Exists(dst))){
    if(!silent && MessageBox.Show("移除 社区版 2.0.0 程序文件？保留个人数据、记忆、修改过的文件与旧版本。","Aincrad · 卸载",MessageBoxButtons.OKCancel)!=DialogResult.OK)return 2;
    return RemoveOwned(dst,silent);
   }
   if(Directory.Exists(dst)||File.Exists(dst))throw new Exception("已存在同名目录，未覆盖任何文件。\n"+dst);
   if(!silent && MessageBox.Show("社区版 2.0.0 · 未签名\n安装或并行升级至 "+dst+"\n模型由你自行接入。\n使用独立的社区版数据目录。请先退出旧版。","Aincrad · 社区版 2.0.0",MessageBoxButtons.OKCancel)!=DialogResult.OK)return 2;
   string parent=Path.GetDirectoryName(dst);
   // Preflight both final and staging paths before the first write.
   int prefix=Math.Max(dst.Length,parent.Length+42);
   using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("owned.txt"))
   using(var reader=new StreamReader(stream)){
    string line;
    while((line=reader.ReadLine())!=null){
     var rel=line.Substring(65);
     if(prefix+1+rel.Length>=260 || prefix+1+rel.LastIndexOf('/')>=248){
      if(!silent)MessageBox.Show("安装路径过长，请选择较短的目录。未写入文件。","Aincrad");
      return 18;
     }
    }
   }
   Directory.CreateDirectory(parent);
   for(var dir=new DirectoryInfo(parent);dir!=null;dir=dir.Parent)if(Link(dir.FullName))return 4;
   if(new DriveInfo(Path.GetPathRoot(parent)).AvailableFreeSpace < REQUIRED_BYTES)throw new IOException("磁盘空间不足，请清理后重试。");
   temp=Path.Combine(parent,".aincrad-"+Guid.NewGuid().ToString("N"));
   Directory.CreateDirectory(temp);
   using(Stream data=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip")){
    using(var sha=SHA256.Create()){
     if(BitConverter.ToString(sha.ComputeHash(data)).Replace("-","").ToLowerInvariant()!="DIGEST")throw new Exception("安装包校验失败。");
    }
    data.Position=0;
    using(var archive=new ZipArchive(data,ZipArchiveMode.Read)){
     foreach(var entry in archive.Entries){
      string p=Path.GetFullPath(Path.Combine(temp,entry.FullName));
      if(!p.StartsWith(temp+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)||entry.FullName.Contains(":"))throw new Exception("非法路径");
      Directory.CreateDirectory(Path.GetDirectoryName(p));
      using(var output=new FileStream(p,FileMode.CreateNew))
      using(var input=entry.Open())input.CopyTo(output);
     }
    }
   }
   foreach(var name in new[]{"START-HERE.txt","Start-Aincrad.cmd","runtime/electron.exe","out/main.cjs","avatars/a.svg","out/ui.js"})if(!File.Exists(Path.Combine(temp,name)))throw new Exception("安装包缺失文件，请重新获取完整安装包。");
   File.WriteAllText(Path.Combine(temp,".aincrad-community-2"),"DIGEST");
   if(RemoveOwned(temp,true,true)!=0)throw new Exception("解压校验失败。");
   Directory.Move(temp,dst);temp=null;
   if(!silent)MessageBox.Show("安装完成。请双击以下文件启动工作台：\n"+Path.Combine(dst,"Start-Aincrad.cmd")+"\n\n首次使用：选择外观，再检查模型或打开项目。\n快速指南：安装目录中的 START-HERE.txt。","Aincrad · 社区版 2.0.0");
   return 0;
  }catch(Exception ex){if(silent)Console.Error.WriteLine(ex.GetType().Name+": "+ex.Message);if(!silent)MessageBox.Show(ex.Message,"Aincrad");return 1;}
 }
}
