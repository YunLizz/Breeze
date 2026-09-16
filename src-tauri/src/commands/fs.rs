//! 文件系统 IPC 命令

use std::path::PathBuf;

use breeze_core::fs_util::{self, FileNode};

use super::err;

/// 列出目录下的条目（浅层，前端按需懒加载子目录）
#[tauri::command]
pub async fn file_list(path: String, show_hidden: Option<bool>) -> Result<Vec<FileNode>, String> {
    tracing::debug!("file_list: {}", path);
    fs_util::list_directory(&PathBuf::from(path), show_hidden.unwrap_or(false)).map_err(err)
}

/// 读取文本文件内容
#[tauri::command]
pub async fn file_read(path: String) -> Result<String, String> {
    tracing::debug!("file_read: {}", path);
    fs_util::read_text(&PathBuf::from(path)).map_err(err)
}

/// 写入文本文件（自动创建父目录）
#[tauri::command]
pub async fn file_write(path: String, content: String) -> Result<(), String> {
    let bytes = content.len();
    tracing::debug!("file_write: {} ({} 字节)", path, bytes);
    fs_util::write_text(&PathBuf::from(path), &content).map_err(err)
}

/// 新建文件或目录
#[tauri::command]
pub async fn file_create(path: String, is_dir: bool) -> Result<(), String> {
    fs_util::create_path(&PathBuf::from(path), is_dir).map_err(err)
}

/// 删除文件或目录（目录递归删除）
#[tauri::command]
pub async fn file_delete(path: String) -> Result<(), String> {
    fs_util::delete_path(&PathBuf::from(path)).map_err(err)
}

/// 重命名 / 移动
#[tauri::command]
pub async fn file_rename(from: String, to: String) -> Result<(), String> {
    fs_util::rename_path(&PathBuf::from(from), &PathBuf::from(to)).map_err(err)
}
