//! 项目对象

use super::*;

use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub name: String,
    pub root: PathBuf,
    pub metadata: ProjectMetadata,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ProjectMetadata {
    pub kind: ProjectKind,
    pub description: Option<String>,
    pub authors: Vec<String>,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
pub enum ProjectKind {
    #[default]
    Generic,
    Rust,
    Cpp,
    Python,
    TypeScript,
    EmbeddedRust,
    Espressif,
    Rp2040,
    Gd32,
    Custom(String),
}

impl Project {
    pub fn open(root: impl AsRef<Path>) -> BreezeResult<Self> {
        let root = root.as_ref().to_path_buf();
        if !root.exists() || !root.is_dir() {
            return Err(BreezeError::NotFound(format!(
                "项目路径不存在: {}",
                root.display()
            )));
        }
        let name = root
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "未命名项目".into());
        let kind = Self::detect_kind(&root);
        Ok(Self {
            name,
            root,
            metadata: ProjectMetadata {
                kind,
                ..Default::default()
            },
        })
    }

    fn detect_kind(root: &Path) -> ProjectKind {
        let mut has_cargo = false;
        let mut has_package_json = false;
        let mut has_cmake = false;
        let mut has_python = false;
        let mut has_cargo_embed = false;
        let mut has_esp_idf = false;
        let mut has_pico_sdk = false;

        if let Ok(entries) = std::fs::read_dir(root) {
            for entry in entries.flatten() {
                let name = entry.file_name().to_string_lossy().to_lowercase();
                match name.as_str() {
                    "cargo.toml" => has_cargo = true,
                    "package.json" => has_package_json = true,
                    "cmakelists.txt" => has_cmake = true,
                    "requirements.txt" | "pyproject.toml" => has_python = true,
                    ".cargo" if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) => {
                        if let Ok(home) = std::fs::read_dir(entry.path()) {
                            for h in home.flatten() {
                                if h.file_name().to_string_lossy().to_lowercase() == "embed.toml" {
                                    has_cargo_embed = true;
                                }
                            }
                        }
                    }
                    "idf.py" => has_esp_idf = true,
                    "pico_sdk_import.cmake" => has_pico_sdk = true,
                    _ => {}
                }
            }
        }

        if has_esp_idf {
            ProjectKind::Espressif
        } else if has_pico_sdk {
            ProjectKind::Rp2040
        } else if has_cargo_embed {
            ProjectKind::EmbeddedRust
        } else if has_cargo {
            ProjectKind::Rust
        } else if has_package_json {
            ProjectKind::TypeScript
        } else if has_cmake {
            ProjectKind::Cpp
        } else if has_python {
            ProjectKind::Python
        } else {
            ProjectKind::Generic
        }
    }
}
