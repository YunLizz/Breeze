//! 项目文件监听
//!
//! 后台线程轮询 `breeze_fs_watcher` 收集到的 notify 事件，聚合成
//! `file://changed` 事件推送给前端，用于自动刷新文件树 / 提示外部修改。
//! 构建产物与依赖目录（target / node_modules / .git / dist）会被忽略。

use std::path::{Component, Path};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use breeze_fs_watcher::FsWatcher;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::AppState;

/// 轮询间隔（毫秒）
const POLL_INTERVAL_MS: u64 = 700;
/// 单次最多消费的事件数
const MAX_EVENTS_PER_POLL: usize = 256;
/// 忽略的目录名（任意层级）
const IGNORED_DIRS: [&str; 5] = ["target", "node_modules", ".git", "dist", ".idea"];

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FsChangePayload {
    /// 变更类型：create / modify / remove / other
    pub kind: String,
    /// 发生变更的目录（已去重）
    pub dirs: Vec<String>,
}

fn is_ignored(path: &Path) -> bool {
    path.components().any(|c| match c {
        Component::Normal(name) => {
            let name = name.to_string_lossy();
            IGNORED_DIRS.iter().any(|i| name.eq_ignore_ascii_case(i))
        }
        _ => false,
    })
}

/// 监听项目根目录（递归）。重复调用会先停止上一次监听。
pub fn watch_project(app: &AppHandle, root: std::path::PathBuf) {
    let state = app.state::<AppState>();
    stop_watching(&state);

    let fs_watcher = match FsWatcher::new() {
        Ok(w) => Arc::new(w),
        Err(e) => {
            tracing::warn!("创建文件监听失败: {}", e);
            return;
        }
    };
    if let Err(e) = fs_watcher.watch(&root, true) {
        tracing::warn!("监听目录失败 {}: {}", root.display(), e);
        return;
    }

    let stop = Arc::new(AtomicBool::new(false));
    *state.watcher_stop.lock().unwrap() = Some(stop.clone());

    let app = app.clone();
    std::thread::spawn(move || {
        tracing::debug!("开始监听项目目录: {}", root.display());
        while !stop.load(Ordering::Relaxed) {
            std::thread::sleep(Duration::from_millis(POLL_INTERVAL_MS));
            let events = fs_watcher.poll_events(MAX_EVENTS_PER_POLL);
            if events.is_empty() {
                continue;
            }

            let mut kind = String::from("other");
            let mut dirs: Vec<String> = Vec::new();
            for ev in events {
                if matches!(ev.kind.as_str(), "create" | "modify" | "remove") {
                    kind = ev.kind.clone();
                }
                for path in ev.paths {
                    if is_ignored(&path) {
                        continue;
                    }
                    let Some(parent) = path.parent() else { continue };
                    let parent = parent.to_string_lossy().to_string();
                    if !dirs.contains(&parent) {
                        dirs.push(parent);
                    }
                }
            }
            if dirs.is_empty() {
                continue;
            }
            let _ = app.emit("file://changed", FsChangePayload { kind, dirs });
        }
        tracing::debug!("已停止监听项目目录: {}", root.display());
    });
}

/// 停止当前监听线程
pub fn stop_watching(state: &AppState) {
    if let Some(stop) = state.watcher_stop.lock().unwrap().take() {
        stop.store(true, Ordering::Relaxed);
    }
}
