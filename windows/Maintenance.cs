using System;
using System.IO;
using System.Diagnostics;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Windows.Forms;
using Microsoft.Win32;

static class Maintenance {
    internal const string VersionText="1.0.12";
    const string Key=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\Aincrad.Community";
    internal const string Link="Aincrad Community.lnk";
    internal static string Sandbox;
    static string Fake { get {return Path.Combine(Sandbox,"uninstall-entry.txt");} }
    internal static string Installed {
        get {
            if(Sandbox!=null)return File.Exists(Fake)?File.ReadAllLines(Fake)[0]:null;
            using(var k=Registry.CurrentUser.OpenSubKey(Key))
                return k==null?null:k.GetValue("InstallLocation") as string;
        }
    }
    internal static string Quote(string path){return "\""+path+"\"";}
    internal static void Register(string folder){
        var fields=new Dictionary<string,string>{
            {"InstallLocation",folder},{"DisplayName","Aincrad Community"},
            {"DisplayVersion",VersionText},{"Publisher","Natsuyoi"},
            {"DisplayIcon",Path.Combine(folder,@"resources\app\desktop\Aincrad.ico")},
            {"UninstallString",Quote(Path.Combine(folder,"Uninstall.exe"))},
            {"URLInfoAbout","https://github.com/Natsuyoi/Aincrad"}
        };
        if(Sandbox!=null){File.WriteAllLines(Fake,fields.Values);return;}
        using(var k=Registry.CurrentUser.CreateSubKey(Key)){
            var before=new Dictionary<string,object>();
            foreach(string n in k.GetValueNames())before[n]=k.GetValue(n);
            try{
                foreach(var f in fields)k.SetValue(f.Key,f.Value);
                k.SetValue("NoModify",1);k.SetValue("NoRepair",1);
            }catch{
                foreach(string n in k.GetValueNames())if(!before.ContainsKey(n))k.DeleteValue(n);
                foreach(var f in before)k.SetValue(f.Key,f.Value);
                throw;
            }
        }
    }
    internal static void CheckRoot(string dir){
        if(!Path.IsPathRooted(dir)||Path.GetPathRoot(dir)==dir||Path.GetFullPath(dir)!=dir)
            throw new IOException("安装位置无效。");
        for(var p=new DirectoryInfo(dir);p!=null;p=p.Parent)
            if((p.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException("不支持链接目录。");
    }
    static IEnumerable<string> Walk(string dir){
        foreach(string path in Directory.GetFileSystemEntries(dir)){
            var a=File.GetAttributes(path);
            if((a&FileAttributes.ReparsePoint)!=0)throw new IOException("请先移出链接文件。");
            if((a&FileAttributes.Directory)!=0){
                foreach(string f in Walk(path))yield return f;
            }else yield return path;
        }
    }
    static string Hash(string file){
        using(var h=SHA256.Create())using(var s=File.OpenRead(file))
            return BitConverter.ToString(h.ComputeHash(s)).Replace("-","");
    }
    const string Index="Aincrad.files";
    internal static void Record(string root){
        var lines=new List<string>();
        foreach(var f in Walk(root))lines.Add(Hash(f)+" "+f.Substring(root.Length+1));
        File.WriteAllLines(Path.Combine(root,Index),lines);
    }
    // Only enumerate paths physically under this root; never use a manifest path as a deletion target.
    static List<string> Owned(string root,bool strict){
        CheckRoot(root);
        var idx=Path.Combine(root,Index);
        var files=new List<string>(Walk(root));
        var entries=new HashSet<string>(File.ReadAllLines(idx));
        var owned=new List<string>();
        foreach(string f in files){
            if(f==idx)continue;
            if(entries.Contains(Hash(f)+" "+f.Substring(root.Length+1)))owned.Add(f);
            else if(strict)throw new IOException("请先移出新增或修改过的文件："+Path.GetFileName(f));
        }
        if(!owned.Contains(Path.Combine(root,"Uninstall.exe")))throw new IOException("卸载程序校验失败。");
        owned.Add(idx);return owned;
    }
    static void RemoveFiles(string root,List<string> files){
        foreach(var f in files){
            File.Delete(f);
            for(var p=Directory.GetParent(f);p!=null&&p.FullName!=root;p=p.Parent){
                if(!Directory.Exists(p.FullName)||Directory.GetFileSystemEntries(p.FullName).Length>0)break;
                Directory.Delete(p.FullName,false);
            }
        }
        if(Directory.GetFileSystemEntries(root).Length==0)Directory.Delete(root,false);
    }
    internal static void Discard(string stage){RemoveFiles(stage,Owned(stage,true));}
    internal static void Swap(string target,string stage,bool fail){
        if(Installed!=target)throw new IOException("未找到当前安装记录。");
        if(Sandbox==null)using(var k=Registry.CurrentUser.OpenSubKey(Key)){
            if(new Version((string)k.GetValue("DisplayVersion"))>new Version(VersionText))
                throw new IOException("不能覆盖较新的版本。");
        }
        var files=Owned(target,true);
        string old=target+".old-"+Guid.NewGuid().ToString("N").Substring(0,8);
        Directory.Move(target,old);
        try{
            Directory.Move(stage,target);
            if(fail)throw new IOException("rollback test");
            Register(target);
        }catch{
            if(Directory.Exists(target))Directory.Move(target,stage);
            Directory.Move(old,target);throw;
        }
        try{RemoveFiles(old,files.ConvertAll(f=>old+f.Substring(target.Length)));}catch(IOException){}catch(UnauthorizedAccessException){}
    }
    internal static void Uninstall(string root){
        if(Installed!=root)throw new IOException("未找到当前安装记录。");
        var files=Owned(root,false);
        var exe=Path.Combine(root,"Aincrad.exe");
        if(File.Exists(exe))using(File.Open(exe,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){}
        foreach(var folder in new[]{Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.Startup}){
            string dir=Sandbox==null?Environment.GetFolderPath(folder):Path.Combine(Sandbox,folder==Environment.SpecialFolder.Startup?"Startup":"Desktop");
            string link=Path.Combine(dir,Link);
            if(!File.Exists(link))continue;
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            if(String.Equals(shell.CreateShortcut(link).TargetPath,exe,StringComparison.OrdinalIgnoreCase))File.Delete(link);
        }
        RemoveFiles(root,files);
        if(Sandbox==null)Registry.CurrentUser.DeleteSubKey(Key,false);else File.Delete(Fake);
    }
#if UNINSTALL
    [STAThread] static int Main(string[] args){
        try{
            string root=Installed;
            if(root==null)return 1;
            var self=Path.Combine(root,"Uninstall.exe");
            if(args.Length==0){
                if(!String.Equals(Application.ExecutablePath,self,StringComparison.OrdinalIgnoreCase))return 2;
                var tmp=Path.Combine(Path.GetTempPath(),"Aincrad-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(self,tmp);
                Process.Start(new ProcessStartInfo(tmp,Process.GetCurrentProcess().Id.ToString()){WorkingDirectory=Path.GetTempPath(),UseShellExecute=false});
                return 0;
            }
            if(Application.ExecutablePath==self||Hash(Application.ExecutablePath)!=Hash(self))return 2;
            if(MessageBox.Show("请先从托盘退出 Aincrad。卸载程序和快捷方式？\n项目、会话、成员、模型配置和记忆将保留。","卸载 Aincrad",MessageBoxButtons.YesNo)!=DialogResult.Yes)return 0;
            try{if(!Process.GetProcessById(Int32.Parse(args[0])).WaitForExit(15000))return 3;}catch(ArgumentException){}
            Uninstall(root);MessageBox.Show("卸载完成，工作区已保留。","Aincrad");return 0;
        }catch(Exception e){MessageBox.Show("卸载失败，请退出程序后重试。\n"+e.Message,"Aincrad");return 1;}
    }
#endif
}
