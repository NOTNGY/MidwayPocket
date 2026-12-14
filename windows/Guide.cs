using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Guide : Form {
    const int HotMessage=0x312, NoRepeat=0x4000, Extended=-20, Transparent=0x20, Layered=0x80000;
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h,int id,int mods,int key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
    [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h,int index,int bits);
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h,int msg,IntPtr w,IntPtr l);
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,int f);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr c);
    delegate IntPtr MouseProc(int code,IntPtr msg,IntPtr data);
    [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int id,MouseProc proc,IntPtr mod,int thread);
    [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr hook,int code,IntPtr msg,IntPtr data);
    [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string name);

    readonly string folder=Package.Folder;
    const string entry=Package.Origin+"index.html";
    readonly WebView2 browser=new WebView2();
    readonly MouseProc proc;
    readonly Stopwatch watch=Stopwatch.StartNew();
    readonly Timer restore=new Timer{Interval=65};
    readonly Timer safety=new Timer{Interval=4000};
    IntPtr hook,prior;
    int mods=3,key=71,opacity=92,hotId=0;
    bool pinned,locked,passing,ready,returnToGame,testing;
    Rectangle before,overlayBounds;
    FormWindowState oldState;
    string settings {get{return Path.Combine(folder,"preferences.txt");}}
    string heroFile {get{return Path.Combine(folder,"heroes.json");}}
    void HeroFile(string raw){
        try{
            if(raw==null){
                var f=new FileInfo(heroFile);
                Post("progress|"+(f.Exists&&f.Length<=1024?File.ReadAllText(heroFile):"{}"));
            }else if(raw.Length<=1024&&System.Text.Encoding.UTF8.GetByteCount(raw)<=1024){
                string tmp=heroFile+"."+Process.GetCurrentProcess().Id+".tmp";
                File.WriteAllText(tmp,raw,new System.Text.UTF8Encoding(false));
                if(File.Exists(heroFile))File.Replace(tmp,heroFile,null);
                else File.Move(tmp,heroFile);
            }
        }catch(IOException){Notify("英雄记录读写失败，请检查本地目录");}
        catch(UnauthorizedAccessException){Notify("英雄记录目录不可写");}
    }
    string hotText {get{return hotId==0?"未注册":((mods&2)!=0?"Ctrl + ":"")+((mods&1)!=0?"Alt + ":"")+((mods&4)!=0?"Shift + ":"")+(key>=48&&key<=57?((char)key).ToString():((Keys)key).ToString());}}
    public Guide(bool smoke) {
        testing=smoke;
        Directory.CreateDirectory(folder);
        Text="奇境随查 · Midway Pocket";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(238,242,241);
        MinimumSize=new Size(450,420);
        StartPosition=FormStartPosition.CenterScreen;
        Size=new Size(Math.Min(1180,Screen.PrimaryScreen.WorkingArea.Width-40),Math.Min(840,Screen.PrimaryScreen.WorkingArea.Height-40));
        proc=MouseEvent;
        browser.Dock=DockStyle.Fill;
        browser.DefaultBackgroundColor=BackColor;
        Controls.Add(browser);
        restore.Tick+=delegate{restore.Stop();if(!locked)Pass(false);};
        safety.Tick+=delegate{if((Control.MouseButtons&MouseButtons.Right)==0){safety.Stop();if(!locked)Pass(false);}};
        Shown+=Start;
    }
    void Save(){
        try { File.WriteAllText(settings,mods+","+key+","+opacity); }
        catch(IOException){Notify("设置保存失败，本次仍生效");}
        catch(UnauthorizedAccessException){Notify("设置目录不可写");}
    }
    bool Register(int m,int k){
        if(m<1||m>7||(m&3)==0||!((k>=48&&k<=57)||(k>=65&&k<=90)||(k>=112&&k<=135)))return false;
        if(hotId!=0&&mods==m&&key==k)return true;
        int id=hotId==1?2:1;
        if(!RegisterHotKey(Handle,id,m|NoRepeat,k))return false;
        if(hotId!=0)UnregisterHotKey(Handle,hotId);
        hotId=id;mods=m;key=k;return true;
    }
    async void Start(object sender,EventArgs args){
        try{
            if(File.Exists(settings)){
                var v=File.ReadAllText(settings).Split(',');
                int m,k,o;
                if(v.Length==3&&int.TryParse(v[0],out m)&&int.TryParse(v[1],out k)&&int.TryParse(v[2],out o)){
                    mods=m;key=k;opacity=Math.Max(35,Math.Min(100,o));
                }
            }
            Register(mods,key);
            CoreWebView2Environment.SetLoaderDllFolderPath(Package.LoaderFolder);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,"webview"));
            await browser.EnsureCoreWebView2Async(env);
            var core=browser.CoreWebView2;
            Resize+=delegate{
                if(!ready||IsDisposed)return;
                try{
                    core.MemoryUsageTargetLevel=WindowState==FormWindowState.Minimized?
                        CoreWebView2MemoryUsageTargetLevel.Low:CoreWebView2MemoryUsageTargetLevel.Normal;
                }catch(NotImplementedException){}
            };
            var s=core.Settings;
            s.AreDefaultContextMenusEnabled=false;s.AreDevToolsEnabled=false;
            s.AreBrowserAcceleratorKeysEnabled=false;s.IsSwipeNavigationEnabled=false;
            s.IsStatusBarEnabled=false;s.AreHostObjectsAllowed=false;
            s.IsPasswordAutosaveEnabled=false;s.IsGeneralAutofillEnabled=false;
            core.NavigationStarting+=(o,e)=>e.Cancel=!Same(e.Uri);
            core.NewWindowRequested+=(o,e)=>e.Handled=true;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(o,e)=>{
                string contentType;
                var stream=Package.OpenPageResource(e.Request.Uri,out contentType);
                e.Response=stream==null?env.CreateWebResourceResponse(null,403,"Offline",""):
                    env.CreateWebResourceResponse(stream,200,"OK","Content-Type: "+contentType+"\r\nCache-Control: no-store");
            };
            core.WebMessageReceived+=(o,e)=>{
                if(!Same(e.Source))return;
                string msg=e.TryGetWebMessageAsString();
                if(msg=="ready"){
                    ready=true;HeroFile(null);State();
                    if(hotId==0)Notify("快捷键冲突，请在帮助中重新设置");
                    if(testing)Smoke();
                }else if(msg.StartsWith("progress:"))HeroFile(msg.Substring(9));
                else if(msg=="pin"||msg=="exit")Toggle();
                else if(msg=="drag"&&pinned){
                    ReleaseCapture();SendMessage(Handle,0xA1,(IntPtr)2,IntPtr.Zero);
                }else if(msg=="lock"&&pinned){
                    if(hotId==0){Notify("请先设置可用的快捷键");return;}
                    Lock(true);
                }else if(msg.StartsWith("opacity:")){
                    int n;if(int.TryParse(msg.Substring(8),out n)){
                        opacity=Math.Max(35,Math.Min(100,n));if(pinned)ApplyOpacity();
                    }
                }else if(msg.StartsWith("key:")){
                    string[] x=msg.Substring(4).Split(',');int m,k;
                    if(x.Length==2&&int.TryParse(x[0],out m)&&int.TryParse(x[1],out k)&&Register(m,k)){
                        Save();Notify("已设置 "+hotText);
                    }else Notify("快捷键不可用，已保留原设置");
                    State();
                }
            };
            core.Navigate(entry);
        }catch(Exception ex){
            if(testing)File.WriteAllText(".work/smoke.txt",ex.ToString());
            else MessageBox.Show("请确认系统已安装 Microsoft Edge WebView2 运行时。\n"+ex.Message,Text);
            Close();
        }
    }
    bool Same(string uri){return String.Equals(entry,uri,StringComparison.OrdinalIgnoreCase);}
    void Post(string msg){if(ready&&!IsDisposed)browser.CoreWebView2.PostWebMessageAsString(msg);}
    void State(){Post("state|"+(pinned?"1":"0")+"|"+hotText+"|"+opacity);}
    void Notify(string msg){Post("notice|"+msg);}
    // Keep the layered style even at the top of the slider for click-through.
    void ApplyOpacity(){Opacity=Math.Min(0.999,opacity/100.0);}
    void Pass(bool value){
        if(value==passing)return;
        int style=GetWindowLong(Handle,Extended);
        SetWindowLong(Handle,Extended,value?(style|Transparent|Layered):(style&~Transparent));
        passing=value;
    }
    void Lock(bool on){
        locked=on;Pass(on);
        Notify(on?"已锁定穿透，用 "+hotText+" 解锁":"已解除锁定");
        if(on&&prior!=IntPtr.Zero&&prior!=Handle)SetForegroundWindow(prior);
    }
    // Change hit testing before Windows dispatches the original right click.
    // Never synthesize or replay a click into the game.
    IntPtr MouseEvent(int code,IntPtr msg,IntPtr data){
        if(code>=0&&pinned&&!locked)HandleRightButton(msg.ToInt32(),data);
        return CallNextHookEx(hook,code,msg,data);
    }
    void HandleRightButton(int action,IntPtr data){
            if(action==0x204){
                var p=new Point(Marshal.ReadInt32(data),Marshal.ReadInt32(data,4));
                if(GetAncestor(WindowFromPoint(p),2)==Handle){
                    restore.Stop();Pass(true);safety.Start();
                }
            }else if(action==0x205&&passing){safety.Stop();restore.Start();}
    }
    void Toggle(){
        if(locked){Lock(false);return;}
        if(!pinned){
            prior=GetForegroundWindow();
            oldState=WindowState;returnToGame=oldState==FormWindowState.Minimized||prior!=Handle;
            before=oldState==FormWindowState.Normal?Bounds:RestoreBounds;
            WindowState=FormWindowState.Normal;
            FormBorderStyle=FormBorderStyle.None;
            var area=Screen.FromPoint(Cursor.Position).WorkingArea;
            Bounds=overlayBounds.IsEmpty||!area.IntersectsWith(overlayBounds)?
                new Rectangle(area.Right-Math.Min(area.Width,560)-16,area.Top+16,Math.Min(area.Width,560),Math.Min(area.Height-32,780)):overlayBounds;
            pinned=true;TopMost=true;ApplyOpacity();Activate();
            hook=SetWindowsHookEx(14,proc,GetModuleHandle(null),0);
            if(hook==IntPtr.Zero)Notify("右键穿透不可用，仍可使用锁定穿透");
        }else{
            StopHook();overlayBounds=Bounds;
            TopMost=false;Opacity=1;pinned=false;
            FormBorderStyle=FormBorderStyle.Sizable;Bounds=before;
            WindowState=returnToGame?FormWindowState.Minimized:oldState;
            if(returnToGame&&prior!=IntPtr.Zero)SetForegroundWindow(prior);
            Save();
        }
        State();
    }
    void StopHook(){
        safety.Stop();restore.Stop();
        if(hook!=IntPtr.Zero){UnhookWindowsHookEx(hook);hook=IntPtr.Zero;}
        Pass(false);
    }
    protected override void WndProc(ref Message m){
        if(m.Msg==HotMessage&&m.WParam.ToInt32()==hotId){Toggle();return;}
        base.WndProc(ref m);
    }
    protected override void OnFormClosing(FormClosingEventArgs e){
        if(pinned&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;if(locked)Lock(false);Toggle();return;}
        StopHook();if(hotId!=0)UnregisterHotKey(Handle,hotId);Save();
        base.OnFormClosing(e);
    }
    async void Smoke(){
        try{
            string result="readyMs="+watch.ElapsedMilliseconds+" hotkey="+hotText;
            result+=" initial="+await browser.ExecuteScriptAsync("progress.list()[0]+'-'+progress.count()");
            result+=" title="+await browser.ExecuteScriptAsync("document.title");
            await browser.ExecuteScriptAsync("progress.reset();progress.visit('kez');if(!progress.done('axe'))progress.toggle('axe')");
            await Task.Delay(180);
            result+=" saved="+File.ReadAllText(heroFile);
            await browser.ExecuteScriptAsync("progress.load('{}')");
            HeroFile(null);
            await Task.Delay(100);
            result+=" loaded="+await browser.ExecuteScriptAsync("progress.list()[0]==='kez' && progress.done('axe')");
            result+=" heroes="+await browser.ExecuteScriptAsync("document.querySelectorAll('.profile').length");
            result+=" graphics="+await browser.ExecuteScriptAsync("document.styleSheets[0].cssRules.length>0 && Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)");
            long bytes=Process.GetCurrentProcess().PrivateMemorySize64;
            foreach(var info in browser.CoreWebView2.Environment.GetProcessInfos()){
                try{using(var p=Process.GetProcessById(info.ProcessId))bytes+=p.PrivateMemorySize64;}
                catch(ArgumentException){}
            }
            result+=" privateMiB="+(bytes/1048576);
            bool changed=Register(7,123);
            bool reverted=Register(3,71);
            result+=" rebind="+(changed&&reverted);
            Toggle();await Task.Delay(850);
            result+=" pinned="+TopMost+" hook="+(hook!=IntPtr.Zero)+" opacity="+Opacity;
            result+=" toolbar="+await browser.ExecuteScriptAsync("document.getElementById('floatbar').offsetHeight");
            Point center=PointToScreen(new Point(Width/2,Height/2));
            result+=" bounds="+Bounds.ToString()+" visible="+Visible;
            bool hit=GetAncestor(WindowFromPoint(center),2)==Handle;
            result+=" hit="+hit;
            if(hit){
                // Test the hit-test transition without delivering any real input.
                IntPtr xy=Marshal.AllocHGlobal(8);
                try{
                    Marshal.WriteInt32(xy,center.X);Marshal.WriteInt32(xy,4,center.Y);
                    HandleRightButton(0x204,xy);
                    result+=" rightPass="+(GetAncestor(WindowFromPoint(center),2)!=Handle);
                    HandleRightButton(0x205,xy);
                    await Task.Delay(180);
                    result+=" rightRestored="+(GetAncestor(WindowFromPoint(center),2)==Handle);
                }finally{Marshal.FreeHGlobal(xy);}
            }
            Lock(true);await Task.Delay(100);
            result+=" pass="+(hit&&GetAncestor(WindowFromPoint(center),2)!=Handle);
            Lock(false);Toggle();await Task.Delay(200);
            result+=" restored="+(!TopMost&&Opacity==1&&!pinned);
            File.WriteAllText(".work/smoke.txt",result);
        }catch(Exception ex){File.WriteAllText(".work/smoke.txt",ex.ToString());}
        finally{if(locked)Lock(false);if(pinned)Toggle();Close();}
    }
    public static void Run(bool testing){
        try{SetProcessDpiAwarenessContext((IntPtr)(-4));}catch(EntryPointNotFoundException){}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Guide(testing));
    }
}
