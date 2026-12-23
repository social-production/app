//! Save a file the UI made (a copy of a chat, ADR 0169) in the person's Downloads folder. The
//! app's window can't download files itself on every system.

use std::fs::OpenOptions;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};

use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager};

/// The file is the message's raw body; its name is in the `name` header, percent-encoded.
/// Returns where it went.
#[tauri::command]
pub async fn save_to_downloads(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("the file is missing".into());
    };
    let name = request
        .headers()
        .get("name")
        .and_then(|v| v.to_str().ok())
        .and_then(decoded)
        .ok_or("the file has no name")?;
    let folder = app.path().download_dir().map_err(|e| e.to_string())?;
    let saved = save(&folder, &name, bytes).map_err(|e| e.to_string())?;
    Ok(saved.display().to_string())
}

/// `encodeURIComponent` undone.
fn decoded(text: &str) -> Option<String> {
    let query = format!("n={}", text.replace('+', "%2B"));
    let pairs: Vec<(String, String)> = serde_urlencoded::from_str(&query).ok()?;
    pairs.into_iter().next().map(|(_, name)| name)
}

/// Never over an existing file: "chat.html", then "chat (2).html". Only a plain web page name
/// is taken, so nothing lands outside `folder`.
fn save(folder: &Path, name: &str, bytes: &[u8]) -> std::io::Result<PathBuf> {
    let stem = name.strip_suffix(".html").unwrap_or_default();
    if stem.is_empty() || stem.starts_with('.') || stem.contains(['/', '\\', ':', '\0']) {
        return Err(std::io::Error::new(
            ErrorKind::InvalidInput,
            "not a file name",
        ));
    }
    std::fs::create_dir_all(folder)?;
    for n in 1..1000 {
        let path = if n == 1 {
            folder.join(name)
        } else {
            folder.join(format!("{stem} ({n}).html"))
        };
        match OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(mut file) => {
                file.write_all(bytes)?;
                return Ok(path);
            }
            Err(e) if e.kind() == ErrorKind::AlreadyExists => {}
            Err(e) => return Err(e),
        }
    }
    Err(std::io::Error::from(ErrorKind::AlreadyExists))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_come_back_whole() {
        assert_eq!(
            decoded("Ray%20%2B%20Zo%C3%AB.html").as_deref(),
            Some("Ray + Zoë.html")
        );
    }

    #[test]
    fn a_second_copy_keeps_the_first() {
        let folder = std::env::temp_dir().join(format!("sp-downloads-{}", std::process::id()));
        let first = save(&folder, "chat.html", b"one").expect("saved");
        let second = save(&folder, "chat.html", b"two").expect("saved");
        assert_eq!(std::fs::read(&first).expect("kept"), b"one");
        assert_eq!(second, folder.join("chat (2).html"));
        for bad in [
            "../chat.html",
            "a/b.html",
            ".html",
            "chat.exe",
            "C:chat.html",
        ] {
            assert!(save(&folder, bad, b"x").is_err(), "{bad} should be refused");
        }
        std::fs::remove_dir_all(folder).expect("cleaned");
    }
}
