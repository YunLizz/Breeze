//! 文件系统工具

use super::*;

use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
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

/// 读取文本文件（非 UTF-8 内容会返回错误，避免二进制文件污染编辑器）
pub fn read_text(path: &Path) -> BreezeResult<String> {
    let bytes = std::fs::read(path)?;
    String::from_utf8(bytes).map_err(|_| {
        BreezeError::Other(format!("不是有效的 UTF-8 文本文件: {}", path.display()))
    })
}

/// 写入文本文件（自动创建父目录）
pub fn write_text(path: &Path, content: &str) -> BreezeResult<()> {
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)?;
        }
    }
    Ok(std::fs::write(path, content)?)
}

/// 新建文件或目录
pub fn create_path(path: &Path, is_dir: bool) -> BreezeResult<()> {
    if path.exists() {
        return Err(BreezeError::Other(format!(
            "已存在同名文件或目录: {}",
            path.display()
        )));
    }
    if is_dir {
        std::fs::create_dir_all(path)?;
    } else {
        write_text(path, "")?;
    }
    Ok(())
}

/// 删除文件或目录（目录递归删除）
pub fn delete_path(path: &Path) -> BreezeResult<()> {
    if !path.exists() {
        return Err(BreezeError::NotFound(format!(
            "路径不存在: {}",
            path.display()
        )));
    }
    if path.is_dir() {
        std::fs::remove_dir_all(path)?;
    } else {
        std::fs::remove_file(path)?;
    }
    Ok(())
}

/// 重命名 / 移动
pub fn rename_path(from: &Path, to: &Path) -> BreezeResult<()> {
    if !from.exists() {
        return Err(BreezeError::NotFound(format!(
            "路径不存在: {}",
            from.display()
        )));
    }
    if to.exists() {
        return Err(BreezeError::Other(format!(
            "目标已存在: {}",
            to.display()
        )));
    }
    if let Some(parent) = to.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)?;
        }
    }
    Ok(std::fs::rename(from, to)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 每个用例独立的临时目录，避免相互干扰
    fn scratch(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("breeze_fs_test_{}_{}", name, std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn write_then_read_roundtrip() {
        let dir = scratch("roundtrip");
        let file = dir.join("sub").join("hello.txt");
        write_text(&file, "你好，清风\n").unwrap();
        assert_eq!(read_text(&file).unwrap(), "你好，清风\n");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn read_text_rejects_non_utf8() {
        let dir = scratch("binary");
        let file = dir.join("blob.bin");
        std::fs::write(&file, [0xFFu8, 0xFE, 0x00, 0x01]).unwrap();
        assert!(read_text(&file).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn create_and_delete_file_and_dir() {
        let dir = scratch("create");
        let file = dir.join("a.txt");
        let sub = dir.join("nested");

        create_path(&file, false).unwrap();
        assert!(file.is_file());
        create_path(&sub, true).unwrap();
        std::fs::write(sub.join("b.txt"), "x").unwrap();
        assert!(sub.join("b.txt").is_file());

        // 同名重复创建应失败
        assert!(create_path(&file, false).is_err());

        delete_path(&file).unwrap();
        assert!(!file.exists());
        delete_path(&sub).unwrap();
        assert!(!sub.exists());
        assert!(delete_path(&sub).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn rename_moves_and_guards_existing_target() {
        let dir = scratch("rename");
        let from = dir.join("old.txt");
        let to = dir.join("new.txt");
        std::fs::write(&from, "1").unwrap();
        std::fs::write(&to, "2").unwrap();

        assert!(rename_path(&from, &to).is_err()); // 目标已存在
        std::fs::remove_file(&to).unwrap();
        rename_path(&from, &to).unwrap();
        assert!(!from.exists());
        assert_eq!(read_text(&to).unwrap(), "1");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn list_directory_puts_dirs_first_and_filters_dotfiles() {
        let dir = scratch("list");
        std::fs::create_dir(dir.join("zdir")).unwrap();
        std::fs::write(dir.join("afile.txt"), "x").unwrap();
        std::fs::write(dir.join(".hidden"), "x").unwrap();

        let visible = list_directory(&dir, false).unwrap();
        let names: Vec<&str> = visible.iter().map(|n| n.name.as_str()).collect();
        assert_eq!(names, vec!["zdir", "afile.txt"]);
        assert!(visible[0].is_dir);
        assert_eq!(visible[1].size, Some(1));

        let all = list_directory(&dir, true).unwrap();
        assert_eq!(all.len(), 3);

        assert!(list_directory(&dir.join("missing"), false).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }
}
