//! 知识库：项目相关长期记忆
//!
//! MVP: 内存 HashMap + 标签/全文搜索
//! 后续: SQLite + Embedding 向量检索

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeTag(pub String);

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeItem {
    pub id: Uuid,
    pub project_id: String,
    pub title: String,
    pub content: String,
    pub source: KnowledgeSource,
    pub tags: Vec<String>,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub updated_at: chrono::DateTime<chrono::Local>,
    pub related_files: Vec<String>,
    pub related_tasks: Vec<Uuid>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum KnowledgeSource {
    ChatSummary,     // 对话总结
    FileSummary,     // 文件摘要
    FixRecord,       // Bug 修复记录
    DesignDoc,       // 设计文档片段
    UserNote,        // 用户手写笔记
    Decision,        // 关键决策记录
    Other(String),
}

pub struct KnowledgeStore {
    items: dashmap::DashMap<Uuid, KnowledgeItem>,
}

impl KnowledgeStore {
    pub fn new() -> Self {
        Self {
            items: dashmap::DashMap::new(),
        }
    }

    pub fn add(&self, item: KnowledgeItem) {
        self.items.insert(item.id, item);
    }

    pub fn create(
        &self,
        project_id: impl Into<String>,
        title: impl Into<String>,
        content: impl Into<String>,
        source: KnowledgeSource,
    ) -> Uuid {
        let id = Uuid::new_v4();
        let now = chrono::Local::now();
        let item = KnowledgeItem {
            id,
            project_id: project_id.into(),
            title: title.into(),
            content: content.into(),
            source,
            tags: Vec::new(),
            created_at: now,
            updated_at: now,
            related_files: Vec::new(),
            related_tasks: Vec::new(),
        };
        self.items.insert(id, item);
        id
    }

    pub fn search(&self, project_id: &str, keyword: &str) -> Vec<KnowledgeItem> {
        let kw = keyword.to_lowercase();
        let mut hits: Vec<KnowledgeItem> = self
            .items
            .iter()
            .filter(|e| {
                let i = e.value();
                if i.project_id != project_id {
                    return false;
                }
                i.title.to_lowercase().contains(&kw)
                    || i.content.to_lowercase().contains(&kw)
                    || i.tags.iter().any(|t| t.to_lowercase().contains(&kw))
            })
            .map(|e| e.value().clone())
            .collect();
        hits.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        hits
    }

    pub fn list_by_project(&self, project_id: &str) -> Vec<KnowledgeItem> {
        let mut list: Vec<KnowledgeItem> = self
            .items
            .iter()
            .filter(|e| e.value().project_id == project_id)
            .map(|e| e.value().clone())
            .collect();
        list.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        list
    }
}

impl Default for KnowledgeStore {
    fn default() -> Self {
        Self::new()
    }
}
