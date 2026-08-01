//! breeze_flash — 嵌入式烧录工具集成
//!
//! 支持：
//! - probe-rs (cargo flash/probe-rs-cli) → RP2040, nRF5x, STM32, GD32
//! - esptool.py → ESP32 系列
//! - picotool → RP2040
//! - dfu-util → STM32/通用 DFU
//! - openocd → 通用 JTAG/SWD
//!
//! MVP：通过 breeze_terminal 输出烧录过程，实际命令走系统已安装工具。

use serde::{Deserialize, Serialize};

pub mod tool;
pub mod process;

pub use tool::{FlashTool, FlashChipFamily};
pub use process::{FlashSession, FlashSessionManager, FlashProgressEvent};

#[derive(Debug, thiserror::Error)]
pub enum FlashError {
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
    #[error("烧录工具未找到: {0}")]
    ToolNotFound(String),
    #[error("参数错误: {0}")]
    BadArg(String),
}

pub type FlashResult<T> = Result<T, FlashError>;

/// 烧录请求
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FlashRequest {
    pub tool: FlashTool,
    pub chip: FlashChipFamily,
    pub firmware_path: std::path::PathBuf,
    /// 可选：擦除整片芯片
    pub erase: bool,
    /// 可选：烧录后复位
    pub reset_after: bool,
    /// ESP32：串口名
    pub serial_port: Option<String>,
    /// ESP32：波特率（默认 921600）
    pub baud: Option<u32>,
    /// probe-rs：probe ID（默认自动）
    pub probe_id: Option<String>,
}
