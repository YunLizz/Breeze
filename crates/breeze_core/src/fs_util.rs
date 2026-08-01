//! 文件系统工具

use super::*;

use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileNode {
    pub name: String,
    pub path: PathBuf,
    pub is_dir: bool,
    pub size: Option<u64>,
    pub children: Option<Vec<FileNode>>,
}

/// 列出目录下的文件（浅层）
pub fn list_directory(dir: &Path, show_hidden: bool) -> BreezeResult<Vec<FileNode>> {
    if !dir.exists() {
        return Err(BreezeError::NotFound(format!(
            "目录不存在: {}",
            dir.display()
        )));
    }
    let mut entries = Vec::new();
    for entry in std::fs::read_dir(dir)? {
        let entry = entry?;
        let meta = entry.metadata()?;
        let name = entry.file_name().to_string_lossy().to_string();
        if !show_hidden && name.starts_with('.') {
            continue;
        }
        entries.push(FileNode {
            name,
            path: entry.path(),
            is_dir: meta.is_dir(),
            size: if meta.is_file() { Some(meta.len()) } else { None },
            children: None,
        });
    }
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(entries)
}

/// 读取文本文件
pub fn read_text(path: &Path) -> BreezeResult<String> {
    Ok(std::fs::read_to_string(path)?)
}

/// 写入文本文件
pub fn write_text(path: &Path, content: &str) -> BreezeResult<()> {
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)?;
        }
    }
    Ok(std::fs::write(path, content)?)
}
