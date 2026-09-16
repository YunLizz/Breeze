//! 项目 IPC 命令

use std::path::PathBuf;

use breeze_core::Project;
use tauri::{AppHandle, Emitter, State};

use super::err;
use crate::watcher;
use crate::AppState;

/// 打开项目（文件夹），并启动文件监听
#[tauri::command]
pub async fn project_open(
    path: String,
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<Project, String> {
    let project = state.core.open_project(PathBuf::from(path)).map_err(err)?;
    let _ = app.emit("project://opened", &project);
    watcher::watch_project(&app, project.root.clone());
    Ok(project)
}

/// 当前项目（未打开时为 null）
#[tauri::command]
pub async fn project_get(state: State<'_, AppState>) -> Result<Option<Project>, String> {
    Ok(state.core.current_project())
}

/// 启动时恢复上次打开的项目（目录已不存在则返回 null）
#[tauri::command]
pub async fn project_restore(
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<Option<Project>, String> {
    let Some(last) = state.core.config().workspace.last_project.clone() else {
        return Ok(None);
    };
    let path = PathBuf::from(&last);
    if !path.is_dir() {
        tracing::info!("上次打开的项目已不存在: {}", last);
        return Ok(None);
    }
    let project = state.core.open_project(path).map_err(err)?;
    let _ = app.emit("project://opened", &project);
    watcher::watch_project(&app, project.root.clone());
    Ok(Some(project))
}

/// 关闭当前项目
#[tauri::command]
pub async fn project_close(state: State<'_, AppState>) -> Result<(), String> {
    state.core.close_project();
    Ok(())
}
