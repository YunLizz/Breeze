//! 简单的订阅/发布事件总线

use super::*;

use dashmap::DashMap;
use std::sync::atomic::{AtomicU64, Ordering};

pub type ListenerId = u64;

pub type EventHandler = Box<dyn Fn(&Event) -> BreezeResult<()> + Send + Sync + 'static>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Event {
    /// 项目打开
    ProjectOpened { path: PathBuf },
    /// 文件变更
    FileChanged { path: PathBuf },
    /// 终端输出
    TerminalOutput { terminal_id: String, data: String },
    /// LLM 流式消息
    LlmChunk { conversation_id: String, text: String },
    /// LLM 完成
    LlmComplete { conversation_id: String },
    /// 串口输出
    SerialOutput { port: String, data: Vec<u8> },
    /// 自定义事件
    Custom { tag: String, payload: serde_json::Value },
}

pub struct EventBus {
    listeners: DashMap<ListenerId, EventHandler>,
    next_id: AtomicU64,
}

impl EventBus {
    pub fn new() -> Self {
        Self {
            listeners: DashMap::new(),
            next_id: AtomicU64::new(1),
        }
    }

    pub fn subscribe(&self, handler: EventHandler) -> ListenerId {
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        self.listeners.insert(id, handler);
        id
    }

    pub fn unsubscribe(&self, id: ListenerId) {
        self.listeners.remove(&id);
    }

    pub fn emit(&self, event: &Event) {
        for entry in self.listeners.iter() {
            let (_, handler) = entry.pair();
            if let Err(e) = handler(event) {
                tracing::warn!("事件监听器错误: {}", e);
            }
        }
    }
}

impl Default for EventBus {
    fn default() -> Self {
        Self::new()
    }
}

impl std::fmt::Debug for EventBus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("EventBus")
            .field("listeners", &self.listeners.len())
            .finish()
    }
}
