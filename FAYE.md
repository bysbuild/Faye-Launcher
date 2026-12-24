# Faye Launcher · ColorOS 17 全界面版 · Windows x64 便携版

**2026 年 12 月 23–24 日修改** · GPL-3.0-only · 独立、非官方桌面分支 · 不附带担保

以 [Axolotl Launcher v1.11.6](https://github.com/Axolotl-Launcher/Axolotl/tree/v1.11.6) 为基准，保留上游许可、署名与历史 README。程序的版本字段继承 1.11.6。项目标识为 `local.faye.launcher`。文件变更逐项列在 [FAYE-CHANGES.txt](FAYE-CHANGES.txt)。

| 源码 | 提交 |
| --- | --- |
| Axolotl Launcher | `896117e2e92e22a807bd809aa15a8e2e14c5ae7e` |
| [xpple/cubiomes](https://github.com/xpple/cubiomes) | `a49d5bc5b709e6e28b5a74daddb3efb382fba7bb` |
| [Blockbench 皮肤编辑器](https://github.com/Axolotl-Launcher/blockbench-skin-standalone) | `0c9ec5bcedd30e4f4ed3e1e5b0b1786848b80a8e` |

完整源码包已展开上述两个子模块。在 [Faye 公开仓库](https://github.com/bysbuild/Faye-Launcher) 浏览时，请先按 [准备说明](https://github.com/bysbuild/Faye-Launcher/blob/main/SOURCE.md) 还原完整源码，再执行下文的构建步骤。初始输入文件 `Axolotl_Launcher_1.11.6_x64_modern-setup.exe` 的 SHA-256 为 `8C261E66722A1CBB5C451BD100839FF285504B19AD80AB2DD869244F9EE65064`，与[上游发行版](https://github.com/Axolotl-Launcher/Axolotl/releases/tag/v1.11.6)记录一致。Faye 由本源码编译。原安装程序不参与构建。

## 本次修改

- 桌面品牌、图标、标题、应用标识和内部链接使用 Faye。保留原作者和贡献者声明，关闭上游自动更新和 Axolotl 使用统计，默认关闭 Discord 活动状态。
- 新增 ColorOS 17 风格首页、悬浮导航、启动卡、游戏切换、快捷搜索、账号及工具面板、时间与外观选项。启动检查从实例与系统读取 Java 和内存信息。默认简体中文。
- 本次全界面版替换了旧的左侧常驻导航与右侧账号栏。顶栏分区、账号弹层、搜索与窗口控件可随宽度调整。内页共享壁纸取色背景、圆角分组、强调色和浅色、深色及 OLED 模式。
- 重排游戏库的首次使用和继续游戏区域、实例详情与文件工作区、发现与筛选、资源详情、衣橱、联机和工具入口。设置按任务分组，提供快捷搜索与独立的详情内容区。统一下载、导入、新建、提示及弹窗。第三方工具保留自己的操作界面，内嵌皮肤编辑器离线时不再请求动态资讯。
- 对应改动主要在 `apps/app-frontend/src/App.vue`、`components/ui/AppTitlebar.vue`、`components/faye`、各页面与共享组件、`packages/ui` 和 `scripts/axolotl/sync-blockbench-skin-editor.mjs`。前端相对路径以 `apps/app-frontend/src` 为起点。
- 实例管理按当前语言显示游玩时间。升级方案缺失或失效时，等待路由回到可用步骤后再显示对应控件，避免在页面切换期间读取空方案。保留从下载记录查看进度和结果的路径。
- 发现页按资源类型与实例保留当前会话的搜索内容。资源包默认跟随启动页的完整实例，手动改选、安装清单以及明确指定的目标优先。未指定资源包版本时由安装器匹配游戏版本。
- 发现页把筛选资料与首屏结果分开加载。Modrinth 的无筛选热门整合包、资源包优先走轻量搜索。会话内复用近期查询和筛选项，匹配的首屏本地缓存可先展示再刷新。手动刷新绕过近期结果。
- 默认先列出可下载文件。保留版本说明、截图与作者信息，依照启动目标筛选文件，同一版本号下的不同发布项分别显示。只有安装计划能确认来源、实例、文件、完整性和兼容性，且没有依赖、冲突、覆盖或授权提示的单项安装才直接排队。其他项目保留依赖与变更确认步骤。
- 安装时优先复用已校验的本地对象。对 Modrinth 官方公开下载提供大小和 SHA-512 的资源包、光影包，若本地对象未命中，按原始 ZIP 文件名在已登记的实例中查找。支持 PCL 版本隔离和共用的游戏目录。复制到独立暂存文件后核对大小与来源提供的全部摘要，再交给原安装流程。只读候选文件，不建立跨实例硬链接。受限文件仍遵守平台和作者设置。
- 这个思路参考了 [PCL 下载前检查本地副本的行为](https://github.com/Meloong-Git/PCL/blob/7076393d4d9b1181e6f0fc17b53dd076d308192d/Plain%20Craft%20Launcher%202/Modules/Base/ModNet.vb#L1434-L1557)。Faye 使用自己的 Rust 安装流程和实例记录，未复制 PCL 下载代码。每个安装方案共用一次目录查询，最多检查 128 条已登记记录。查找超时或校验失败时，可以继续联网下载。
- 公开下载按资源大小和可用并发调度分段。下载单个带 SHA-512 的 Modrinth 官方文件时，将重叠请求限制在不超过 512 KiB 的尾段。较长分段在停滞后从已确认的位置恢复，回退到单连接时仍校验完整性。下载面板在总量和速度可用时显示完成比例及剩余时间。
- 调整切换游戏、文件多选、分类排除、存档编辑和设置控件的辅助功能名称。滑块保留窄轨道，扩大可拖动区域。日历的每个日期网格共用一个提示框，避免键盘切换日期时多个提示重叠。
- 地图缺少 CurseForge 密钥时保留全部分类和返回路径，提供官方搜索、申请与本地导入入口。旧的受限下载推测选项不再生效。请勿使用其他应用的密钥。访问与分发受 [CurseForge API 条款](https://support.curseforge.com/support/solutions/articles/9000207405-curse-forge-3rd-party-api-terms-and-conditions) 和作者设置约束。
- 依据 [CurseForge 的文件下载认证说明](https://blog.curseforge.com/introducing-api-key-authentication-for-curseforge-file-downloads/)，官方 Edge 文件下载在发起首个 HTTPS 请求时才读取并附加密钥。该下载密钥不写入链接或断点记录，不随跳转传给其他主机。认证返回 401 时停止该文件的下载并提示检查设置。密钥需获平台授权，不包含在本仓库和便携程序中。
- 内置公共资源简介翻译默认打开。关闭开关后保留用户选择。第三方翻译可能处理公开项目标识或简介文本，超时或失败时保留原文。自配服务需自行配置，可在「设置 → 语言与翻译」管理。
- 新增设备代码登录快捷入口、等待提示、超时重试和取消保护。设备代码仅在本人发起的微软官方流程使用。启动器无法加速微软服务端或本地网络。
- 种子地图测试在 WebGL 绘制后读取画布，验证从线框切到方块再返回时视角不变。该调整只涉及自动测试的取样时机。
- 首页可手动关联现有 `.minecraft`。先检查目录与版本清单，确认后交由上游同步逻辑处理。关联实例引用原文件。修改其模组或设置会影响共用此目录的启动器。
- 用单个 EXE 分发。启动时检查同级 `FayeData` 可写，配置、WebView 数据、HTTP 缓存和官方壁纸缓存使用便携目录。内嵌皮肤编辑器和种子地图本机组件，后者按需写入本地缓存。启动器需要系统 WebView2。
- 五款壁纸使用 [Minecraft 官方壁纸库](https://www.minecraft.net/en-us/collectibles) 的桌面文件。按选择获取，检查格式、长度和 SHA-256，缓存原图。下载使用独立的读取超时与总时限。程序和源码中未打包这五张壁纸。无网络或校验失败时提供缓存、渐变背景或重试入口。
- 桌面代码主要位于 `apps/app-frontend/src/components/faye`、`apps/app/src/faye.rs`、`apps/app/src/portable.rs`、`apps/app/build.rs` 和 `packages/app-lib`。图标源文件在 `apps/app-frontend/src/assets/faye/mark.svg`。

## 构建

建议将整个源码包解压到短的本地英文路径，例如 `D:\src\Faye-Source`。在该目录打开 64 位 PowerShell 7.2 或更高版本。安装依赖及首次构建需要联网。无需另行获取子模块或运行上游安装器。

本次构建所用环境如下，精确依赖见 `Cargo.lock`、`pnpm-lock.yaml`、Blockbench 的 `package-lock.json` 和仓库内 Gradle Wrapper。

- Windows x64，Visual Studio Build Tools 2022 的 C++ 桌面工具与 Windows SDK，CMake 3.31.6，Git。
- Rust 1.95.0，主机 `x86_64-pc-windows-msvc`，MinGW-w64 的 64 位 GCC 16.2 用于 cubiomes。避免将 MinGW 的链接器放在 MSVC 之前。
- Node.js 24.22.3、npm 11.6.2、pnpm 10.33.2。需能在 PowerShell 运行 `npm.cmd` 和 `pnpm.cmd`。
- JDK 21 运行 Gradle，JDK 17 编译 Java 辅助程序。路径参数指向包含 `bin` 的 JDK 根目录。

按本机位置调整路径。`-CheckOnly` 检查工具和关键文件。去掉该参数会构建，可以在第二条命令后加 `-Test` 运行类型检查、前端测试和桌面 Rust 测试。

```powershell
$tools = @{
    Jdk21 = 'C:\jdk21'
    Jdk17 = 'C:\jdk17'
    CubiomesCC = 'C:\mingw64\bin\gcc.exe'
    Jobs = 8
}
& .\scripts\faye\build-portable.ps1 @tools -CheckOnly
& .\scripts\faye\build-portable.ps1 @tools
```

脚本安装锁定依赖，按 SVG 生成品牌图标，执行 Gradle 构建，构建并同步 Blockbench 皮肤编辑器，最后编译 Vue 前端和 Tauri 主程序。Cargo 在它自己的输出目录中也会运行 Gradle。若机器上的 Gradle 未识别 JDK 17，可在自己的 `GRADLE_USER_HOME/gradle.properties` 配置 `org.gradle.java.installations.paths=C:/jdk17,C:/jdk21`，保留原有其他配置。

关键构建环境由脚本在本进程内设置并恢复。`AXOLOTL_SKIP_BLOCKBENCH_BUILD=1` 仅用于跳过 Cargo 阶段的重复构建。`AXOLOTL_DATA_DIR_SUFFIX=faye` 隔离分支，`CARGO_PROFILE_RELEASE_DEBUG=false` 关闭发行版调试信息。`AXOLOTL_CUBIOMES_CC` 指向传入的 GCC。内存紧张时可将 `Jobs` 调小。

发行版明确指定 `--target x86_64-pc-windows-msvc`，设置 `RUSTFLAGS=-C target-feature=+crt-static -C link-args=/STACK:16777220`。这样可以把 MSVC 运行库静态链接到应用，同时保留上游栈大小。脚本会在进程内清除外部预生成资源路径和冲突的 Rust 参数，结束后恢复原环境。

实际二进制为 `target/x86_64-pc-windows-msvc/release/theseus_gui.exe`，脚本会另存为 `target/faye-日期时间/Faye Launcher.exe` 并显示 SHA-256。若指定 `CARGO_TARGET_DIR`，产物根目录随之变化。生成的 Windows 文件未签名。不同工具版本、构建路径和时间可能改变哈希。无需运行 `tauri build` 或生成安装包。

## 离线自检

需要诊断时，在 EXE 所在目录打开 PowerShell，使用下列命令。普通用户直接双击即可。自检不打开界面，不登录，不请求网络，不初始化游戏库。它会检查同级数据目录的可写性，并在其中展开和校验内置的地图组件。

```powershell
$process = Start-Process -FilePath '.\Faye Launcher.exe' -ArgumentList '--faye-check' -WindowStyle Hidden -PassThru -Wait
$process.ExitCode
```

| 返回值 | 含义 |
| --- | --- |
| 0 | 已通过便携目录、WebView2 版本查询、皮肤编辑器入口与压缩包解码、原生地图组件载入检查 |
| 10 | 同级 FayeData 写入失败，或有同名文件。请保留原文件，将 EXE 移到新的可写文件夹 |
| 11 | 系统 WebView2 运行时不可用 |
| 12 | 内嵌皮肤编辑器资源无法读取 |
| 13 | 本地地图动态库写入、验证或载入失败 |

自检只覆盖这些本机组件，不能验证账号授权、游戏服务、具体模组兼容性或实际游戏帧率。

## 随包提供的依赖资料

[Faye-Dependencies.txt](third-party/licenses/Faye-Dependencies.txt) 根据此版本 Windows x64 的 Cargo 常规依赖树、前端生产依赖树、Java 辅助程序与子模块整理。可按组件名或文本编号检索。部分包只在清单中标注许可，部分间接依赖只用于构建。清单不替代对单个项目的权利核实。

| 组件 | 提供的文件与来源 |
| --- | --- |
| Blockbench 皮肤编辑器 | `third-party/blockbench` 中保留完整子模块及 [GPL 许可](https://github.com/Axolotl-Launcher/blockbench-skin-standalone/blob/0c9ec5bcedd30e4f4ed3e1e5b0b1786848b80a8e/LICENSE.MD)（本地 `third-party/blockbench/LICENSE.MD`）。该分支的包清单声明 GPL-3.0-or-later |
| cubiomes | [完整子模块](https://github.com/xpple/cubiomes/tree/a49d5bc5b709e6e28b5a74daddb3efb382fba7bb) 和 [MIT 许可](https://github.com/xpple/cubiomes/blob/a49d5bc5b709e6e28b5a74daddb3efb382fba7bb/LICENSE)（本地 `apps/app/vendor/cubiomes/LICENSE`） |
| authlib-injector 1.2.8 | `third-party/sources/authlib-injector-1.2.8-source.zip`，含许可、例外条款和构建脚本。上游 [v1.2.8](https://github.com/yushijinhun/authlib-injector/tree/v1.2.8) 与 JAR 清单所记的 Git 提交均为 `5437f5b465ee3f5be0a1e5e1ae3c50978114f6fb` |
| zhconv 0.4.1 | [原始源码包](https://crates.io/crates/zhconv/0.4.1)（本地 `third-party/sources/zhconv-0.4.1.crate`），格式为 tar.gz，SHA-256 与 Cargo.lock 相同。发布清单声明 GPL-2.0-or-later |

Gradle 构建时取得未修改的 authlib-injector 第 56 号发行 JAR，SHA-256 为 `9c7f4343e6c82034958ffb48c14a2cb0c85928be7283103ce17da00c6d5a7b10`。其授权为 AGPL-3.0-or-later 并带 [AUTHLIB-INJECTOR 特例](https://github.com/yushijinhun/authlib-injector/blob/v1.2.8/COPYING.md)。该例外涵盖不链接的原样打包和以 Java Agent 加载的情形。对应源码及依赖原文已另附。脚本仍按上游的锁定版本取得依赖，首次构建需要联网。

## 条款与署名

- 桌面代码遵循 [GNU GPL v3 only](apps/app/LICENSE)。保留 Rinth, Inc. 和 Modrinth 贡献者版权，以及 Axolotl 修改版权 © 2026 Garbage Human Studio，开发者 Mystic Stars。Faye 修改 © 2026 Faye Launcher contributors。
- 请阅读 [根目录声明](COPYING.md)、[桌面端](apps/app/COPYING.md)、[前端](apps/app-frontend/COPYING.md)、[后端](packages/app-lib/COPYING.md)、[UI 库](packages/ui/COPYING.md) 和 [第三方许可](third-party/licenses)。其余包按各自授权。应用的“关于 Faye Launcher”保留署名和可离线阅读的许可文本。
- 转交桌面二进制时需依 GPL 第 4 至 6 条保留声明、修改及日期，向接收方提供同版对应源码和构建脚本。可在同一下载位置同时提供本包。若再修改程序，须同步更新源码。第三方商标、服务、图像和数据的使用范围需另核实。
- 尤其留意 [PCL 有限分发许可](https://github.com/Meloong-Git/PCL/blob/fd7b722346523d9574678a8a4a02928d31cd1e0c/LICENCE) 所涉 WikiEntries.txt 及 MC 百科贡献、原项目获得的 LogShare 授权范围、LobeHub 社区许可、MinecraftSearch 图标和 Minecraft 游戏素材。上游说明不能自动证明这些权利可转授给其他发行方。公开发布前应逐项确认或替换相关内容。
- Faye 与 Mojang、Microsoft、Rinth、Axolotl 和 OPPO 无隶属关系或官方背书。Minecraft 壁纸按官方页面的个人非商业用途条件使用。源码许可不授予任何品牌的商标权。
