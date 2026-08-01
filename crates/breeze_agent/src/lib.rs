//! breeze_agent — 多线程 AI Agent 任务调度 + 工具调用闭环
//!
//! 负责：
//! - Agent 生命周期（start / step / stop）
//! - 工具调用：LLM 选择工具 → Agent 执行 → 结果回喂 LLM
//! - 多 Agent 并行（tokio 任务）
//! - 长线任务断点续跑（通过 memory 记录进度）
//!
//! 工具目录（对应各 crate 能力）：
//!  - fs.read / fs.write / fs.ls
//!  - terminal.run / terminal.write
//!  - serial.list / serial.open / serial.write
//!  - flash.start / flash.status
//!  - browser.navigate / browser.screenshot / browser.fetch
//!  - llm.chat / llm.workflow
//!  - memory.recall / memory.store / memory.sdlc
//!  - toolchain.detect / toolchain.scaffold

use std::sync::Arc;
use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod agent;
pub mod tools;
pub mod scheduler;

pub use agent::{Agent, AgentId, AgentStatus, AgentStep, AgentRun};
pub use tools::{Tool, ToolCall, ToolResult, ToolRegistry, ToolContext};
pub use scheduler::AgentScheduler;

#[derive(Debug, thiserror::Error)]
pub enum AgentError {
    #[error("工具调用失败: {0}")]
    Tool(String),
    #[error("LLM 路由失败: {0}")]
    LLM(String),
    #[error("未找到 Agent: {0}")]
    NotFound(String),
    #[error("调度器未启动")]
    SchedulerStopped,
    #[error("{0}")]
    Other(String),
}

pub type AgentResult<T> = Result<T, AgentError>;
