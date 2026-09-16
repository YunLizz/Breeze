//! Agent 定义

use super::*;

pub type AgentId = String;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum AgentStatus {
    Idle,
    Running,
    WaitingToolResult,
    Paused,
    Completed,
    Failed,
    Stopped,
}

impl AgentStatus {
    pub fn label(&self) -> &'static str {
        match self {
            AgentStatus::Idle => "待启动",
            AgentStatus::Running => "运行中",
            AgentStatus::WaitingToolResult => "等待工具返回",
            AgentStatus::Paused => "已暂停",
            AgentStatus::Completed => "完成",
            AgentStatus::Failed => "失败",
            AgentStatus::Stopped => "已停止",
        }
    }
}

/// Agent 执行的一步（LLM 产出或工具调用）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AgentStep {
    Thought { text: String },
    ToolCall(ToolCall),
    ToolResult(ToolResult),
    FinalAnswer { text: String },
    Error { message: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentRun {
    pub id: Uuid,
    pub agent_id: AgentId,
    pub started_at: chrono::DateTime<chrono::Local>,
    pub finished_at: Option<chrono::DateTime<chrono::Local>>,
    pub status: AgentStatus,
    pub steps: Vec<AgentStep>,
}

#[derive(Debug)]
pub struct Agent {
    pub id: AgentId,
    pub name: String,
    pub description: String,
    pub system_prompt: String,
    pub available_tools: Vec<String>,
    pub status: parking_lot::Mutex<AgentStatus>,
}

impl Clone for Agent {
    fn clone(&self) -> Self {
        Self {
            id: self.id.clone(),
            name: self.name.clone(),
            description: self.description.clone(),
            system_prompt: self.system_prompt.clone(),
            available_tools: self.available_tools.clone(),
            status: parking_lot::Mutex::new(*self.status.lock()),
        }
    }
}

impl Agent {
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        description: impl Into<String>,
        system_prompt: impl Into<String>,
        available_tools: Vec<String>,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            description: description.into(),
            system_prompt: system_prompt.into(),
            available_tools,
            status: parking_lot::Mutex::new(AgentStatus::Idle),
        }
    }
}
