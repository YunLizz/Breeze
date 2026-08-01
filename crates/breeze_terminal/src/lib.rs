//! breeze_terminal — 多终端 PTY 管理
//!
//! 负责：
//! - 多终端实例管理（shell/编译/烧录/串口监视并行）
//! - PTY (伪终端) 读写
//! - 尺寸调整
//! - 输出事件到 EventBus
//!
//! 备注：portable-pty 0.8 支持跨平台 (Windows/macOS/Linux)。
//! 串口监视器使用 breeze_serial crate，此处独立 shell PTY。

use std::sync::Arc;

use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod manager;
pub mod instance;

pub use manager::TerminalManager;
pub use instance::TerminalInstance;

#[derive(Debug, thiserror::Error)]
pub enum TerminalError {
    #[error("PTY 错误: {0}")]
    Pty(String),
    #[error("终端不存在: {0}")]
    NotFound(String),
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
}

pub type TerminalResult<T> = Result<T, TerminalError>;

/// 终端类型提示（便于前端按类型分 tab）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum TerminalKind {
    Shell,          // 通用 shell (PowerShell/bash/zsh)
    Build,          // 编译输出
    Serial,         // 串口监视器（实际数据来源为 breeze_serial）
    Flash,          // 烧录过程输出
    Agent,          // AI Agent 执行命令
    Custom,
}

/// 终端尺寸（列×行）
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct TerminalSize {
    pub cols: u16,
    pub rows: u16,
}

impl Default for TerminalSize {
    fn default() -> Self {
        Self { cols: 120, rows: 30 }
    }
}

/// 输出到前端的 chunk（通过 Tauri event 推送）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalOutput {
    pub terminal_id: String,
    pub data: String,
    pub timestamp: chrono::DateTime<chrono::Local>,
}

/// 终端摘要
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalInfo {
    pub id: String,
    pub kind: TerminalKind,
    pub title: String,
    pub size: TerminalSize,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub exited: bool,
    pub exit_code: Option<i32>,
}
