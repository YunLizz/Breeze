//! 工具链检测

use super::*;

use std::process::Command;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ToolchainKind {
    Rust,
    RustEmbedded,      // probe-rs / cargo-embed
    ArmGcc,            // arm-none-eabi-gcc 系列
    EspIdf,
    Rp2040Sdk,
    Openocd,
    Esptool,
    Picotool,
    DfuUtil,
}

impl ToolchainKind {
    pub fn label(&self) -> &'static str {
        match self {
            ToolchainKind::Rust => "Rust (rustc/cargo)",
            ToolchainKind::RustEmbedded => "Rust 嵌入式 (probe-rs)",
            ToolchainKind::ArmGcc => "ARM GCC (arm-none-eabi-gcc)",
            ToolchainKind::EspIdf => "ESP-IDF (idf.py)",
            ToolchainKind::Rp2040Sdk => "RP2040 Pico SDK",
            ToolchainKind::Openocd => "OpenOCD",
            ToolchainKind::Esptool => "esptool (ESP32)",
            ToolchainKind::Picotool => "picotool (RP2040)",
            ToolchainKind::DfuUtil => "dfu-util",
        }
    }

    fn probes(&self) -> &'static [&'static str] {
        match self {
            ToolchainKind::Rust => &["rustc", "cargo"],
            ToolchainKind::RustEmbedded => &["probe-rs", "cargo-embed", "cargo-flash"],
            ToolchainKind::ArmGcc => &["arm-none-eabi-gcc", "arm-none-eabi-objcopy"],
            ToolchainKind::EspIdf => &["idf.py"],
            ToolchainKind::Rp2040Sdk => &["cmake"],
            ToolchainKind::Openocd => &["openocd"],
            ToolchainKind::Esptool => &["esptool.py", "esptool"],
            ToolchainKind::Picotool => &["picotool"],
            ToolchainKind::DfuUtil => &["dfu-util"],
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ToolchainStatus {
    Installed,
    Partial,
    Missing,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolchainInfo {
    pub kind: ToolchainKind,
    pub status: ToolchainStatus,
    pub paths: Vec<(String, String)>, // (binary, resolved_path_or_missing)
    pub versions: Vec<(String, String)>, // (binary, version_string)
}

pub struct ToolchainDetector;

impl ToolchainDetector {
    pub fn detect_all() -> Vec<ToolchainInfo> {
        let all = [
            ToolchainKind::Rust,
            ToolchainKind::RustEmbedded,
            ToolchainKind::ArmGcc,
            ToolchainKind::EspIdf,
            ToolchainKind::Rp2040Sdk,
            ToolchainKind::Openocd,
            ToolchainKind::Esptool,
            ToolchainKind::Picotool,
            ToolchainKind::DfuUtil,
        ];
        all.iter().map(|k| Self::detect(*k)).collect()
    }

    pub fn detect(kind: ToolchainKind) -> ToolchainInfo {
        let mut paths = Vec::new();
        let mut versions = Vec::new();
        let mut found = 0u32;
        for bin in kind.probes() {
            match which::which(bin) {
                Ok(p) => {
                    paths.push(((*bin).to_string(), p.display().to_string()));
                    // 尝试拿版本号
                    let ver = Command::new(bin).arg("--version").output().ok()
                        .and_then(|o| String::from_utf8(o.stdout).ok())
                        .or_else(|| Command::new(bin).arg("-V").output().ok()
                            .and_then(|o| String::from_utf8(o.stdout).ok()))
                        .unwrap_or_default();
                    let ver = ver.lines().next().unwrap_or("").trim().to_string();
                    versions.push(((*bin).to_string(), ver));
                    found += 1;
                }
                Err(_) => {
                    paths.push(((*bin).to_string(), "MISSING".to_string()));
                }
            }
        }
        let total = kind.probes().len() as u32;
        let status = if found == 0 {
            ToolchainStatus::Missing
        } else if found == total {
            ToolchainStatus::Installed
        } else {
            ToolchainStatus::Partial
        };
        ToolchainInfo {
            kind,
            status,
            paths,
            versions,
        }
    }
}
