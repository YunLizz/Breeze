//! breeze_memory — 长期记忆 + SDLC 流程状态机
//!
//! 核心目标：解决对话中 AI 忘记 "当前 SDLC 推进到哪一步" 的问题。
//!
//! 组成：
//! 1. KnowledgeStore: 项目相关长期记忆（文件摘要、关键决策、错误修复记录）
//! 2. SDLCState: 软件开发流程状态机（需求→设计→开发→测试→审查→上线→复盘）
//! 3. TaskTracker: 每个 SDLC 阶段下的子任务清单与完成度
//! 4. Embedding 检索：预留接口，MVP 阶段用全文+标签搜索

use std::sync::Arc;

use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod sdlc;
pub mod task;
pub mod knowledge;

pub use sdlc::{
    SDLCPhase, SDLCMilestone, SDLCState, SDLCManager,
    PhaseTransition,
};
pub use task::{Task, TaskStatus, TaskTracker};
pub use knowledge::{KnowledgeItem, KnowledgeStore, KnowledgeTag};

/// 记忆系统错误
#[derive(Debug, thiserror::Error)]
pub enum MemoryError {
    #[error("SQL 错误: {0}")]
    Sql(String),
    #[error("未找到: {0}")]
    NotFound(String),
    #[error("状态机转移非法: {0}")]
    InvalidTransition(String),
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
}

pub type MemoryResult<T> = Result<T, MemoryError>;

/// 记忆主入口
pub struct MemorySystem {
    pub sdlc: SDLCManager,
    pub tasks: TaskTracker,
    pub knowledge: KnowledgeStore,
    db_path: std::path::PathBuf,
}

impl MemorySystem {
    pub async fn new(project_root: Option<&std::path::Path>) -> MemoryResult<Self> {
        let proj_dirs = directories::ProjectDirs::from("app", "breeze", "Breeze").unwrap();
        let db_dir = proj_dirs.data_local_dir().to_path_buf();
        std::fs::create_dir_all(&db_dir)?;
        let db_path = db_dir.join("breeze-memory.db");
        Ok(Self {
            sdlc: SDLCManager::new(),
            tasks: TaskTracker::new(),
            knowledge: KnowledgeStore::new(),
            db_path,
        })
    }

    pub fn db_path(&self) -> &std::path::Path {
        &self.db_path
    }
}
