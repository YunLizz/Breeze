//! 配置管理

use super::*;

impl AppConfig {
    /// 从用户配置目录加载（若不存在则返回默认值）
    pub fn load() -> BreezeResult<Self> {
        let proj_dirs = directories::ProjectDirs::from("app", "breeze", "Breeze")
            .ok_or_else(|| BreezeError::Config("无法获取配置目录".into()))?;
        let config_dir = proj_dirs.config_dir().to_path_buf();
        std::fs::create_dir_all(&config_dir)?;
        let config_path = config_dir.join("config.toml");
        if config_path.exists() {
            let content = std::fs::read_to_string(&config_path)?;
            let config: AppConfig =
                toml::from_str(&content).map_err(|e| BreezeError::Config(e.to_string()))?;
            Ok(config)
        } else {
            let config = AppConfig::default();
            config.save()?;
            Ok(config)
        }
    }

    /// 保存到用户配置目录
    pub fn save(&self) -> BreezeResult<()> {
        let proj_dirs = directories::ProjectDirs::from("app", "breeze", "Breeze")
            .ok_or_else(|| BreezeError::Config("无法获取配置目录".into()))?;
        let config_dir = proj_dirs.config_dir().to_path_buf();
        std::fs::create_dir_all(&config_dir)?;
        let config_path = config_dir.join("config.toml");
        let content = toml::to_string_pretty(self)
            .map_err(|e| BreezeError::Config(format!("序列化配置失败: {}", e)))?;
        std::fs::write(&config_path, content)?;
        Ok(())
    }
}
