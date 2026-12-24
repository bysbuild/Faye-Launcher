# Reviewing and building Faye Launcher

[中文构建说明](#准备可构建源码) · [Acknowledgements](README.md#版权与来源) · [GPL-3.0-only](LICENSE)

The default branch contains the Faye source layer for Axolotl Launcher v1.11.6. It can be reviewed without installing the launcher. Full source files in the overlay keep their normal paths. The remaining edits are text diffs against the exact upstream commit. This layout avoids republishing the unmodified monorepo, private configuration or third-party art in a second repository.

## Review paths

| Area | Files |
| --- | --- |
| Home, navigation, accessibility and layout | [Faye components](apps/app-frontend/src/components/faye), [title bar](apps/app-frontend/src/components/ui/AppTitlebar.vue), [app shell](apps/app-frontend/src/App.vue) |
| Search and target selection | [Browse.vue](apps/app-frontend/src/pages/Browse.vue), [discovery state](apps/app-frontend/src/components/faye/discovery.ts), [selection provider](apps/app-frontend/src/providers/content-selection.ts) |
| CurseForge access | [setup and official links](apps/app-frontend/src/components/faye/curseforge.ts), [maps when access is unavailable](apps/app-frontend/src/components/faye/FayeMapHub.vue), [settings](apps/app-frontend/src/components/ui/settings/ResourceManagementSettings.vue) |
| File selection and queued installs | [File list](apps/app-frontend/src/components/faye/FayeProjectFiles.vue), [single-file checks](apps/app-frontend/src/components/faye/quickFile.ts), [review and cancellation](apps/app-frontend/src/components/ui/ResourceOperationPreviewModal.vue), [installation](packages/app-lib/src/resources/execution.rs) |
| Official downloads | [CurseForge file verification](packages/app-lib/src/api/curseforge/verify/download.rs), [request headers and redirect handling](packages/app-lib/src/util/download/native_request.rs), [CurseForge CDN documentation](https://blog.curseforge.com/introducing-api-key-authentication-for-curseforge-file-downloads/) |
| Content distribution | [Faye edits](upstream.patch) to the backend include disabling the inherited restriction-bypass setting. See also the [pinned upstream resource code](https://github.com/Axolotl-Launcher/Axolotl/tree/896117e2e92e22a807bd809aa15a8e2e14c5ae7e/packages/app-lib/src/resources). |
| Portable desktop application | [native logic](apps/app/src/faye.rs), [data location](apps/app/src/portable.rs), [build script](scripts/faye/build-portable.ps1) |
| Change log and attribution | [all changes](FAYE-CHANGES.txt), [original Axolotl notices](apps/app/COPYING.md), [third-party texts](third-party/licenses) |

The GitHub review tree includes **142** full overlay files, **123** file edits in [upstream.patch](upstream.patch) and a script for restoring the original README and two supplemental dependency source archives. [overlay.json](overlay.json) names the files copied verbatim. [source-sha256.json](source-sha256.json) records the expected file hashes. No user accounts, tokens, save files, game installer, screenshots from personal sessions or official wallpapers belong in these branches.

## 准备可构建源码

需要 Git、Python 3.10 或更新版本与网络。建议使用较短的目录。以下命令在仓库根目录执行。`prepare.py` 只接受仓库以外的**新目录**，可用 `--verify` 只读验证已经准备好的目录。

```powershell
python prepare.py ..\Faye-Source
python prepare.py ..\Faye-Source --verify
Set-Location ..\Faye-Source
```

脚本取回固定提交，应用本仓库提供的修改，并校验 6,903 个文件。源码中含上游内容。第三方资源的再分发范围须按各自条款确认。后续请在已还原的目录阅读 [FAYE.md](FAYE.md)，其子模块和依赖源码相对链接指向还原后的完整目录。准备脚本不运行编译器、不登录游戏，也不写入现有游戏目录。

- 代码基准为 [Axolotl v1.11.6](https://github.com/Axolotl-Launcher/Axolotl/tree/896117e2e92e22a807bd809aa15a8e2e14c5ae7e)。种子地图用 [xpple/cubiomes](https://github.com/xpple/cubiomes/tree/a49d5bc5b709e6e28b5a74daddb3efb382fba7bb)，编辑器用 [Blockbench 独立分支](https://github.com/Axolotl-Launcher/blockbench-skin-standalone/tree/0c9ec5bcedd30e4f4ed3e1e5b0b1786848b80a8e)。均按提交哈希锁定。
- `third-party/sources` 中附带 [authlib-injector 源码](https://github.com/yushijinhun/authlib-injector/tree/5437f5b465ee3f5be0a1e5e1ae3c50978114f6fb) 和 [zhconv 0.4.1 源码](https://crates.io/crates/zhconv/0.4.1)。两者供许可证核对，不是编译输入。前者使用 Git for Windows 的 `git archive` 生成，其他 Git 版本的 ZIP 压缩结果可能不同。只审阅或构建程序时可用 `--no-archives`，其余 6,901 个文件仍需通过完整校验。分发时须另行确保完整对应源码和第三方授权义务。
- 离线准备时可给 `--cache` 传入目录。该目录下的 `axolotl`、`cubiomes`、`blockbench`、`authlib` 须分别为拥有上述提交的本地 Git 仓库，另放入 `zhconv-0.4.1.crate`。本地准备源码不等于首次离线编译，工具链和依赖仍需自行备齐。

## Service access and privacy

The launcher is independent of CurseForge. Using the API requires approval and the applicable permissions. Respect the [API terms](https://support.curseforge.com/support/solutions/articles/9000207405-curse-forge-3rd-party-api-terms-and-conditions) and each author's distribution decisions. The settings interface can check an authorized key locally from the user's application. Access and approval are not implied by this repository. Do not paste credentials, device codes, per-user configuration, unredacted crash logs or the portable data directory into issues or commits.
