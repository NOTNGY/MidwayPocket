# 奇境随查 · Midway Pocket

一款面向 Dota 2「迷乱奇境」的离线玩家手册。设计与交互约定见 [DESIGN.md](DESIGN.md)。内容基于 2026-12-12 的 7.42b 资料快照，游戏更新后数值可能发生变化。

## 开始使用

- Windows 10/11 x64 请直接双击 [奇境随查.exe](dist/奇境随查.exe)。只需复制该文件。依赖系统 .NET Framework 4.6.2 或以上和 Microsoft Edge WebView2。未安装 WebView2 的电脑需要提前准备该运行时。程序未做商业代码签名。
- Windows 首次启动会在 %LOCALAPPDATA%\MidwayGuide\sdk 下缓存 WebView2 支持库和许可文件。页面、数据及图标均从 EXE 内部读取。升级时退出旧版，直接启动新 EXE 即可，英雄记录和快捷键沿用原路径。
- Android 8.0 或以上可安装 [本地测试 APK](dist/Midway-Android.apk)，建议使用近期的系统 WebView。无需网络权限。APK 使用本地测试密钥签名，更新安装需保留本机的 .work/local-test.jks，不要将密钥分发给他人。
- 直接打开 [静态入口](app/index.html) 也可浏览内容，浏览器预览版将英雄记录交给 localStorage，不提供 Windows 原生浮窗。

## 对局中怎么查

在遗物图鉴输入材料名，或用下拉框筛选英雄。指向配方、头像显示提示。单击关联项查看详情，长按约半秒转到对应图鉴或英雄。普通装备点击后在弹框里逐层查看，用「返回上层」逐级回看。英雄图鉴末尾的「限时特惠」是所有英雄共享的 27 件装备。

Windows 默认 Ctrl + Alt + G 切换置顶，右上角问号可以改键。置顶栏可拖动、调整透明度、退出置顶。交互时尝试让右键通过。锁定穿透后所有鼠标操作都交给下方窗口，先按一次快捷键解锁，再按一次退出置顶。建议无边框窗口运行游戏。独占全屏、游戏原始输入及不同权限层级可能影响置顶与右键。鼠标侧键或 Alt 加左右方向键用于前进、后退。

主页默认显示英雄图鉴。右上角月亮或太阳切换主题，默认浅色。金色细框标出推荐的纪念品、遗物和装备。点击主页图标回到未筛选的英雄列表，Windows 可后退一步，安卓清空历史。

安卓系统返回和左右滑动一次收起整组弹框，再最多两步返回来源图鉴。弹框不计入这两步。在英雄、遗物或纪念品列表连续返回两次退出，间隔为两秒。

## 英雄进度

进入英雄详情页会将该英雄移到所在分组最前，浏览弹框不会改顺序。只在英雄详情页长按「长按标记通关」约 0.6 秒，长按「已通关」取消。已通关头像置灰并排到最后，仍可点击或取消。点击「恢复默认顺序」保留通关标记。

Windows 的明文记录在 %LOCALAPPDATA%\MidwayGuide\heroes.json，Android 在应用私有 files/heroes.json。只保存游戏 ID，当前全量 714 字节。两端独立存储，不联网同步。卸载安卓应用会清除其私有记录。

## 验证与构建

在项目根目录使用 PowerShell 运行以下命令。app 目录已包含完整的离线快照，常规打包不必重新采集数据。

```powershell
node tools/check.cjs
node tools/ui.cjs
node tools/perf.cjs
.\windows\build.ps1
.\android\build.ps1 -Sdk D:\Android\sdk -Java D:\Java -Tools 28.0.3 -Api 28
```

界面测试需要 Node.js、Playwright、Edge 和 .work 目录。Windows 构建脚本在缺少依赖时下载并校验微软的 WebView2 SDK 压缩包。安卓构建脚本使用 JDK 8、aapt、d8、zipalign 和 apksigner。测试密钥只用于本地试用。运行 .\dist\奇境随查.exe --smoke 会在 .work 中独立测试，结果写入 .work/smoke.txt。

真机验收建议先在飞行模式打开应用，长按遗物下方的头像，点击装备查看多级配方，用系统返回键回到原列表。接着查看两位英雄并标记其中一位通关，关闭应用后重新启动，检查置灰和排序。最后恢复默认顺序并确认通关记录仍在。

## 数据维护

[迷乱奇境攻略全书](https://midwaymadness.org/zh) 提供商店分组及限时定向升级。[奇境构筑所](https://hsetools.cn/dota2mid) 用于核对角色、纪念品和适用关系。[社区合成表](https://github.com/MCDAW/miluan-chart) 提供游戏配方、成品池和图标。头像和部分图标来自 Steam。推荐物品写在 app/guides.js，未按胜率排序。活动素材归 Valve 等原权利人所有，公开分发前需核对使用许可。

tools/catalog.py 从 .work 下的本地参考数据快照生成 app/data.js 和 WebP 图标，要求 Python 和 Pillow。31.json、117.json 和 184.json 分别为英雄、物品和纪念品数组，chart.json 是合成表 DATA 对象，store.json 是 dota-final-items.zh.json，art 目录保留校验过的游戏图标。tools/icons.py 可获取缺少的头像和纪念品图标。脚本只在手动维护版本时使用，应用自身不包含爬取或更新逻辑。
