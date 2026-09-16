//! 烧录会话管理（MVP：通过外部命令执行，在 terminal 中显示进度）

use super::*;

use std::sync::Arc;
use std::sync::Mutex as StdMutex;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FlashProgressEvent {
    pub session_id: String,
    pub step: String,
    pub progress_percent: Option<f32>,
    pub message: String,
    pub is_error: bool,
    pub finished: bool,
}

pub struct FlashSession {
    pub id: String,
    pub request: FlashRequest,
    pub started_at: chrono::DateTime<chrono::Local>,
    pub events: StdMutex<Vec<FlashProgressEvent>>,
    pub finished: StdMutex<bool>,
    pub terminal_id: Option<String>,
}

pub struct FlashSessionManager {
    sessions: dashmap::DashMap<String, Arc<FlashSession>>,
}

impl FlashSessionManager {
    pub fn new() -> Self {
        Self {
            sessions: dashmap::DashMap::new(),
        }
    }

    /// MVP：启动烧录会话（仅记录请求，实际执行待 M9 填充）
    pub fn start(
        &self,
        request: FlashRequest,
        terminal_id: Option<String>,
    ) -> FlashResult<String> {
        let id = Uuid::new_v4().to_string();
        let session = Arc::new(FlashSession {
            id: id.clone(),
            request,
            started_at: chrono::Local::now(),
            events: StdMutex::new(Vec::new()),
            finished: StdMutex::new(false),
            terminal_id,
        });
        session.events.lock().unwrap().push(FlashProgressEvent {
            session_id: id.clone(),
            step: "准备".into(),
            progress_percent: None,
            message: "烧录会话已创建，等待调度执行".into(),
            is_error: false,
            finished: false,
        });
        self.sessions.insert(id.clone(), session);
        Ok(id)
    }

    pub fn list(&self) -> Vec<Arc<FlashSession>> {
        self.sessions.iter().map(|e| e.value().clone()).collect()
    }
}

impl Default for FlashSessionManager {
    fn default() -> Self {
        Self::new()
    }
}
