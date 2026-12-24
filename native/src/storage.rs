//! ADR 0037's Storage mode, for now only to decide whether this device runs the feed index
//! (ADR 0123). The product default is "share a slice" on desktops and "light" on phones;
//! `storage.json` in the data folder (`{"mode":"light"}`) or `SP_STORAGE` overrides it until
//! Settings gets a Storage row. What a device keeps of the public networks doesn't follow the mode
//! yet: everything on computers (ADR 0036), its owner's own things on phones (ADR 0182).

use std::path::Path;

use serde::Deserialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    Light,
    Slice,
    Everything,
}

impl Mode {
    fn parse(text: &str) -> Option<Self> {
        match text.trim().to_ascii_lowercase().as_str() {
            "light" => Some(Self::Light),
            "slice" | "share a slice" => Some(Self::Slice),
            "everything" | "keep everything" | "archive" => Some(Self::Everything),
            _ => None,
        }
    }

    /// The name the Network page uses (ADR 0132).
    pub fn name(self) -> &'static str {
        match self {
            Self::Light => "light",
            Self::Slice => "slice",
            Self::Everything => "everything",
        }
    }

    /// "Share a slice" and "keep everything" hold the commons, so they build the index.
    pub fn runs_index(self) -> bool {
        self != Self::Light
    }
}

#[derive(Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct Saved {
    mode: Mode,
    /// "Use at most N GB" (ADR 0037), shown on the Network page; enforced once sharding lands.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    limit_gb: Option<u32>,
}

fn saved(data_dir: &Path) -> Option<Saved> {
    let bytes = std::fs::read(data_dir.join("storage.json")).ok()?;
    serde_json::from_slice::<Saved>(&bytes).ok()
}

/// The saved storage limit, if any.
pub fn limit_gb(data_dir: &Path) -> Option<u32> {
    saved(data_dir).and_then(|s| s.limit_gb)
}

/// Save the Network page's choice (`light`, `slice` or `everything`) and limit.
pub fn save(data_dir: &Path, mode: &str, limit_gb: Option<u32>) -> Result<(), String> {
    let mode = Mode::parse(mode).ok_or_else(|| format!("unknown storage mode {mode}"))?;
    let json = serde_json::to_vec_pretty(&Saved { mode, limit_gb }).map_err(|e| e.to_string())?;
    std::fs::write(data_dir.join("storage.json"), json).map_err(|e| e.to_string())
}

const fn default_mode() -> Mode {
    if cfg!(mobile) {
        Mode::Light
    } else {
        Mode::Slice
    }
}

/// This device's mode: `SP_STORAGE`, then `storage.json`, then the product default.
pub fn mode(data_dir: &Path) -> Mode {
    let env = std::env::var("SP_STORAGE").ok();
    env.as_deref()
        .and_then(Mode::parse)
        .or_else(|| saved(data_dir).map(|s| s.mode))
        .unwrap_or_else(default_mode)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_light_skips_the_index() {
        assert!(!Mode::Light.runs_index());
        assert!(Mode::Slice.runs_index());
        assert!(Mode::Everything.runs_index());
        assert_eq!(Mode::parse(" Light "), Some(Mode::Light));
        assert_eq!(Mode::parse("keep everything"), Some(Mode::Everything));
        assert_eq!(Mode::parse("heavy"), None);
    }

    #[test]
    fn reads_the_saved_mode() {
        let dir = std::env::temp_dir().join(format!("sp-storage-{}", std::process::id()));
        std::fs::create_dir_all(&dir).expect("dir");
        std::fs::write(dir.join("storage.json"), br#"{"mode":"light"}"#).expect("write");
        if std::env::var_os("SP_STORAGE").is_none() {
            assert_eq!(mode(&dir), Mode::Light);
        }
        std::fs::remove_dir_all(&dir).ok();
    }
}
