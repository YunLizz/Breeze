//! 应用配置 IPC 命令

use breeze_core::AppConfig;
use tauri::State;

use super::err;
use crate::AppState;

/// 读取当前配置
#[tauri::command]
pub async fn config_get(state: State<'_, AppState>) -> Result<AppConfig, String> {
    Ok(state.core.config())
}

/// 覆盖保存配置（写入用户配置目录 config.toml）
#[tauri::command]
pub async fn config_set(config: AppConfig, state: State<'_, AppState>) -> Result<(), String> {
    state.core.update_config(config).map_err(err)
}
