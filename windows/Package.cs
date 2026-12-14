using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Windows.Forms;

[assembly: AssemblyTitle("奇境随查 · Midway Pocket")]
[assembly: AssemblyProduct("Midway Pocket")]
[assembly: AssemblyDescription("Dota 2 迷乱奇境离线手册")]
[assembly: AssemblyVersion("1.1.0.0")]
[assembly: AssemblyFileVersion("1.1.0.0")]

static class Package {
    // All requests are answered from the embedded archive or rejected by the host.
    public const string Origin="https://midway.invalid/";
    public static string Folder,LoaderFolder;
    static ZipArchive bundle;

    [STAThread] static int Main(string[] args){
        bool test=args.Length==1 && args[0]=="--smoke";
        Folder=test?Path.Combine(Environment.CurrentDirectory,".work","test-profile"):
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MidwayGuide");
        LoaderFolder=Path.Combine(Folder,"sdk","1.0.2903.40-x64");
        try{
            Directory.CreateDirectory(LoaderFolder);
            using(var resource=Assembly.GetExecutingAssembly().GetManifestResourceStream("Midway.zip"))
            using(bundle=new ZipArchive(resource,ZipArchiveMode.Read)){
                foreach(string name in new[]{"LICENSE.txt","NOTICE.txt","WebView2Loader.dll",
                        "Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.WinForms.dll"})
                    Cache(name);
                AppDomain.CurrentDomain.AssemblyResolve+=ResolveSdk;
                Launch(test);
            }
            return 0;
        }catch(Exception e){
            if(test)File.WriteAllText(".work/smoke.txt",e.ToString());
            else MessageBox.Show("无法启动奇境随查，请检查本地缓存目录及 WebView2 运行时。\n"+e.Message,"奇境随查");
            return 1;
        }
    }
    // Register dependency resolution before the JIT loads the WebView2 form.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Launch(bool test){ Guide.Run(test); }
    static Assembly ResolveSdk(object sender,ResolveEventArgs e){
        string name=new AssemblyName(e.Name).Name;
        if(name!="Microsoft.Web.WebView2.Core" && name!="Microsoft.Web.WebView2.WinForms")return null;
        return Assembly.LoadFrom(Path.Combine(LoaderFolder,name+".dll"));
    }
    static byte[] Read(ZipArchiveEntry entry){
        using(var input=entry.Open())
        using(var output=new MemoryStream((int)entry.Length)){
            input.CopyTo(output);
            return output.ToArray();
        }
    }
    static bool Matches(string path,byte[] data){
        var info=new FileInfo(path);
        if(!info.Exists||info.Length!=data.Length)return false;
        var old=File.ReadAllBytes(path);
        for(int i=0;i<data.Length;i++)if(old[i]!=data[i])return false;
        return true;
    }
    static void Cache(string name){
        string path=Path.Combine(LoaderFolder,name);
        byte[] data=Read(bundle.GetEntry(name));
        if(Matches(path,data))return;
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
            File.WriteAllBytes(temp,data);
            if(File.Exists(path))File.Replace(temp,path,null);
            else File.Move(temp,path);
        }catch(IOException){
            if(!Matches(path,data))throw;
        }finally{if(File.Exists(temp))File.Delete(temp);}
    }
    public static Stream OpenPageResource(string uri,out string mime){
        mime=null;
        if(!uri.StartsWith(Origin,StringComparison.Ordinal))return null;
        string key=uri.Substring(Origin.Length);
        var entry=bundle.GetEntry("app/"+key);
        if(entry==null)return null;
        switch(Path.GetExtension(key)){
            case ".html": mime="text/html; charset=utf-8";break;
            case ".css": mime="text/css; charset=utf-8";break;
            case ".js": mime="text/javascript; charset=utf-8";break;
            case ".webp": mime="image/webp";break;
            default:return null;
        }
        return new MemoryStream(Read(entry),false);
    }
}
