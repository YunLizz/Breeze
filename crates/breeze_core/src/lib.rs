//! breeze_core — 清风 IDE 核心基础设施
//!
//! 负责：
//! - 配置管理 (AppConfig)
//! - 全局事件总线 (EventBus)
//! - 项目管理 (Project)
//! - 文件系统工具 (FsUtil)
//! - 统一错误类型 (BreezeError)
//! - Tauri 句柄封装

use std::path::PathBuf;
use std::sync::Arc;

use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tauri::AppHandle;

pub mod config;
pub mod events;
pub mod fs_util;
pub mod project;

pub use config::AppConfig;
pub use events::{Event, EventBus};
pub use project::Project;

/// 统一错误类型
#[derive(Debug, Error)]
pub enum BreezeError {
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),

    #[error("序列化错误: {0}")]
    Serde(#[from] serde_json::Error),

    #[error("配置错误: {0}")]
    Config(String),

    #[error("项目未打开")]
    NoProject,

    #[error("未找到资源: {0}")]
    NotFound(String),

    #[error("{0}")]
    Other(String),
}

pub type BreezeResult<T> = Result<T, BreezeError>;

/// 应用核心
pub struct BreezeCore {
    app: AppHandle,
    event_bus: Arc<EventBus>,
    current_project: Mutex<Option<Project>>,
    config: Mutex<AppConfig>,
}

impl BreezeCore {
    pub fn new(app: AppHandle) -> Self {
        Self {
            app,
            event_bus: Arc::new(EventBus::new()),
            current_project: Mutex::new(None),
            config: Mutex::new(AppConfig::default()),
        }
    }

    pub fn app(&self) -> &AppHandle {
        &self.app
    }

    pub fn event_bus(&self) -> &Arc<EventBus> {
        &self.event_bus
    }

    pub fn open_project(&self, path: PathBuf) -> BreezeResult<Project> {
        let project = Project::open(path)?;
        *self.current_project.lock() = Some(project.clone());
        Ok(project)
    }

    pub fn current_project(&self) -> Option<Project> {
        self.current_project.lock().clone()
    }

    pub fn config(&self) -> AppConfig {
        self.config.lock().clone()
    }

    pub fn update_config(&self, new_config: AppConfig) {
        *self.config.lock() = new_config;
    }
}

/// 轻量配置样例（供 MVP 使用）
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AppConfig {
    pub theme: Theme,
    pub editor: EditorConfig,
    pub ai: AiConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Theme {
    Dark,
    Light,
    System,
}

impl Default for Theme {
    fn default() -> Self {
        Theme::Dark
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EditorConfig {
    pub font_family: String,
    pub font_size: u32,
    pub tab_size: u32,
    pub auto_save: bool,
}

impl Default for EditorConfig {
    fn default() -> Self {
        Self {
            font_family: "JetBrains Mono, Consolas, monospace".into(),
            font_size: 14,
            tab_size: 4,
            auto_save: true,
        }
    }
}

/// AI 相关配置（模型 API key 等）
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AiConfig {
    pub providers: Vec<ModelProvider>,
    pub default_provider: Option<String>,
    pub workflows: Vec<WorkflowDef>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModelProvider {
    pub id: String,
    pub name: String,
    pub api_key: String,
    pub base_url: String,
    pub models: Vec<String>,
    pub capabilities: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkflowDef {
    pub id: String,
    pub name: String,
    pub description: String,
    pub steps: Vec<WorkflowStep>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkflowStep {
    pub id: String,
    pub name: String,
    pub provider: String,
    pub model: String,
    pub input_template: String,
    pub next_on_success: Option<String>,
    pub next_on_failure: Option<String>,
}
