param([string]$Sdk="D:\Android\sdk",[string]$Java="D:\Java",[string]$Tools="28.0.3",[int]$Api=28)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$env:JAVA_HOME=$Java
$env:Path="$Java\bin;"+$env:Path
$bt="$Sdk\build-tools\$Tools"
$jar="$Sdk\platforms\android-$Api\android.jar"
function Invoke-BuildTool($Program) {
    & $Program @args
    if ($LASTEXITCODE -ne 0) { throw "$Program failed ($LASTEXITCODE)" }
}
$folder="build\android-"+[Guid]::NewGuid().ToString("N").Substring(0,8)
New-Item -ItemType Directory -Force $folder,"$folder\classes",dist,.work | Out-Null
Invoke-BuildTool "$bt\aapt.exe" package -f -M android\AndroidManifest.xml -S android\res -A app -I $jar -F "$folder\unsigned.apk"
Invoke-BuildTool "$Java\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -classpath $jar -d "$folder\classes" android\Main.java
Invoke-BuildTool "$Java\bin\jar.exe" cf "$folder\main.jar" -C "$folder\classes" .
Invoke-BuildTool "$Java\bin\java.exe" -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output $folder "$folder\main.jar"
Push-Location $folder
try {Invoke-BuildTool "$bt\aapt.exe" add unsigned.apk classes.dex} finally {Pop-Location}
Invoke-BuildTool "$bt\zipalign.exe" -f 4 "$folder\unsigned.apk" "$folder\aligned.apk"
$key=".work\local-test.jks"
if (!(Test-Path $key)) {
    Invoke-BuildTool "$Java\bin\keytool.exe" -genkeypair -keystore $key -storepass android -keypass android -alias local -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Midway local test"
}
$apk="dist\Midway-Android.apk"
Invoke-BuildTool "$Java\bin\java.exe" -jar "$bt\lib\apksigner.jar" sign --ks $key --ks-pass pass:android --out $apk "$folder\aligned.apk"
Invoke-BuildTool "$Java\bin\java.exe" -jar "$bt\lib\apksigner.jar" verify --verbose $apk
Invoke-BuildTool "$bt\aapt.exe" dump permissions $apk

