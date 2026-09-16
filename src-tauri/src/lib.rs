use std::sync::atomic::AtomicBool;
use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};
use tauri::Manager;
use tauri_plugin_store::StoreExt;

mod commands;
mod watcher;

/// 应用全局状态
pub struct AppState {
    pub core: breeze_core::BreezeCore,
    /// 当前项目文件监听线程的停止标志
    pub watcher_stop: Mutex<Option<Arc<AtomicBool>>>,
}

/// 初始化 tracing 日志
fn init_tracing() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info,breeze=debug".into()),
        )
        .with_target(true)
        .try_init();
}

#[tauri::command]
async fn greet(name: String) -> Result<String, String> {
    Ok(format!("你好，{}！欢迎使用清风 IDE。", name))
}

#[tauri::command]
async fn ping() -> Result<String, String> {
    Ok("pong".to_string())
}

#[tauri::command]
async fn get_app_info() -> Result<AppInfo, String> {
    Ok(AppInfo {
        name: "清风 IDE".into(),
        version: env!("CARGO_PKG_VERSION").into(),
        platform: std::env::consts::OS.into(),
        arch: std::env::consts::ARCH.into(),
    })
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub platform: String,
    pub arch: String,
}

pub fn run() {
    init_tracing();
    tracing::info!("清风 IDE 启动中...");

    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            // 初始化 store（持久化前端偏好）
            let store = app.store("config.json").map_err(|e| {
                tracing::error!("创建 store 失败: {}", e);
                e
            })?;
            store.save().ok();

            // 初始化 BreezeCore（内部会加载用户配置 config.toml）
            let core = breeze_core::BreezeCore::new(app.handle().clone());
            app.manage(AppState {
                core,
                watcher_stop: Mutex::new(None),
            });

            tracing::info!("清风 IDE 初始化完成，版本 v{}", env!("CARGO_PKG_VERSION"));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            ping,
            get_app_info,
            // --- breeze_core / 文件与项目 ---
            commands::fs::file_list,
            commands::fs::file_read,
            commands::fs::file_write,
            commands::fs::file_create,
            commands::fs::file_delete,
            commands::fs::file_rename,
            commands::project::project_open,
            commands::project::project_get,
            commands::project::project_restore,
            commands::project::project_close,
            commands::config::config_get,
            commands::config::config_set,
            // --- breeze_terminal IPC ---
            // TODO: terminal_create, terminal_write, terminal_resize, terminal_close
            // --- breeze_llm_router IPC ---
            // TODO: llm_chat, llm_cancel, workflow_run, workflow_list
            // --- breeze_memory IPC ---
            // TODO: memory_query, memory_store, sdlc_get, sdlc_update
            // --- breeze_serial IPC ---
            // TODO: serial_list, serial_open, serial_write, serial_close
            // --- breeze_browser IPC ---
            // TODO: browser_navigate, browser_screenshot, browser_extract
            // --- breeze_agent IPC ---
            // TODO: agent_start, agent_stop, agent_status
        ])
        .run(tauri::generate_context!())
        .expect("运行清风 IDE 失败");
}
