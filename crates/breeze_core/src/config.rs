//! 配置管理

use super::*;
pub use super::AppConfig;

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

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> AppConfig {
        let mut cfg = AppConfig::default();
        cfg.theme = Theme::System;
        cfg.editor.font_size = 16;
        cfg.workspace.show_hidden_files = true;
        cfg.workspace.last_project = Some("d:\\Code\\demo".into());
        cfg.ai.providers.push(ModelProvider {
            id: "deepseek".into(),
            name: "DeepSeek".into(),
            api_key: "sk-xxx".into(),
            base_url: "https://api.deepseek.com".into(),
            models: vec!["deepseek-chat".into()],
            capabilities: vec!["text".into()],
        });
        cfg
    }

    #[test]
    fn toml_roundtrip_keeps_values() {
        let cfg = sample();
        let text = toml::to_string_pretty(&cfg).unwrap();
        assert!(text.contains("fontSize = 16"), "配置文件应为 camelCase: {}", text);
        assert!(text.contains("lastProject"));
        let back: AppConfig = toml::from_str(&text).unwrap();
        assert_eq!(back.editor.font_size, 16);
        assert_eq!(back.workspace.last_project.as_deref(), Some("d:\\Code\\demo"));
        assert_eq!(back.ai.providers[0].base_url, "https://api.deepseek.com");
    }

    #[test]
    fn json_payload_matches_frontend_camel_case() {
        let json = serde_json::to_string(&sample()).unwrap();
        for key in ["\"fontSize\"", "\"tabSize\"", "\"autoSave\"", "\"showHiddenFiles\"", "\"baseUrl\"", "\"apiKey\""] {
            assert!(json.contains(key), "IPC JSON 缺少字段 {}: {}", key, json);
        }
        // 主题枚举必须与前端 ThemeName 联合类型一致
        assert!(json.contains("\"theme\":\"system\""));
    }
}

