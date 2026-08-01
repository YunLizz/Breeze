//! breeze_fs_watcher — 文件系统监听
//!
//! 场景：
//! - 编辑器中打开的文件在外部被修改 → 提示重载
//! - SDK/Build 目录生成新产物 → IDE 侧边栏刷新
//! - 自动触发增量编译
//!
//! MVP：封装 notify，输出事件到 EventBus

use std::path::{Path, PathBuf};
use std::sync::Mutex as StdMutex;
use std::time::Duration;

use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FsEvent {
    pub kind: String, // create/modify/remove
    pub paths: Vec<PathBuf>,
    pub timestamp: chrono::DateTime<chrono::Local>,
}

pub struct FsWatcher {
    watcher: StdMutex<Option<RecommendedWatcher>>,
    watches: StdMutex<Vec<PathBuf>>,
    event_tx: std::sync::mpsc::Sender<FsEvent>,
    event_rx: StdMutex<std::sync::mpsc::Receiver<FsEvent>>,
}

impl FsWatcher {
    pub fn new() -> notify::Result<Self> {
        let (tx, rx) = std::sync::mpsc::channel::<FsEvent>();
        let tx2 = tx.clone();
        let watcher: Option<RecommendedWatcher> = notify::recommended_watcher(move |res| {
            let ev = match res {
                Ok(ev) => {
                    let kind_str = match ev.kind {
                        notify::EventKind::Create(_) => "create",
                        notify::EventKind::Modify(_) => "modify",
                        notify::EventKind::Remove(_) => "remove",
                        _ => "other",
                    }
                    .to_string();
                    FsEvent {
                        kind: kind_str,
                        paths: ev.paths,
                        timestamp: chrono::Local::now(),
                    }
                }
                Err(_) => return,
            };
            let _ = tx2.send(ev);
        })
        .ok();
        Ok(Self {
            watcher: StdMutex::new(watcher),
            watches: StdMutex::new(Vec::new()),
            event_tx: tx,
            event_rx: StdMutex::new(rx),
        })
    }

    pub fn watch(&self, path: &Path, recursive: bool) -> notify::Result<()> {
        let mut guard = self.watcher.lock().unwrap();
        if let Some(w) = guard.as_mut() {
            let mode = if recursive {
                RecursiveMode::Recursive
            } else {
                RecursiveMode::NonRecursive
            };
            w.watch(path, mode)?;
            self.watches.lock().unwrap().push(path.to_path_buf());
        }
        Ok(())
    }

    pub fn unwatch(&self, path: &Path) -> notify::Result<()> {
        let mut guard = self.watcher.lock().unwrap();
        if let Some(w) = guard.as_mut() {
            w.unwatch(path)?;
        }
        Ok(())
    }

    /// 非阻塞取事件（每次最多取 N 条，前端轮询用）
    pub fn poll_events(&self, max: usize) -> Vec<FsEvent> {
        let mut out = Vec::with_capacity(max.min(64));
        let rx = self.event_rx.lock().unwrap();
        for _ in 0..max {
            match rx.try_recv() {
                Ok(e) => out.push(e),
                Err(_) => break,
            }
        }
        out
    }

    pub fn watches(&self) -> Vec<PathBuf> {
        self.watches.lock().unwrap().clone()
    }
}
