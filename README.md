<!-- SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors -->
<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Faye Launcher

**Windows x64 便携启动器 · Minecraft Java 版 · GPL-3.0-only**

Faye 是基于 [美西螈启动器 Axolotl Launcher v1.11.6](https://github.com/Axolotl-Launcher/Axolotl/tree/v1.11.6) 的独立、非官方修改版。美西螈启动器源自 Modrinth App。Faye 聚焦多整合包之间的切换、资源安装前的核对，以及中文界面下的日常操作。

[项目介绍](https://bysbuild.github.io/Faye-Launcher/) · [公开源码](https://github.com/bysbuild/Faye-Launcher) · [构建与依赖](FAYE.md) · [逐文件变更](FAYE-CHANGES.txt) · [许可全文](LICENSE)

## 开始使用

- **启动与管理**　桌面采用受 ColorOS 17 启发的布局。首页可切换游戏、检查 Java 与内存。游戏库、资源发现、衣橱、联机、工具与设置使用统一导航。
- **发现与安装**　按资源类型记住本次会话中的搜索词。资源包默认跟随启动页选中的游戏，仍可手动改选。点开资源先看文件列表，按当前版本筛选。可直接排队安装兼容的单文件。遇到依赖、覆盖或其他需要确认的变更，先显示安装计划。
- **复用已有文件**　安装 Modrinth 的公开资源包和光影包时，启动器会在本地缓存和已关联的游戏目录中查找同一文件。若文件大小和完整性校验均通过，就能省去重复下载。每个实例保留独立文件。
- **中文与登录**　内置公共资源简介翻译可在设置里关闭。微软登录提供浏览器与设备代码入口，慢速连接下可取消或重试。切勿把一次性登录代码交给他人。
- **便携启动**　构建后将 `Faye Launcher.exe` 放入可写文件夹，双击运行。系统需 WebView2，启动器在同级 `FayeData` 保存本地数据。请勿把该目录传到公开仓库。关联现有游戏时会共用原文件，修改前建议备份。

## 源码与构建

[公开仓库的准备说明](https://github.com/bysbuild/Faye-Launcher/blob/main/SOURCE.md) 介绍如何以固定版本的美西螈源码还原构建目录。公开仓库展示 Faye 新增的源码和对上游文件的修改。没有在仓库里重新分发原启动器的受限素材、私有服务配置、游戏内容或用户数据。

在公开仓库根目录使用 Python 3.10+ 和 Git 运行下列命令。若已有展开的完整对应源码包，可直接从 [FAYE.md](FAYE.md) 的构建步骤开始。

```powershell
python prepare.py ..\Faye-Source
Set-Location ..\Faye-Source
```

在 Windows x64 准备好 Rust、MSVC、Node.js、pnpm、JDK 和 MinGW 后，按 [构建说明](FAYE.md) 运行 `scripts/faye/build-portable.ps1`。本仓库仅发布审阅与构建用源码。源码公开不代表已取得第三方服务授权。

## 版权与来源

| 层次 | 权利人、版本与许可 |
| --- | --- |
| Modrinth App | 原始作品版权归 **Rinth, Inc. 和 Modrinth 原贡献者**。保留原文中的 SPDX 声明。 |
| 美西螈启动器 Axolotl Launcher | 修改版权 **Copyright © 2026 Garbage Human Studio**，由 **Mystic Stars** 开发。源码中保留 **2026 Axolotl Team** 署名。基准为 [v1.11.6 的提交 `896117e`](https://github.com/Axolotl-Launcher/Axolotl/commit/896117e2e92e22a807bd809aa15a8e2e14c5ae7e)。 |
| Faye Launcher | **Copyright © 2026 Faye Launcher contributors**，只涉及本分支的修改。2026 年 12 月 23–24 日修改桌面品牌、便携构建、导航、交互、资源工作流、翻译与登录等，详见 [变更清单](FAYE-CHANGES.txt)。 |

桌面程序及本分支对其所作修改采用 **GNU General Public License, version 3 only**。本软件按现状提供，不附带任何担保。再分发时须保留版权、许可和修改日期等声明。转交二进制文件时还需依 GPL 第 6 条向接收者提供该版本的完整对应源码及构建脚本。第三方组件按各自许可处理。

- 上游原文见 [README](https://github.com/Axolotl-Launcher/Axolotl/blob/v1.11.6/README.md)、[根目录声明](COPYING.md)、[桌面端](apps/app/COPYING.md)、[前端](apps/app-frontend/COPYING.md)、[后端](packages/app-lib/COPYING.md) 和 [UI 库](packages/ui/COPYING.md)。完整工作树保留上游 `README.Axolotl.md`。
- 上游含 [cubiomes](https://github.com/xpple/cubiomes)（Cubitect，MIT）、[Blockbench 分支](https://github.com/Axolotl-Launcher/blockbench-skin-standalone)、Deepslate、authlib-injector、zhconv 等组件。版本、例外条款及构建依赖见 [FAYE.md](FAYE.md)。
- 上游引用 PCL 的 `WikiEntries.txt` 和 MC 百科贡献资料，涉及 [PCL 有限分发许可](https://github.com/Meloong-Git/PCL/blob/fd7b722346523d9574678a8a4a02928d31cd1e0c/LICENCE)。LogShare 日志查看器与 LogAgent 的许可范围不同。另须留意 LobeHub、MinecraftSearch、游戏素材等权利。不得将上游的单独授权视为本项目已获转授权。
- Faye 与 Axolotl、Rinth、Mojang、Microsoft、OPPO、Overwolf、CurseForge 无隶属或官方背书关系。产品名用于说明来源和兼容性。许可不授予其他品牌的商标权。Minecraft 官方壁纸只按[官方页面](https://www.minecraft.net/en-us/collectibles)的个人使用条件获取，未附在公开仓库内。

## For reviewers

Faye Launcher is an independent, Windows x64 desktop launcher for Minecraft Java Edition. It is derived from **Axolotl Launcher v1.11.6**, a modified version of Modrinth App. Original work remains copyright Rinth, Inc. and the original contributors. **Axolotl modifications are Copyright © 2026 Garbage Human Studio and were developed by Mystic Stars.** Faye modifications dated 23–24 December 2026 are © 2026 Faye Launcher contributors. The desktop code is distributed under GPL-3.0-only, without warranty. Separate rights apply to third-party components and branding.

The file browser lists the target game, release, filename and size. Simple, compatible installs go to the native queue after a direct user action. Dependencies and replacements require review. Files follow the source platform’s permissions. For public Modrinth resource and shader packs, the installer can copy an existing ZIP from another registered instance. It verifies the private staging copy against the expected size, SHA-512 and all other supplied hashes before installation.

The intended CurseForge integration lets players search for projects, check compatibility, and install permitted files into a selected local instance. It requires authorized access. Authors' distribution choices must be respected. Restricted downloads are directed to the official site. Faye uses a sensitive request header for authenticated downloads from the official CurseForge Edge file endpoint. It does not forward that header on redirects. No API key is distributed here. This project is unofficial and has no endorsement from the named platforms.
