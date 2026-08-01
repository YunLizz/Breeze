//! 对话管理（上下文窗口管理，防止模型丢失上下文）

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Conversation {
    pub id: String,
    pub title: String,
    pub messages: Vec<ChatMessage>,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub updated_at: chrono::DateTime<chrono::Local>,
}

pub struct ConversationManager {
    convs: dashmap::DashMap<String, Conversation>,
}

impl ConversationManager {
    pub fn new() -> Self {
        Self {
            convs: dashmap::DashMap::new(),
        }
    }

    pub fn create(&self, title: impl Into<String>) -> String {
        let id = Uuid::new_v4().to_string();
        let now = chrono::Local::now();
        let conv = Conversation {
            id: id.clone(),
            title: title.into(),
            messages: Vec::new(),
            created_at: now,
            updated_at: now,
        };
        self.convs.insert(id.clone(), conv);
        id
    }

    pub fn get(&self, id: &str) -> Option<Conversation> {
        self.convs.get(id).map(|e| e.value().clone())
    }

    pub fn list(&self) -> Vec<Conversation> {
        self.convs.iter().map(|e| e.value().clone()).collect()
    }

    pub fn push(&self, id: &str, msg: ChatMessage) -> RouterResult<()> {
        let mut conv = self
            .convs
            .get_mut(id)
            .ok_or_else(|| RouterError::Other(format!("会话不存在: {}", id)))?;
        conv.messages.push(msg);
        conv.updated_at = chrono::Local::now();
        Ok(())
    }

    pub fn delete(&self, id: &str) {
        self.convs.remove(id);
    }
}

impl Default for ConversationManager {
    fn default() -> Self {
        Self::new()
    }
}
