// SPDX-FileCopyrightText: 2026 Axolotl Team
// SPDX-License-Identifier: GPL-3.0-only

// Faye Launcher · 2026-12-23. A single-file distribution always starts in
// portable mode. Never silently create an empty library somewhere else.
use std::{
    io,
    path::{Path, PathBuf},
    sync::OnceLock,
};

static DATA: OnceLock<PathBuf> = OnceLock::new();

pub fn root() -> io::Result<&'static Path> {
    DATA.get()
        .map(PathBuf::as_path)
        .ok_or_else(|| io::Error::other("FayeData is not ready"))
}

fn prepare(parent: &Path) -> io::Result<PathBuf> {
    let data = parent.join("FayeData");
    std::fs::create_dir_all(&data)?;
    // An exclusive temporary file cannot truncate a file the player put here.
    let probe = tempfile::Builder::new()
        .prefix(".faye-write-")
        .tempfile_in(&data)?;
    probe.close()?;
    Ok(data)
}

/// # Safety
/// Call only at startup before any other thread can read the environment.
pub unsafe fn init_portable_mode() -> io::Result<()> {
    let exe = std::env::current_exe()?;
    let parent = exe
        .parent()
        .ok_or_else(|| io::Error::other("Missing executable directory"))?;
    let data = prepare(parent)?;
    DATA.set(data.clone())
        .map_err(|_| io::Error::other("Already initialized"))?;
    // SAFETY: main calls this before the runtime and WebView2 start.
    unsafe {
        std::env::set_var("THESEUS_CONFIG_DIR", &data);
        #[cfg(windows)]
        std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", data.join("WebView"));
    }
    Ok(())
}

#[tracing::instrument(skip_all, level = "info")]
#[tauri::command]
pub fn is_portable_mode() -> bool {
    DATA.get().is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn creates_once_in_a_unicode_folder_and_preserves_files() {
        let t = tempfile::tempdir().unwrap();
        let dir = t.path().join("方块 世界");
        let path = prepare(&dir).unwrap();
        assert_eq!(path, dir.join("FayeData"));
        std::fs::write(path.join(".write_test"), b"mine").unwrap();
        assert_eq!(path, prepare(&dir).unwrap());
        assert_eq!(std::fs::read(path.join(".write_test")).unwrap(), b"mine");
        assert_eq!(std::fs::read_dir(&path).unwrap().count(), 1);
    }

    #[test]
    fn refuses_to_replace_an_existing_file() {
        let t = tempfile::tempdir().unwrap();
        std::fs::write(t.path().join("FayeData"), b"existing").unwrap();
        assert!(prepare(t.path()).is_err());
    }
}
