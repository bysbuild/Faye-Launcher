# SPDX-FileCopyrightText: 2026 Faye Launcher contributors
# SPDX-License-Identifier: GPL-3.0-only
#Requires -Version 7.2
# 2026-12-23. Build Faye Launcher for Windows x64 from a release tree, no Git metadata required.
# Example: pwsh -NoProfile -File scripts/faye/build-portable.ps1 -Jdk17 C:\jdk17 -CubiomesCC C:\mingw64\bin\gcc.exe
[CmdletBinding()]
param(
    [string]$Jdk17 = $env:JAVA17_HOME,
    [string]$Jdk21 = $env:JAVA_HOME,
    [string]$CubiomesCC = $env:AXOLOTL_CUBIOMES_CC,
    [ValidateRange(1,128)][int]$Jobs = 8,
    [switch]$CheckOnly,
    [switch]$Test
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
if ($env:OS -ne 'Windows_NT' -or -not [Environment]::Is64BitProcess) {
    throw 'Use 64-bit PowerShell on Windows x64.'
}
function Invoke-FayeBuildCommand {
    param([string]$Tool, [string[]]$Arguments)
    Write-Host "==> $Tool $($Arguments -join ' ')"
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Tool failed with exit code $LASTEXITCODE." }
}
function Resolve-FayeJdk {
    param([string]$Path, [int]$Major)
    if (-not $Path -or -not (Test-Path -LiteralPath (Join-Path $Path 'bin\javac.exe') -PathType Leaf)) {
        throw "Supply -Jdk$Major pointing to a JDK $Major folder."
    }
    if (-not (Select-String -LiteralPath (Join-Path $Path 'release') -Pattern ('^JAVA_VERSION="' + $Major + '([."]|$)') -Quiet)) {
        throw "The selected folder does not contain JDK $Major."
    }
    return (Resolve-Path -LiteralPath $Path).Path
}
$overrides = @{}
function Set-FayeBuildEnvironment {
    param([string]$Key, [AllowNull()][string]$Value)
    if (-not $overrides.ContainsKey($Key)) {
        $overrides[$Key] = [Environment]::GetEnvironmentVariable($Key, 'Process')
    }
    if ($Value -eq '') {
        # On recent .NET an empty string is a present override, even when
        # PowerShell converted a null argument. Unset optional flags entirely.
        Remove-Item -LiteralPath ("Env:\" + $Key) -ErrorAction SilentlyContinue
    } else {
        [Environment]::SetEnvironmentVariable($Key, $Value, 'Process')
    }
}
Push-Location -LiteralPath $root
try {
    $Jdk21 = Resolve-FayeJdk $Jdk21 21
    $Jdk17 = Resolve-FayeJdk $Jdk17 17
    if (-not $CubiomesCC) {
        $CubiomesCC = (Get-Command 'gcc.exe' -CommandType Application -ErrorAction Stop).Source
    }
    $CubiomesCC = (Resolve-Path -LiteralPath $CubiomesCC).Path
    if ((& $CubiomesCC -dumpmachine) -notmatch '^x86_64-w64-mingw32') {
        throw 'Supply -CubiomesCC pointing to x86_64-w64-mingw32 GCC.'
    }
    foreach ($file in @('apps/app/vendor/cubiomes/biomes.c','third-party/blockbench/package-lock.json',
                         'packages/app-lib/java/gradle/wrapper/gradle-wrapper.jar','pnpm-lock.yaml','Cargo.lock')) {
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing source file $file" }
    }
    Set-FayeBuildEnvironment 'JAVA_HOME' $Jdk21
    Set-FayeBuildEnvironment 'PATH' "$Jdk21\bin;$env:PATH"
    Set-FayeBuildEnvironment 'ORG_GRADLE_PROJECT_org.gradle.java.installations.paths' "$Jdk17,$Jdk21".Replace('\','/')
    Set-FayeBuildEnvironment 'AXOLOTL_BUILD_RESOURCES' ''
    Set-FayeBuildEnvironment 'AXOLOTL_CUBIOMES_CC' $CubiomesCC
    Set-FayeBuildEnvironment 'AXOLOTL_DATA_DIR_SUFFIX' 'faye'
    Set-FayeBuildEnvironment 'AXOLOTL_SKIP_BLOCKBENCH_BUILD' '1'
    Set-FayeBuildEnvironment 'ELECTRON_SKIP_BINARY_DOWNLOAD' '1'
    Set-FayeBuildEnvironment 'TURBO_TELEMETRY_DISABLED' '1'
    Set-FayeBuildEnvironment 'CARGO_PROFILE_RELEASE_DEBUG' 'false'
    Set-FayeBuildEnvironment 'CARGO_BUILD_JOBS' "$Jobs"
    $triple = 'x86_64-pc-windows-msvc'
    # Keep build scripts / proc macros on the host CRT. Statically link the
    # application's CRT while preserving the upstream Windows stack size.
    Set-FayeBuildEnvironment 'CARGO_ENCODED_RUSTFLAGS' ''
    Set-FayeBuildEnvironment 'RUSTFLAGS' '-C target-feature=+crt-static -C link-args=/STACK:16777220'
    if ($env:NODE_OPTIONS -notmatch 'max[-_]old[-_]space[-_]size') {
        Set-FayeBuildEnvironment 'NODE_OPTIONS' "--max-old-space-size=10000 $env:NODE_OPTIONS"
    }
    foreach ($tool in @('git','node','npm.cmd','pnpm.cmd','cmake','cargo','rustc')) {
        if (-not (Get-Command $tool -CommandType Application -ErrorAction SilentlyContinue)) { throw "Missing tool $tool" }
        Invoke-FayeBuildCommand $tool @('--version')
    }
    if (-not ((& rustc -vV) -match '^host: x86_64-pc-windows-msvc$')) {
        throw 'Select the x86_64-pc-windows-msvc Rust host.'
    }
    if ($CheckOnly) {
        Write-Host 'Tool paths and required files are present. Full build also needs MSVC, Windows SDK and dependency downloads.'
        return
    }
    Invoke-FayeBuildCommand 'pnpm.cmd' @('install','--frozen-lockfile','--filter','@modrinth/app...','--filter','@axolotl/monorepo')
    Invoke-FayeBuildCommand 'node' @('scripts/faye/brand.mjs')
    Push-Location -LiteralPath 'packages/app-lib/java'
    try {
        $paths = "$Jdk17,$Jdk21".Replace('\','/')
        Invoke-FayeBuildCommand '.\gradlew.bat' @('--no-daemon','--console=plain',"-Porg.gradle.java.installations.paths=$paths",'build')
    } finally { Pop-Location }
    Push-Location -LiteralPath 'third-party/blockbench'
    try {
        Invoke-FayeBuildCommand 'npm.cmd' @('ci','--ignore-scripts','--no-fund','--no-audit')
        Invoke-FayeBuildCommand 'npm.cmd' @('run','build-skin')
    } finally { Pop-Location }
    Invoke-FayeBuildCommand 'node' @('scripts/axolotl/sync-blockbench-skin-editor.mjs')
    Invoke-FayeBuildCommand 'pnpm.cmd' @('--filter','@modrinth/app-frontend','build')
    if ($Test) {
        Invoke-FayeBuildCommand 'pnpm.cmd' @('--filter','@modrinth/app-frontend','exec','vue-tsc','-p','tsconfig.app.json','--noEmit')
        Invoke-FayeBuildCommand 'pnpm.cmd' @('--filter','@modrinth/app-frontend','exec','vitest','run','--config','vitest.config.ts')
        Invoke-FayeBuildCommand 'cargo' @('test','--release','--locked','--target',$triple,'-p','theseus_gui','--','--test-threads','3')
    }
    # Cargo must embed this exact frontend even when no Rust sources changed.
    (Get-Item -LiteralPath 'apps/app/tauri.conf.json').LastWriteTime = Get-Date
    Invoke-FayeBuildCommand 'cargo' @('build','--release','--locked','--target',$triple,'-p','theseus_gui')
    $target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { Join-Path $root 'target' }
    $exe = Join-Path $target "$triple\release\theseus_gui.exe"
    $dist = Join-Path $target ('faye-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
    New-Item -Path $dist -ItemType Directory -ErrorAction Stop | Out-Null
    $outFile = Join-Path $dist 'Faye Launcher.exe'
    [IO.File]::Copy((Resolve-Path -LiteralPath $exe).Path, [IO.Path]::GetFullPath($outFile, $root), $false)
    Get-FileHash -Algorithm SHA256 -LiteralPath $outFile | Format-List
} finally {
    foreach ($key in $overrides.Keys) {
        if ($null -eq $overrides[$key]) {
            Remove-Item -LiteralPath ("Env:\" + $key) -ErrorAction SilentlyContinue
        } else {
            [Environment]::SetEnvironmentVariable($key, $overrides[$key], 'Process')
        }
    }
    Pop-Location
}
