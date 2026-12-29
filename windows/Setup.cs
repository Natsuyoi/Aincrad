using System;
using System.IO;
using System.IO.Compression;
using System.Drawing;
using System.Windows.Forms;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Collections.Generic;
using System.ComponentModel;
using System.Text.RegularExpressions;
using System.Runtime.InteropServices;

class Setup : Form {
    const string NameDir="Aincrad Community", Link=Maintenance.Link;
    const long Required=364991885;
    static string DefaultPath { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs",NameDir); } }
    static readonly Color Ink=Color.FromArgb(31,34,59), Muted=Color.FromArgb(92,99,121), Purple=Color.FromArgb(91,69,203);
    readonly TextBox location=new TextBox();
    readonly CheckBox desktop=new CheckBox(), startup=new CheckBox(), launch=new CheckBox();
    readonly ProgressBar bar=new ProgressBar();
    readonly Label message=new Label();
    readonly Button browse=new Button(), reset=new Button(), next=new Button(), cancel=new Button();
    readonly BackgroundWorker job=new BackgroundWorker();
    readonly Panel options=new Panel();
    bool finished, busy;
    string installed;
    string testRoot;
    float scale;
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    int U(int x){return (int)Math.Round(scale*x);}
    T Place<T>(Control parent,T item,int x,int y,int w,int h) where T:Control {
        item.SetBounds(U(x),U(y),U(w),U(h));parent.Controls.Add(item);return item;
    }
    Font Face(float size,bool bold){return new Font("Microsoft YaHei UI",size,bold?FontStyle.Bold:FontStyle.Regular);}
    Label Caption(Control p,string t,int x,int y,int w,int h,float fs,bool bold,Color color){
        var a=Place(p,new Label(),x,y,w,h);a.Text=t;a.Font=Face(fs,bold);a.ForeColor=color;
        a.TextAlign=ContentAlignment.MiddleLeft;a.AutoEllipsis=true;a.BackColor=Color.Transparent;return a;
    }
    void ActionButton(Control p,Button b,string text,int x,int y,int width,bool primary){
        Place(p,b,x,y,width,38);b.Text=text;b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=primary?0:1;
        b.FlatAppearance.BorderColor=Color.FromArgb(213,216,229);b.BackColor=primary?Purple:Color.White;
        b.ForeColor=primary?Color.White:Ink;b.Cursor=Cursors.Hand;
    }
    void Option(CheckBox b,string text,int x,int y,int w,bool value){
        Place(options,b,x,y,w,30);b.Text="  "+text;b.Checked=value;
    }
    Setup(){
        AutoScaleMode=AutoScaleMode.None;
        using(var g=Graphics.FromHwnd(IntPtr.Zero))scale=g.DpiX/96f;
        Font=Face(10,false);Text="Aincrad 安装向导";BackColor=Color.White;ForeColor=Ink;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
        ClientSize=new Size(U(640),U(474));
        var head=Place(this,new Panel(),0,0,640,104);head.BackColor=Color.FromArgb(244,243,253);
        var logo=Place(head,new PictureBox(),28,22,60,60);logo.SizeMode=PictureBoxSizeMode.Zoom;
        using(var icon=new Icon(Icon,new Size(64,64)))logo.Image=icon.ToBitmap();
        var title=Caption(head,"安装 Aincrad",104,13,445,44,18,true,Ink);
        Caption(head,"多智能体协作工作台    /    社区版 1.0.12    ·    Windows x64",106,56,507,29,9.5f,false,Muted);
        Place(this,options,0,104,640,234);
        Caption(options,"安装位置",28,15,220,34,11,true,Ink);
        Place(options,reset,493,16,118,30);reset.Text="恢复默认路径";reset.FlatStyle=FlatStyle.Flat;
        reset.FlatAppearance.BorderSize=0;reset.ForeColor=Purple;reset.Cursor=Cursors.Hand;
        var border=Place(options,new Panel(),30,55,472,38);border.BackColor=Color.FromArgb(216,219,231);
        var box=Place(border,new Panel(),1,1,470,36);box.BackColor=Color.White;
        location.BorderStyle=BorderStyle.None;location.AutoSize=false;location.AccessibleName="安装位置";
        Place(box,location,9,7,452,24);location.ForeColor=Ink;
        location.Enter+=delegate{border.BackColor=Purple;};location.Leave+=delegate{border.BackColor=Color.FromArgb(216,219,231);};
        ActionButton(options,browse,"浏览…",514,55,96,false);
        Caption(options,"可输入完整路径或浏览文件夹。请选择空目录或新目录，不会覆盖旧版本。",29,98,585,29,9,false,Muted);
        Caption(options,"安装选项",28,136,240,32,11,true,Ink);
        Option(desktop,"创建桌面快捷方式",31,173,203,true);
        Option(startup,"登录 Windows 后静默启动到系统托盘",245,173,376,false);
        Place(this,message,29,331,584,44);message.TextAlign=ContentAlignment.MiddleLeft;message.Font=Face(9,false);
        Place(this,bar,30,379,580,6);bar.Visible=false;
        var bottom=Place(this,new Panel(),0,399,640,75);bottom.BackColor=Color.FromArgb(248,249,252);
        ActionButton(bottom,cancel,"取消",367,18,95,false);ActionButton(bottom,next,"开始安装",476,18,134,true);
        Caption(bottom,"仅为当前 Windows 用户安装",29,18,318,38,9,false,Muted);
        AcceptButton=next;CancelButton=cancel;
        cancel.Click+=delegate{Close();};FormClosing+=delegate(object s,FormClosingEventArgs e){if(busy)e.Cancel=true;};
        reset.Click+=delegate{location.Text=DefaultPath;};
        browse.Click+=delegate{
            using(var b=new FolderBrowserDialog()){
                b.Description="选择安装目录。选中非空文件夹时，将自动建议独立的 Aincrad 子目录。";
                b.ShowNewFolderButton=true;
                if(Directory.Exists(location.Text))b.SelectedPath=location.Text;
                if(b.ShowDialog(this)==DialogResult.OK){
                    try{location.Text=Suggest(b.SelectedPath);}
                    catch(Exception ex){Notice(ex.Message,true);}
                }
            }
        };
        location.TextChanged+=delegate{CheckPath();};location.Text=DefaultPath;
        next.Click+=delegate{
            if(finished){
                if(launch.Checked)try{Process.Start(Path.Combine(installed,"Aincrad.exe"));}catch(Exception ex){Notice(ex.Message,true);return;}
                Close();return;
            }
            if(!CheckPath())return;
            installed=Path.GetFullPath(location.Text.Trim().Trim('"').TrimEnd('\\','/'));
            bool desk=desktop.Checked,boot=startup.Checked;
            busy=true;options.Enabled=cancel.Enabled=next.Enabled=false;
            bar.Value=0;bar.Visible=true;title.Text="正在安装 Aincrad";Notice("正在校验安装包…",false);
            job.DoWork+=DoInstall;
            if(!(System.Threading.SynchronizationContext.Current is WindowsFormsSynchronizationContext))
                System.Threading.SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
            job.RunWorkerAsync(new Plan(installed,desk,boot,testRoot));
        };
        job.WorkerReportsProgress=true;
        job.ProgressChanged+=delegate(object s,ProgressChangedEventArgs e){
            bar.Value=e.ProgressPercentage;Notice("正在安装应用文件    "+bar.Value+"%",false);
        };
        job.RunWorkerCompleted+=delegate(object s,RunWorkerCompletedEventArgs e){
            job.DoWork-=DoInstall;busy=false;next.Enabled=true;
            if(e.Error!=null){
                options.Enabled=cancel.Enabled=true;bar.Visible=false;title.Text="安装 Aincrad";
                Notice("安装未完成："+e.Error.Message,true);return;
            }
            finished=true;title.Text="安装完成";bar.Value=100;bar.Visible=false;
            options.Controls.Clear();options.Enabled=true;
            Caption(options,"Aincrad 已安装到",29,25,560,40,12,true,Ink);
            var path=Place(options,new TextBox(),31,72,574,70);path.Multiline=true;path.ReadOnly=true;path.BorderStyle=BorderStyle.None;
            path.BackColor=Color.White;path.Text=installed;path.ForeColor=Muted;
            Option(launch,"完成后打开 Aincrad",31,160,490,true);
            Notice(startup.Checked?"下次登录时将静默启动，双击托盘图标可打开工作台。":"未启用登录自启。",false);
            cancel.Visible=false;next.Text="完成";next.Focus();
        };
    }
    void DoInstall(object s,DoWorkEventArgs e){Install((Plan)e.Argument,delegate(int n){job.ReportProgress(n);});}
    void Notice(string text,bool error){message.Text=text;message.ForeColor=error?Color.Firebrick:Muted;}
    bool CheckPath(){
        try{
            string target=ValidateTarget(location.Text);
            var drive=new DriveInfo(Path.GetPathRoot(target));
            Notice("需要约 "+Math.Ceiling(Required/1048576.0)+" MB    ·    "+drive.Name+" 可用 "+(drive.AvailableFreeSpace/1073741824.0).ToString("0.0")+" GB",false);
            next.Enabled=true;return true;
        }catch(Exception ex){Notice(ex.Message,true);next.Enabled=false;return false;}
    }
    static string Suggest(string folder){
        return Path.GetPathRoot(folder)==folder||Directory.GetFileSystemEntries(folder).Length!=0?Path.Combine(folder,NameDir):folder;
    }
    static string ValidateTarget(string input,bool staging=false){
        var t=input.Trim().Trim('"').Replace('/','\\').TrimEnd('\\');
        if(!Regex.IsMatch(t,@"^[a-zA-Z]:\\")||t.Length>(staging?165:150))throw new IOException(@"请输入本地磁盘上的完整目录，例如 D:\Apps\Aincrad，最长 150 个字符。");
        foreach(string n in t.Substring(3).Split('\\'))
            if(n.Length==0||n.EndsWith(".")||n.EndsWith(" ")||n.IndexOfAny(Path.GetInvalidFileNameChars())>=0||
              Regex.IsMatch(n,@"^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)",RegexOptions.IgnoreCase))
                throw new IOException("路径含有无效的文件夹名称。");
        string target=Path.GetFullPath(t);
        string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"Aincrad-Community-111");
        if((target+"\\").StartsWith(profile+"\\",StringComparison.OrdinalIgnoreCase))throw new IOException("请勿安装到工作区目录。");
        var drive=new DriveInfo(Path.GetPathRoot(target));
        if(!drive.IsReady||drive.DriveType==DriveType.Network)throw new IOException("请选择可用的本地磁盘。");
        if(drive.AvailableFreeSpace<Required+16777216)throw new IOException("可用空间不足，请更换磁盘。");
        for(var p=new DirectoryInfo(target);p!=null;p=p.Parent){
            if(File.Exists(p.FullName))throw new IOException("路径与已有文件重名。");
            if(p.Exists&&(p.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException("请选择实际目录，不使用链接目录。");
        }
        if(Directory.Exists(target)&&Directory.GetFileSystemEntries(target).Length!=0)throw new IOException("目录不为空，请选择新目录或空文件夹。");
        return target;
    }
    class Plan {
        public string target,desk,boot;
        public Plan(string t,bool desktop,bool startup,string test){
            target=t;
            if(desktop)desk=Path.Combine(test==null?Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory):Path.Combine(test,"Desktop"),Link);
            if(startup)boot=Path.Combine(test==null?Environment.GetFolderPath(Environment.SpecialFolder.Startup):Path.Combine(test,"Startup"),Link);
        }
    }
    static void Shortcut(string link,string exe,bool silent,List<string> created){
        if(link==null)return;
        Directory.CreateDirectory(Path.GetDirectoryName(link));
        var tmp=Path.Combine(Path.GetDirectoryName(link),Guid.NewGuid().ToString("N")+".lnk");
        try{
            dynamic sh=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            dynamic a=sh.CreateShortcut(tmp);
            a.TargetPath=exe;a.WorkingDirectory=Path.GetDirectoryName(exe);a.Arguments=silent?"--silent":"";
            a.IconLocation=Path.Combine(a.WorkingDirectory,@"resources\app\desktop\Aincrad.ico")+",0";a.Save();
            dynamic check=sh.CreateShortcut(tmp);
            if(check.TargetPath!=exe||check.Arguments!=(silent?"--silent":""))throw new IOException("快捷方式校验失败。");
            File.Move(tmp,link);created.Add(link);
        }finally{if(File.Exists(tmp))File.Delete(tmp);}
    }
    static void Install(Plan plan,Action<int> progress,bool staging=false){
        string target=ValidateTarget(plan.target,staging);
        if(File.Exists(plan.desk)||File.Exists(plan.boot))throw new IOException("快捷方式已存在，请取消对应选项或先移走旧快捷方式。");
        byte[] payload;
        using(var stream=File.OpenRead(Application.ExecutablePath)){
            stream.Seek(-8,SeekOrigin.End);long size=new BinaryReader(stream).ReadInt64();
            if(size<1||size>512000000||size>stream.Length-8)throw new IOException("安装包不完整。");
            stream.Seek(-size-8,SeekOrigin.End);payload=new BinaryReader(stream).ReadBytes((int)size);
        }
        using(var sha=SHA256.Create())if(BitConverter.ToString(sha.ComputeHash(payload)).Replace("-","")!="PAYLOAD_SHA256")throw new IOException("安装包校验失败。");
        var created=new List<string>();var dirs=new List<string>();
        try{
            using(var zip=new ZipArchive(new MemoryStream(payload),ZipArchiveMode.Read)){
                long total=0,done=0;
                foreach(var e in zip.Entries)total+=e.Length;
                int last=-1;
                foreach(var e in zip.Entries){
                    string path=Path.GetFullPath(Path.Combine(target,e.FullName));
                    if(!path.StartsWith(target+"\\",StringComparison.OrdinalIgnoreCase)||path.Length>=260)throw new IOException("安装路径过长或无效。");
                    var parent=new DirectoryInfo(Path.GetDirectoryName(path));
                    var pending=new Stack<string>();
                    for(var q=parent;q!=null&&!q.Exists;q=q.Parent)pending.Push(q.FullName);
                    while(pending.Count>0){var n=pending.Pop();Directory.CreateDirectory(n);dirs.Add(n);}
                    using(var input=e.Open())using(var output=new FileStream(path,FileMode.CreateNew)){
                        created.Add(path);byte[] buf=new byte[81920];int size;
                        while((size=input.Read(buf,0,buf.Length))>0){
                            output.Write(buf,0,size);done+=size;int pct=(int)(done*98/total);
                            if(pct>last){last=pct;progress(pct);}
                        }
                    }
                }
            }
            string exe=Path.Combine(target,"Aincrad.exe");
            if(!File.Exists(exe))throw new IOException("缺少程序文件。");
            Maintenance.Record(target);
            created.Add(Path.Combine(target,"Aincrad.files"));
            Shortcut(plan.desk,exe,false,created);Shortcut(plan.boot,exe,true,created);
            if(!staging)Maintenance.Register(target);
            progress(100);
        }catch{
            created.Reverse();dirs.Reverse();
            foreach(var n in created)try{File.Delete(n);}catch{}
            foreach(var n in dirs)try{Directory.Delete(n,false);}catch{}
            throw;
        }
    }
    static void Upgrade(string target,bool fail){
        Maintenance.CheckRoot(target);
        string stage=target+".new-"+Guid.NewGuid().ToString("N").Substring(0,8);
        if(Directory.Exists(stage))throw new IOException("暂存目录已存在。");
        Install(new Plan(stage,false,false,Maintenance.Sandbox),p=>{},true);
        try{Maintenance.Swap(target,stage,fail);}
        catch{Maintenance.Discard(stage);throw;}
    }
    static int Update(int pid){
        var target=Maintenance.Installed;
        try{
            if(pid>0)try{if(!Process.GetProcessById(pid).WaitForExit(30000))throw new IOException("请退出 Aincrad 后重试。");}catch(ArgumentException){}
            if(target==null||!Directory.Exists(target))throw new IOException("未找到安装目录。");
            Upgrade(target,false);
            Process.Start(Path.Combine(target,"Aincrad.exe"));return 0;
        }catch(Exception e){MessageBox.Show("升级未完成："+e.Message,"Aincrad");return 1;}
    }
    void TestShow(){
        StartPosition=FormStartPosition.Manual;Location=new Point(-10000,-10000);
        ShowInTaskbar=false;Show();Application.DoEvents();Refresh();
    }
    void SavePreview(string file){
        Application.DoEvents();Refresh();
        using(var bmp=new Bitmap(Width,Height)){
            DrawToBitmap(bmp,new Rectangle(0,0,Width,Height));
            bmp.Save(file,System.Drawing.Imaging.ImageFormat.Png);
        }
    }
    [STAThread] static int Main(string[] args){
        SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        if(args.Length==2&&args[0]=="--upgrade")return Update(Int32.Parse(args[1]));
        if(args.Length==0&&Directory.Exists(Maintenance.Installed)){
            if(MessageBox.Show("请先退出 Aincrad。是否更新或修复当前安装？\n"+Maintenance.Installed+"\n保留工作区和快捷方式。","Aincrad",MessageBoxButtons.YesNo)==DialogResult.Yes)return Update(0);
            return 0;
        }
        if(args.Length==0){Application.Run(new Setup());return 0;}
        if(args.Length!=2)return 2;
        string root=Path.GetFullPath(args[1]);
        if(Directory.Exists(root)||File.Exists(root))return 4;
        if(args[0]!="--verify"&&args[0]!="--custom"&&args[0]!="--preview")return 2;
        try{
            Maintenance.Sandbox=root;Directory.CreateDirectory(root);
            if(args[0]=="--preview"){
                using(var form=new Setup()){
                    form.TestShow();
                    form.location.Text=Path.Combine(Path.GetPathRoot(root),"Apps","AI 工具",NameDir);
                    form.browse.Focus();form.SavePreview(Path.Combine(root,"preview.png"));
                }
                return 0;
            }
            bool custom=args[0]=="--custom";
            string target=custom?Path.Combine(root,"应用 软件","我的工作台"):Path.Combine(root,NameDir);
            if(custom)Directory.CreateDirectory(target);
            using(var form=new Setup()){
                form.testRoot=root;form.TestShow();
                if(!form.desktop.Checked||form.startup.Checked)throw new Exception("default selection");
                form.location.Text=target;
                if(!form.CheckPath())throw new Exception(form.message.Text);
                form.reset.PerformClick();
                if(form.location.Text!=DefaultPath)throw new Exception("reset");
                if(Suggest(root)!=Path.Combine(root,NameDir)&&custom)throw new Exception("browse");
                foreach(var invalid in new string[]{"relative",Path.GetPathRoot(root),Path.Combine(root,"..","bad"),Path.Combine(root,"CON"),Path.Combine(root,"a?b")}){
                    form.location.Text=invalid;if(form.CheckPath())throw new Exception("invalid path accepted");
                }
                form.location.Text=target;
                form.desktop.Checked=!custom;form.startup.Checked=!custom;
                form.next.PerformClick();
                while(form.busy){Application.DoEvents();System.Threading.Thread.Sleep(12);}
                if(!form.finished||form.bar.Value!=100)throw new Exception("wizard: "+form.message.Text);
                if(!form.launch.Enabled||!form.launch.Checked)throw new Exception("launch option disabled");
                form.SavePreview(Path.Combine(root,"complete.png"));form.launch.Checked=false;
                if(form.CheckPath())throw new Exception("occupied path accepted");
            }
            if(!custom){
                if(Maintenance.Installed!=target)throw new Exception("registration");
                var reg=File.ReadAllText(Path.Combine(root,"uninstall-entry.txt"));
                if(!reg.Contains(Maintenance.Quote(Path.Combine(target,"Uninstall.exe"))))throw new Exception("command");
                var app=Path.Combine(target,"Aincrad.exe");
                var marker=Path.Combine(target,"NOTICE.txt");
                File.AppendAllText(marker,"test-prior");
                File.Delete(Path.Combine(target,"Aincrad.files"));Maintenance.Record(target);
                try{Upgrade(target,true);throw new Exception("no failure");}
                catch(IOException e){if(e.Message!="rollback test")throw;}
                if(!File.ReadAllText(marker).EndsWith("test-prior"))throw new Exception("rollback");
                Upgrade(target,false);
                if(!File.Exists(app)||File.ReadAllText(marker).EndsWith("test-prior"))throw new Exception("upgrade");
                File.WriteAllText(Path.Combine(target,"personal.txt"),"keep");
                Maintenance.Uninstall(target);
                if(File.Exists(app)||Maintenance.Installed!=null||!File.Exists(Path.Combine(target,"personal.txt"))||
                   Directory.GetFiles(root,"*.lnk",SearchOption.AllDirectories).Length!=0)throw new Exception("uninstall");
            }
            return 0;
        }catch(Exception e){File.WriteAllText(Path.Combine(root,"error.txt"),e.ToString());return 1;}
    }
}
