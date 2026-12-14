$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$dest="dist\奇境随查.exe"
New-Item -ItemType Directory -Force dist,build,.work | Out-Null
if (!(Test-Path .work\webview.zip)){
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg" -OutFile .work\webview.zip
}
if ((Get-FileHash .work\webview.zip).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'){throw "Unexpected WebView2 package"}
if (!(Test-Path .work\wv\lib\net462)) {Expand-Archive .work\webview.zip .work\wv -Force}
$lib=".work\wv\lib\net462"
$core="Microsoft.Web.WebView2.Core.dll"
$forms="Microsoft.Web.WebView2.WinForms.dll"
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream=[IO.File]::Create((Join-Path $PWD 'build\Midway.zip'))
try {
    $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in @("$lib\$core","$lib\$forms",'.work\wv\runtimes\win-x64\native\WebView2Loader.dll','.work\wv\LICENSE.txt','.work\wv\NOTICE.txt')){
            $f=Get-Item -LiteralPath $file
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$f.FullName,$f.Name) | Out-Null
        }
        $root=(Get-Item app).FullName
        foreach ($f in Get-ChildItem app -Recurse -File) {
            $key='app/'+$f.FullName.Substring($root.Length+1).Replace('\','/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$f.FullName,$key) | Out-Null
        }
    } finally {$zip.Dispose()}
} finally {$stream.Dispose()}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32icon:windows\mark.ico /out:$dest /resource:build\Midway.zip,Midway.zip /reference:$lib\$core /reference:$lib\$forms /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.dll windows\Package.cs windows\Guide.cs
if ($LASTEXITCODE -ne 0) {throw 'C# compilation failed'}
Compress-Archive -LiteralPath $dest -DestinationPath dist\Midway-Windows-x64.zip -Force
Get-Item -LiteralPath $dest | Select-Object FullName,Length
