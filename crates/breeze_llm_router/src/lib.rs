//! breeze_llm_router — 多模型路由 + 工作流引擎
//!
//! 负责：
//! - 多 LLM Provider 抽象（openai-compatible API）
//! - 流式 SSE 响应解析
//! - 工作流 DAG 执行器（用户可配置的多模型路由）
//! - 上下文管理（对话历史 + 记忆注入）
//!
//! 交叉调用场景：DS 写代码 → 截图 → 多模态模型读图
//!
//! 注意：这是骨架实现，后续逐步填充生产级逻辑。

use std::sync::Arc;

use async_trait::async_trait;
use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod provider;
pub mod workflow;
pub mod chat;

pub use provider::{LLMProvider, ChatMessage, ChatRole, ChatRequest, ChatResponse, LLMChunk};
pub use workflow::{Workflow, WorkflowStep, WorkflowStatus, WorkflowExecutor};
pub use chat::{Conversation, ConversationManager};

/// 路由错误
#[derive(Debug, thiserror::Error)]
pub enum RouterError {
    #[error("网络请求失败: {0}")]
    Http(String),
    #[error("未找到 Provider: {0}")]
    ProviderNotFound(String),
    #[error("未找到模型: {0}")]
    ModelNotFound(String),
    #[error("流式解析失败: {0}")]
    Stream(String),
    #[error("工作流执行失败: {0}")]
    Workflow(String),
    #[error("用户取消")]
    Cancelled,
    #[error("{0}")]
    Other(String),
}

pub type RouterResult<T> = Result<T, RouterError>;

/// 路由器主入口
pub struct LLMRouter {
    providers: dashmap::DashMap<String, Arc<dyn LLMProvider + Send + Sync>>,
    workflows: dashmap::DashMap<String, Workflow>,
    conversations: ConversationManager,
    default_provider: Mutex<Option<String>>,
}

impl Default for LLMRouter {
    fn default() -> Self {
        Self::new()
    }
}

impl LLMRouter {
    pub fn new() -> Self {
        Self {
            providers: dashmap::DashMap::new(),
            workflows: dashmap::DashMap::new(),
            conversations: ConversationManager::new(),
            default_provider: Mutex::new(None),
        }
    }

    pub fn register_provider(&self, id: impl Into<String>, provider: Arc<dyn LLMProvider + Send + Sync>) {
        let id = id.into();
        if self.default_provider.lock().is_none() {
            *self.default_provider.lock() = Some(id.clone());
        }
        self.providers.insert(id, provider);
    }

    pub fn set_default_provider(&self, id: impl Into<String>) {
        *self.default_provider.lock() = Some(id.into());
    }

    pub fn register_workflow(&self, workflow: Workflow) {
        self.workflows.insert(workflow.id.clone(), workflow);
    }

    pub fn list_workflows(&self) -> Vec<Workflow> {
        self.workflows.iter().map(|w| w.value().clone()).collect()
    }

    pub fn list_providers(&self) -> Vec<String> {
        self.providers.iter().map(|p| p.value().id().to_string()).collect()
    }

    pub fn get_provider(&self, id: &str) -> RouterResult<Arc<dyn LLMProvider + Send + Sync>> {
        self.providers
            .get(id)
            .map(|e| e.value().clone())
            .ok_or_else(|| RouterError::ProviderNotFound(id.to_string()))
    }

    pub fn default_provider(&self) -> Option<String> {
        self.default_provider.lock().clone()
    }

    pub fn conversations(&self) -> &ConversationManager {
        &self.conversations
    }

    /// 最简非流式聊天（MVP）
    pub async fn chat(&self, provider_id: Option<&str>, req: ChatRequest) -> RouterResult<ChatResponse> {
        let pid = provider_id
            .map(|s| s.to_string())
            .or_else(|| self.default_provider())
            .ok_or_else(|| RouterError::ProviderNotFound("无默认 Provider".into()))?;
        let provider = self.get_provider(&pid)?;
        provider.chat(req).await
    }

    pub async fn chat_stream(&self, provider_id: Option<&str>, req: ChatRequest) -> RouterResult<()> {
        // TODO: 返回 SSE Stream，MVP 暂留占位
        let _pid = provider_id;
        let _req = req;
        Ok(())
    }
}
