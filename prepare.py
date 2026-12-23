# SPDX-FileCopyrightText: 2026 Faye Launcher contributors
# SPDX-License-Identifier: GPL-3.0-only
"""Assemble a new, verified Faye source tree from the exact upstream revisions."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import subprocess
from tempfile import TemporaryDirectory
import urllib.request
import http.client
import time

BASE = Path(__file__).resolve().parent
UPSTREAM = (
    ("axolotl", "", "Axolotl-Launcher/Axolotl", "896117e2e92e22a807bd809aa15a8e2e14c5ae7e"),
    ("cubiomes", "apps/app/vendor/cubiomes", "xpple/cubiomes", "a49d5bc5b709e6e28b5a74daddb3efb382fba7bb"),
    ("blockbench", "third-party/blockbench", "Axolotl-Launcher/blockbench-skin-standalone",
     "0c9ec5bcedd30e4f4ed3e1e5b0b1786848b80a8e"),
)
AUTH = "5437f5b465ee3f5be0a1e5e1ae3c50978114f6fb"
INJECTOR = "third-party/sources/authlib-injector-1.2.8-source.zip"
ZHCONV = "third-party/sources/zhconv-0.4.1.crate"


def git(folder: Path, *args: str) -> str:
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="never",
               GIT_CEILING_DIRECTORIES=str(folder.parent))
    return subprocess.check_output(
        ["git", "-C", str(folder), "-c", "credential.interactive=false",
         "-c", "core.autocrlf=true", "-c", "core.symlinks=false", *args],
        env=env, text=True, encoding="utf-8", errors="replace",
    ).strip()


def checkout(tmp: Path, name: str, repo: str, sha: str, cache: Path | None) -> Path:
    # Only read local caches. Worktrees are always created in an empty temporary directory.
    cwd = tmp / name
    cwd.mkdir()
    git(cwd, "init", "--quiet")
    url = str((cache / name).resolve()) if cache else f"https://github.com/{repo}.git"
    for attempt in range(3):
        try:
            git(cwd, "-c", "http.lowSpeedLimit=1024", "-c", "http.lowSpeedTime=90",
                "fetch", "--no-tags", "--depth=1", "--quiet", url, sha)
            break
        except subprocess.CalledProcessError:
            if cache or attempt == 2:
                raise
            time.sleep(2 ** attempt)
    if git(cwd, "rev-parse", "FETCH_HEAD^{commit}") != sha:
        raise RuntimeError(f"{name} revision mismatch")
    return cwd


def digest(body: bytes) -> str:
    return hashlib.sha256(body).hexdigest()


def safe_path(name: str) -> str:
    p = PurePosixPath(name)
    if (not p.parts or p.is_absolute() or ".." in p.parts or ".git" in p.parts
            or ":" in name or "\\" in name or p.as_posix() != name):
        raise ValueError(f"Unexpected source path: {name!r}")
    return name


def verify(folder: Path, manifest: dict[str, str], no_archives: bool, normalize: bool) -> None:
    errors = []
    count = 0
    for name, expected in manifest.items():
        if no_archives and name in (INJECTOR, ZHCONV):
            continue
        p = folder / safe_path(name)
        count += 1
        if not p.is_file() or p.is_symlink():
            errors.append(name)
            continue
        content = p.read_bytes()
        if digest(content) == expected:
            continue
        # Git's checkout policy for text can differ across platforms. Only
        # accept a conversion when the resulting bytes match the exact digest.
        if normalize and b"\0" not in content:
            lf = content.replace(b"\r\n", b"\n")
            repaired = next((s for s in (lf, lf.replace(b"\n", b"\r\n"))
                             if digest(s) == expected), None)
            if repaired is not None:
                p.write_bytes(repaired)
                continue
        errors.append(name)
    if errors:
        raise RuntimeError(f"{len(errors)} file(s) differ: {errors[:8]}")
    print(f"SHA-256 matched for {count} source files.")


def get_zhconv(destination: Path) -> None:
    expected = json.loads((BASE / "source-sha256.json").read_text("utf-8"))[ZHCONV]
    cargo = Path(os.environ.get("CARGO_HOME", str(Path.home() / ".cargo")))
    for cached in (cargo / "registry/cache").glob("*/zhconv-0.4.1.crate"):
        if cached.is_file() and digest(cached.read_bytes()) == expected:
            shutil.copyfile(cached, destination)
            return
    urls = ("https://static.crates.io/crates/zhconv/zhconv-0.4.1.crate",
            "https://crates.io/api/v1/crates/zhconv/0.4.1/download")
    print("Retrieving zhconv 0.4.1 source archive", flush=True)
    for attempt in range(3):
        try:
            request = urllib.request.Request(urls[attempt % 2], headers={
                "User-Agent": "Faye-Source/1 (+https://github.com/bysbuild/Faye-Launcher)"})
            with urllib.request.urlopen(request, timeout=90) as response:
                data = response.read(8 * 1024 * 1024)
            if digest(data) == expected:
                destination.write_bytes(data)
                return
        except (OSError, http.client.HTTPException):
            pass
        if attempt == 0 and shutil.which("curl"):
            result = subprocess.run(
                ["curl", "-q", "--proto", "=https", "--proto-redir", "=https", "--fail",
                 "--silent", "--show-error", "--location", "--max-time", "120",
                 "--max-filesize", "8388608", "--output", str(destination), urls[0]],
                check=False,
            )
            if result.returncode == 0 and destination.is_file() and digest(destination.read_bytes()) == expected:
                return
        if attempt != 2:
            time.sleep(2 ** attempt)
    raise RuntimeError("Could not fetch verified zhconv sources. For code review or building, "
                       "use --no-archives. For full offline preparation see SOURCE.md.")


def assemble(tree: Path, tmp: Path, cache: Path | None, no_archives: bool) -> None:
    for name, dest, repo, sha in UPSTREAM:
        print(f"Checking out {repo} at {sha}", flush=True)
        obj = checkout(tmp, name, repo, sha, cache)
        git(obj, "checkout", "--quiet", "--detach", sha)
        target = tree / dest
        target.mkdir(parents=True, exist_ok=True)
        for item in obj.iterdir():
            if item.name != ".git":
                item.rename(target / item.name)
    shutil.copyfile(tree / "README.md", tree / "README.Axolotl.md")
    git(tree, "apply", "--unidiff-zero", "--whitespace=nowarn", str(BASE / "upstream.patch"))
    copies = json.loads((BASE / "overlay.json").read_text("utf-8"))
    for name in copies:
        target = tree / safe_path(name)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(BASE / name, target)
    if no_archives:
        return
    (tree / "third-party/sources").mkdir(exist_ok=True, parents=True)
    # Source-only compliance archives. Neither file is executed.
    obj = checkout(tmp, "authlib", "yushijinhun/authlib-injector", AUTH, cache)
    git(obj, "archive", "--format=zip", "--prefix=authlib-injector-1.2.8/",
        "-o", str(tree / INJECTOR), AUTH)
    if cache:
        shutil.copyfile(cache / "zhconv-0.4.1.crate", tree / ZHCONV)
    else:
        get_zhconv(tree / ZHCONV)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("destination", type=Path, help="new output directory, e.g. ../Faye-Source")
    ap.add_argument("--cache", type=Path, help="local upstream cache layout described in SOURCE.md")
    ap.add_argument("--no-archives", action="store_true", help="omit two supplemental source archives")
    ap.add_argument("--verify", action="store_true", help="only check the files in an existing tree")
    args = ap.parse_args()
    output = args.destination.resolve()
    manifest = json.loads((BASE / "source-sha256.json").read_text("utf-8"))
    if args.verify:
        verify(output, manifest, args.no_archives, False)
        return
    if output.exists() or output.is_relative_to(BASE):
        ap.error("Choose a new folder outside this repository.")
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="faye-", dir=output.parent) as work:
        tmp = Path(work)
        tree = tmp / "src"
        assemble(tree, tmp, args.cache, args.no_archives)
        verify(tree, manifest, args.no_archives, True)
        tree.rename(output)
    print(f"Ready: {output}")


if __name__ == "__main__":
    main()
