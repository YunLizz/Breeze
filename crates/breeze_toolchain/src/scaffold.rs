//! 项目脚手架（MVP 占位，后续补每个平台的模板生成器）

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ScaffoldKind {
    RustStd,
    RustEmbeddedRp2040,
    RustEmbeddedNrf52,
    EspIdfC(String),   // (芯片型号: esp32c3/esp32s3/...)
    Rp2040PicoC,
    Gd32StdPeriph,
    GenericCppCmake,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScaffoldRequest {
    pub kind: ScaffoldKind,
    pub name: String,
    pub path: std::path::PathBuf,
    pub author: Option<String>,
}

impl ScaffoldRequest {
    pub fn generate(&self) -> ToolchainResult<()> {
        std::fs::create_dir_all(&self.path)?;
        // MVP: 写一个 README 占位，后续按 ScaffoldKind 生成完整工程
        let readme = format!(
            "# {}\n\n由清风 IDE 脚手架生成 (kind: {:?})\n\n填充内容 TODO\n",
            self.name, self.kind
        );
        std::fs::write(self.path.join("README.md"), readme)?;
        Ok(())
    }
}
