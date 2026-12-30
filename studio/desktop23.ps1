$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$q=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine()))|ConvertFrom-Json
function Reply($value){ConvertTo-Json -InputObject $value -Compress -Depth 6;exit 0}
Add-Type @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class AppWindow23 {
 delegate bool Visitor(IntPtr window, IntPtr context);
 [DllImport("user32.dll")] static extern bool EnumWindows(Visitor visitor,IntPtr context);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
 [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr window,out int pid);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window,StringBuilder title,int len);
 public int Id;
 public string Title;
 public string Hwnd;
 public static List<AppWindow23> List() {
  var result=new List<AppWindow23>();
  EnumWindows(delegate(IntPtr h,IntPtr unused){
   if(!IsWindowVisible(h))return true;
   var b=new StringBuilder(2048);
   int id;
   if(GetWindowText(h,b,b.Capacity)>0 && GetWindowThreadProcessId(h,out id)!=0)
    result.Add(new AppWindow23 {Id=id,Title=b.ToString(),Hwnd=h.ToInt64().ToString()});
   return true;
  },IntPtr.Zero);
  return result;
 }
}
"@
if($q.op -eq 'list'){
 $items=@(foreach($entry in [AppWindow23]::List()){
  try{
   $p=Get-Process -Id $entry.Id -ErrorAction Stop
   if($p.ProcessName -notmatch '^(LockApp|CredentialUIBroker|consent|LogonUI)$'){
    [pscustomobject]@{pid23=$p.Id;hwnd=$entry.Hwnd;since=$p.StartTime.ToFileTimeUtc().ToString();name=$p.ProcessName;title=$entry.Title}
   }
  }catch{}
 })
 Reply $items
}
$w=$q.window
$proc=Get-Process -Id $w.pid23
if($proc.StartTime.ToFileTimeUtc().ToString() -ne $w.since -or $proc.ProcessName -ne $w.name){throw 'changed'}
if(!$q.fixture -and !([AppWindow23]::List()|Where-Object {$_.Id -eq $proc.Id -and $_.Hwnd -ceq $w.hwnd -and $_.Title -ceq $w.title})){throw 'changed'}
$root=[Windows.Automation.AutomationElement]::FromHandle([IntPtr][long]$w.hwnd)
if($root.Current.ProcessId -ne $proc.Id){throw 'mismatch'}
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class StandardEdit {
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder b,int n);
 [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetStyle(IntPtr h,int id);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr h,int m,IntPtr w,IntPtr l,int flags,int t,out IntPtr res);
 static IntPtr Call(IntPtr h,int m,int w,IntPtr l){
  IntPtr r;
  if(SendMessageTimeout(h,m,(IntPtr)w,l,2,900,out r)==IntPtr.Zero)throw new Exception("timeout");
  return r;
 }
 [DllImport("user32.dll")] static extern bool IsChild(IntPtr parent, IntPtr child);
 [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h,out int pid);
 public static string Button(IntPtr root,IntPtr h,int pid) {
  var b=new StringBuilder(80);
  int current;
  if(!IsChild(root,h)||!IsWindowEnabled(h)||!IsWindowVisible(h)||GetWindowThreadProcessId(h,out current)==0||current!=pid||GetClassName(h,b,80)!=6||b.ToString()!="Button")return "";
  switch(GetStyle(h,-16)&15){
   case 0:case 1:return "invoke";
   case 3:return "toggle";
   default:return "";
  }
 }
 public static string State(IntPtr h) {return ((int)Call(h,0xf0,0,IntPtr.Zero)).ToString();}
 public static void Click(IntPtr root,IntPtr h,int pid,string action,string state) {
  if(Button(root,h,pid)!=action || (action=="toggle" && State(h)!=state))throw new Exception("stale");
  Call(h,0xf5,0,IntPtr.Zero);
 }
 public static bool Empty(IntPtr h){
  var b=new StringBuilder(96);
  return h!=IntPtr.Zero && GetClassName(h,b,96)==4 && b.ToString()=="Edit" && (GetStyle(h,-16)&0x820)==0 && Call(h,0xd2,0,IntPtr.Zero)==IntPtr.Zero && Call(h,14,0,IntPtr.Zero)==IntPtr.Zero;
 }
 public static bool Write(IntPtr h,string text){
  if(!Empty(h))return false;
  IntPtr p=Marshal.StringToHGlobalUni(text);
  try{if(Call(h,12,0,p)==IntPtr.Zero)return false;}finally{Marshal.FreeHGlobal(p);}
  p=Marshal.AllocHGlobal(8194);
  try{int n=(int)Call(h,13,4097,p);return n==text.Length && Marshal.PtrToStringUni(p,n)==text;}finally{Marshal.FreeHGlobal(p);}
 }
}
"@
$walker=[Windows.Automation.TreeWalker]::ControlViewWalker
$todo=New-Object Collections.Queue
$todo.Enqueue($root)
$items=@()
$seen=0
while($todo.Count -gt 0 -and $seen++ -lt 360){
 $el=$todo.Dequeue()
 $c=$el.Current
 if($c.IsPassword -or $c.ProcessId -ne $proc.Id){continue}
 $kid=$walker.GetFirstChild($el)
 while($kid -and $todo.Count -lt 360){$todo.Enqueue($kid);$kid=$walker.GetNextSibling($kid)}
 if(!$c.IsEnabled -or (!$q.fixture -and $c.IsOffscreen)){continue}
 $kind=$c.ControlType.ProgrammaticName
 $native=$false
 $hw=[IntPtr]$c.NativeWindowHandle
 $parent=[IntPtr][long]$w.hwnd
 $button=if($kind -eq 'ControlType.Pane' -and $c.Name){[StandardEdit]::Button($parent,$hw,$proc.Id)}else{''}
 $pat=$null
 if($kind -eq 'ControlType.Edit' -and $el.TryGetCurrentPattern([Windows.Automation.ValuePattern]::Pattern,[ref]$pat) -and !$pat.Current.IsReadOnly -and !$pat.Current.Value){$op='fill'}
 elseif($kind -eq 'ControlType.Pane' -and [StandardEdit]::Empty([IntPtr]$c.NativeWindowHandle)){$op='fill';$native=$true}
 elseif($button){$op=$button}
 elseif($kind -eq 'ControlType.Button' -and $c.Name -and $el.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern,[ref]$pat)){$op='invoke'}
 elseif($kind -eq 'ControlType.CheckBox' -and $c.Name -and $el.TryGetCurrentPattern([Windows.Automation.TogglePattern]::Pattern,[ref]$pat)){$op='toggle'}
 else{continue}
 $item=[pscustomobject]@{key=($el.GetRuntimeId() -join '.');label=$c.Name;op=$op;aid=$c.AutomationId;state=$(if($button -eq 'toggle'){[StandardEdit]::State($hw)}elseif($op -eq 'toggle'){$pat.Current.ToggleState.ToString()}else{''})}
 if($q.op -eq 'inspect'){$items+=$item;continue}
 $a=$q.action
 if($item.key -cne $a.key -or $op -ne $a.op -or $item.label -cne $a.label -or $item.aid -cne $a.aid -or $item.state -ne $a.state){continue}
 if($button){
  [StandardEdit]::Click($parent,$hw,$proc.Id,$button,$item.state)
  if($button -eq 'invoke'){Reply 'submitted'}
  Start-Sleep -Milliseconds 180
  if([StandardEdit]::Button($parent,$hw,$proc.Id) -ne 'toggle' -or [StandardEdit]::State($hw) -eq $item.state){throw 'readback'}
  Reply 'verified'
 }
 switch($op){
  fill {if($native){if([StandardEdit]::Write([IntPtr]$c.NativeWindowHandle,$q.text)){Reply 'verified'};throw 'readback'};if(!$q.text -or $pat.Current.Value){throw 'changed'};$pat.SetValue([string]$q.text);if($pat.Current.Value -cne $q.text){throw 'readback'};Reply 'verified'}
  invoke {$pat.Invoke();Reply 'submitted'}
  toggle {$pat.Toggle();Start-Sleep -Milliseconds 180;if($pat.Current.ToggleState.ToString() -eq $item.state){throw 'readback'};Reply 'verified'}
 }
}
if($q.op -eq 'inspect'){Reply $items}
throw 'stale'
