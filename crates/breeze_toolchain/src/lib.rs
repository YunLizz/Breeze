//! breeze_toolchain — 嵌入式工具链自动检测与项目脚手架
//!
//! 检测：
//! - Rust 工具链（rustc/cargo/probe-rs）
//! - arm-none-eabi-gcc (GCC for ARM Cortex-M)
//! - ESP-IDF 环境 (idf.py)
//! - RP2040 SDK 路径
//! - openocd / dfu-util / esptool / picotool
//!
//! 脚手架：
//! - Rust 嵌入式模板（cargo generate）
//! - ESP-IDF 新项目
//! - RP2040 Pico SDK C 模板
//! - GD32 StdPeriph 模板

use serde::{Deserialize, Serialize};

pub mod detect;
pub mod scaffold;

pub use detect::{
    ToolchainInfo, ToolchainKind, ToolchainStatus, ToolchainDetector,
};
pub use scaffold::{ScaffoldRequest, ScaffoldKind};

#[derive(Debug, thiserror::Error)]
pub enum ToolchainError {
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
    #[error("执行失败: {0}")]
    Command(String),
    #[error("工具未找到: {0}")]
    NotFound(String),
}

pub type ToolchainResult<T> = Result<T, ToolchainError>;
