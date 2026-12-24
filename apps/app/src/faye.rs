// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

//! The release carries the *references* to Microsoft's official wallpaper
//! downloads. The player retrieves the original desktop image for personal use.
//! Never unpack paths from a downloaded archive on the filesystem.

use std::{
    io::{Cursor, Read, Write},
    path::{Path, PathBuf},
    time::Duration,
};

use serde::Serialize;
use sha2::{Digest, Sha256};
use tauri::ipc::Response;

const MAX_ARCHIVE: usize = 28 * 1024 * 1024;
const MAX_IMAGE: u64 = 6 * 1024 * 1024;
const ORIGIN: &str = "https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/software/";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FayeEnvironment {
    data_dir: PathBuf,
    nearby_root: Option<PathBuf>,
}

#[tracing::instrument(skip_all, level = "info")]
#[tauri::command]
pub async fn faye_environment() -> Result<FayeEnvironment, String> {
    let base = crate::portable::root().map_err(|e| e.to_string())?;
    let nearby_root = base.parent().map(|p| p.join(".minecraft"));
    let nearby_root = match nearby_root {
        Some(dir)
            if tokio::fs::metadata(dir.join("versions"))
                .await
                .is_ok_and(|m| m.is_dir()) =>
        {
            Some(dir)
        }
        _ => None,
    };
    Ok(FayeEnvironment {
        data_dir: base.into(),
        nearby_root,
    })
}

// Keep the picker's empty or invalid directories out of the shared root list.
// The upstream synchronizer still owns the actual import and compatibility checks.
fn has_version_manifest(base: &Path) -> bool {
    let Ok(entries) = std::fs::read_dir(base.join("versions")) else {
        return false;
    };
    for entry in entries.flatten() {
        let mut name = entry.file_name();
        name.push(".json");
        if entry.path().join(name).is_file() {
            return true;
        }
    }
    false
}

#[tracing::instrument(skip_all, level = "info")]
#[tauri::command]
pub async fn faye_game_folder(path: PathBuf) -> bool {
    if !path.is_absolute() {
        return false;
    }
    tokio::task::spawn_blocking(move || has_version_manifest(&path))
        .await
        .unwrap_or(false)
}

struct Picture {
    name: &'static str,
    archive: &'static str,
    filename: &'static str,
    digest: &'static str,
}

// https://www.minecraft.net/en-us/collectibles · retrieved 2026-12-23.
// Hash the image rather than the container so a zip metadata change is harmless.
const PICTURES: &[Picture] = &[
    Picture {
        name: "skies",
        archive: "wallpapers_chase_the_skies_update.zip",
        filename: "MCV_SummerDrop_Hero_DotNet_Downloadable_Wallpaper_r1920x1080.png",
        digest: "7869d10406e482ea92b9eb5007318f55b6682d3528d84b416cd7234951310774",
    },
    Picture {
        name: "spring",
        archive: "wallpapers_spring_to_life_update.zip",
        filename: "MCV_SpringDrop_DotNet_Downloadable_Wallpaper_1920x1080.png",
        digest: "b5293ea5586fed51eaf60d5d3c283fee4e47800457e39896534adcdff3b02a0c",
    },
    Picture {
        name: "island",
        archive: "wallpapers_minecraft_island.zip",
        filename: "wallpaper_minecraft_island_1920x1080.png",
        digest: "b726a152678bebc023d26b99f47600dfa8f36e0576b7517d0b073c3f27b83984",
    },
    Picture {
        name: "frost",
        archive: "wallpapers_deep_freeze_drop.zip",
        filename: "Minecraft_DeepFreeze_NetWallpaper_1920x1080.png",
        digest: "83129a34b48d21d628bf437451b215a1ef819d240c76786a7110abd663a2f08b",
    },
    Picture {
        name: "wild",
        archive: "wallpapers_wilderness_bound_drop.zip",
        filename: "Minecraft_WildernessBound_.Net_1920x1080.png",
        digest: "a4c3173c1b9c54f73ece9ae328dbbf4405627aa21d0e0aa9ab9dd75e0fcd5f83",
    },
];

fn picture(id: &str) -> Result<&'static Picture, String> {
    PICTURES
        .iter()
        .find(|entry| entry.name == id)
        .ok_or_else(|| "unknown-wallpaper".into())
}

impl Picture {
    // The official Chase the Skies archive labels its JPEG desktop image
    // with a .png suffix. Keep the original bytes and cache it as a JPEG.
    fn extension(&self) -> &'static str {
        if self.name == "skies" { "jpg" } else { "png" }
    }

    fn verified(&self, bytes: &[u8]) -> bool {
        bytes.len() <= MAX_IMAGE as usize
            && (if self.extension() == "jpg" {
                bytes.starts_with(b"\xff\xd8\xff")
            } else {
                bytes.starts_with(b"\x89PNG\r\n\x1a\n")
            })
            && format!("{:x}", Sha256::digest(bytes)) == self.digest
    }

    fn extract(&self, bytes: &[u8]) -> Result<Vec<u8>, String> {
        if bytes.len() > MAX_ARCHIVE {
            return Err("oversize".into());
        }
        let mut zip =
            zip::ZipArchive::new(Cursor::new(bytes)).map_err(|_| "archive")?;
        if zip.len() > 128 {
            return Err("oversize".into());
        }
        let mut image = Vec::new();
        for i in 0..zip.len() {
            let entry = zip.by_index(i).map_err(|_| "entry")?;
            if entry.name().map_err(|_| "filename")?.rsplit('/').next()
                != Some(self.filename)
            {
                continue;
            }
            if entry.size() > MAX_IMAGE {
                return Err("oversize".into());
            }
            entry
                .take(MAX_IMAGE + 1)
                .read_to_end(&mut image)
                .map_err(|_| "image")?;
            if self.verified(&image) {
                return Ok(image);
            }
            return Err("integrity".into());
        }
        Err("absent".into())
    }

    async fn download(&self) -> Result<Vec<u8>, String> {
        let client = theseus::http_client_builder()
            .user_agent(concat!(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ",
                "(KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 Faye-Launcher/",
                env!("CARGO_PKG_VERSION"),
            ))
            .https_only(true)
            .redirect(reqwest::redirect::Policy::limited(3))
            .connect_timeout(Duration::from_secs(10))
            // The official spring archive is 19 MB. Allow a slow but active
            // transfer, while releasing a stalled download slot promptly.
            .read_timeout(Duration::from_secs(20))
            .timeout(Duration::from_secs(300))
            .build()
            .map_err(|_| "network")?;
        let mut response = client
            .get(format!("{ORIGIN}{}", self.archive))
            .send()
            .await
            .map_err(|error| {
                tracing::debug!(?error, "Official wallpaper request failed");
                "network"
            })?
            .error_for_status()
            .map_err(|_| "http")?;
        if response
            .content_length()
            .is_some_and(|n| n > MAX_ARCHIVE as u64)
        {
            return Err("oversize".into());
        }
        let mut bytes = Vec::new();
        while let Some(chunk) = response.chunk().await.map_err(|_| "network")? {
            if chunk.len() > MAX_ARCHIVE.saturating_sub(bytes.len()) {
                return Err("oversize".into());
            }
            bytes.extend_from_slice(&chunk);
        }
        Ok(bytes)
    }
}

fn cache_image(root: &Path, path: &Path, data: &[u8]) -> std::io::Result<()> {
    std::fs::create_dir_all(root)?;
    let mut file = tempfile::NamedTempFile::new_in(root)?;
    file.write_all(data)?;
    file.persist(path)?;
    Ok(())
}

#[tracing::instrument(skip_all, level = "info")]
#[tauri::command]
pub async fn faye_wallpaper(
    id: String,
    cache_only: bool,
) -> Result<Response, String> {
    let item = picture(&id)?;
    let root = crate::portable::root()
        .map_err(|e| e.to_string())?
        .join("cache")
        .join("wallpapers");
    let path = root.join(format!("{}.{}", item.name, item.extension()));
    if let Ok(file) = tokio::fs::File::open(&path).await {
        use tokio::io::AsyncReadExt;
        let mut data = Vec::new();
        if file
            .take(MAX_IMAGE + 1)
            .read_to_end(&mut data)
            .await
            .is_ok()
            && item.verified(&data)
        {
            return Ok(Response::new(data));
        }
    }
    if cache_only {
        return Err("not-cached".into());
    }
    static SLOTS: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(2);
    let _permit = SLOTS.acquire().await.map_err(|_| "busy")?;
    let zip = item.download().await?;
    let data = tokio::task::spawn_blocking(move || {
        let image = item.extract(&zip)?;
        if let Err(error) = cache_image(&root, &path, &image) {
            tracing::warn!(%error, "Cannot persist wallpaper");
        }
        Ok::<_, String>(image)
    })
    .await
    .map_err(|_| "decode")??;
    Ok(Response::new(data))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_an_existing_game_tree_without_creating_or_importing_it() {
        let dir = tempfile::tempdir().unwrap();
        assert!(!has_version_manifest(dir.path()));
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
        let version = dir.path().join("versions").join("测试 1.21");
        std::fs::create_dir_all(&version).unwrap();
        assert!(!has_version_manifest(dir.path()));
        std::fs::write(version.join("测试 1.21.json"), "{}").unwrap();
        assert!(has_version_manifest(dir.path()));
        assert_eq!(std::fs::read_dir(version).unwrap().count(), 1);
    }

    #[tokio::test]
    #[ignore = "requires access to the official Minecraft wallpaper library"]
    async fn fetch_official_desktop_art() {
        for pic in PICTURES {
            let data = pic.download().await.expect(pic.name);
            assert!(pic.verified(&pic.extract(&data).unwrap()));
        }
    }

    #[test]
    fn catalogue_is_closed_and_not_a_path_api() {
        for invalid in ["..", "", "/skies", "https://example.org", "skies.png"]
        {
            assert!(picture(invalid).is_err());
        }
        for p in PICTURES {
            assert_eq!(p.digest.len(), 64);
            assert!(!p.archive.contains('/'));
            assert!(!p.verified(b"not an image"));
            assert!(p.extract(b"not an archive").is_err());
        }
    }

    #[test]
    fn writes_atomically_and_can_replace_only_the_selected_file() {
        let temp = tempfile::tempdir().unwrap();
        let target = temp.path().join("chosen.png");
        cache_image(temp.path(), &target, b"old").unwrap();
        cache_image(temp.path(), &target, b"new").unwrap();
        assert_eq!(std::fs::read(&target).unwrap(), b"new");
        assert_eq!(std::fs::read_dir(temp.path()).unwrap().count(), 1);
    }

    #[test]
    #[ignore = "set FAYE_WALLPAPER_TEST_ARCHIVES to personal downloads from minecraft.net"]
    fn reads_original_wallpapers() {
        let base = PathBuf::from(
            std::env::var_os("FAYE_WALLPAPER_TEST_ARCHIVES").unwrap(),
        );
        for p in PICTURES {
            let file = std::fs::read(base.join(p.archive)).unwrap();
            let decoded = p.extract(&file).expect(p.name);
            assert!(p.verified(&decoded));
        }
    }
}
