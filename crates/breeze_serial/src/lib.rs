//! breeze_serial — 串口监视器（ESP32/RP2040/GD32 调试核心）
//!
//! 负责：
//! - 枚举可用串口
//! - 打开/关闭串口（波特率、数据位、校验、停止位）
//! - 后台读写线，输出事件到 EventBus
//! - 文本解码（UTF-8 容错，支持换行切行）

use std::sync::Arc;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use serialport::SerialPort;
use uuid::Uuid;

pub mod monitor;

pub use monitor::SerialManager;

#[derive(Debug, thiserror::Error)]
pub enum SerialError {
    #[error("串口错误: {0}")]
    Port(String),
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
    #[error("串口未找到: {0}")]
    NotFound(String),
}

pub type SerialResult<T> = Result<T, SerialError>;

impl From<serialport::Error> for SerialError {
    fn from(e: serialport::Error) -> Self {
        SerialError::Port(e.to_string())
    }
}

/// 串口参数
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct SerialParams {
    pub baud_rate: u32,
    pub data_bits: DataBits,
    pub flow_control: FlowControl,
    pub parity: Parity,
    pub stop_bits: StopBits,
    pub timeout_ms: u64,
}

impl Default for SerialParams {
    fn default() -> Self {
        // 嵌入式常用：115200 8N1
        Self {
            baud_rate: 115200,
            data_bits: DataBits::Eight,
            flow_control: FlowControl::None,
            parity: Parity::None,
            stop_bits: StopBits::One,
            timeout_ms: 1000,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum DataBits {
    Five,
    Six,
    Seven,
    Eight,
}

impl From<DataBits> for serialport::DataBits {
    fn from(v: DataBits) -> Self {
        match v {
            DataBits::Five => serialport::DataBits::Five,
            DataBits::Six => serialport::DataBits::Six,
            DataBits::Seven => serialport::DataBits::Seven,
            DataBits::Eight => serialport::DataBits::Eight,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum FlowControl {
    None,
    Software,
    Hardware,
}

impl From<FlowControl> for serialport::FlowControl {
    fn from(v: FlowControl) -> Self {
        match v {
            FlowControl::None => serialport::FlowControl::None,
            FlowControl::Software => serialport::FlowControl::Software,
            FlowControl::Hardware => serialport::FlowControl::Hardware,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Parity {
    None,
    Odd,
    Even,
}

impl From<Parity> for serialport::Parity {
    fn from(v: Parity) -> Self {
        match v {
            Parity::None => serialport::Parity::None,
            Parity::Odd => serialport::Parity::Odd,
            Parity::Even => serialport::Parity::Even,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum StopBits {
    One,
    Two,
}

impl From<StopBits> for serialport::StopBits {
    fn from(v: StopBits) -> Self {
        match v {
            StopBits::One => serialport::StopBits::One,
            StopBits::Two => serialport::StopBits::Two,
        }
    }
}

/// 枚举信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerialPortInfo {
    pub port_name: String,
    pub port_type: String,
    pub manufacturer: Option<String>,
    pub product: Option<String>,
    pub serial_number: Option<String>,
    pub usb_vid: Option<u16>,
    pub usb_pid: Option<u16>,
}

/// 打开状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerialSessionInfo {
    pub id: String,
    pub port: String,
    pub params: SerialParams,
    pub opened_at: chrono::DateTime<chrono::Local>,
    pub bytes_read: u64,
    pub bytes_written: u64,
}
