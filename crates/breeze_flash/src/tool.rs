//! 烧录工具定义

use super::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum FlashTool {
    ProbeRs,
    CargoFlash,
    Esptool,
    Picotool,
    DfuUtil,
    Openocd,
}

impl FlashTool {
    pub fn label(&self) -> &'static str {
        match self {
            FlashTool::ProbeRs => "probe-rs",
            FlashTool::CargoFlash => "cargo flash",
            FlashTool::Esptool => "esptool",
            FlashTool::Picotool => "picotool",
            FlashTool::DfuUtil => "dfu-util",
            FlashTool::Openocd => "OpenOCD",
        }
    }

    pub fn binary_name(&self) -> &'static str {
        match self {
            FlashTool::ProbeRs => "probe-rs",
            FlashTool::CargoFlash => "cargo-flash",
            FlashTool::Esptool => "esptool.py",
            FlashTool::Picotool => "picotool",
            FlashTool::DfuUtil => "dfu-util",
            FlashTool::Openocd => "openocd",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum FlashChipFamily {
    // Espressif
    Esp32,
    Esp32S2,
    Esp32S3,
    Esp32C3,
    Esp32C6,
    Esp32H2,
    // Raspberry Pi
    Rp2040,
    // STM32 (部分常见)
    Stm32F1,
    Stm32F4,
    Stm32F7,
    Stm32H7,
    Stm32G0,
    Stm32L0,
    // GD32 (兆易创新)
    Gd32F10x,
    Gd32F30x,
    Gd32F4xx,
    Gd32E23x,
    // Nordic
    Nrf52832,
    Nrf52840,
    Nrf5340,
    // 其他
    GenericCortexM,
    Custom(String),
}

impl FlashChipFamily {
    pub fn label(&self) -> String {
        match self {
            FlashChipFamily::Custom(c) => c.clone(),
            other => format!("{:?}", other),
        }
    }

    pub fn default_tool(&self) -> FlashTool {
        match self {
            FlashChipFamily::Esp32
            | FlashChipFamily::Esp32S2
            | FlashChipFamily::Esp32S3
            | FlashChipFamily::Esp32C3
            | FlashChipFamily::Esp32C6
            | FlashChipFamily::Esp32H2 => FlashTool::Esptool,
            FlashChipFamily::Rp2040 => FlashTool::ProbeRs,
            _ => FlashTool::ProbeRs,
        }
    }
}
