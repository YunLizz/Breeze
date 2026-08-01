//! 子任务追踪器

use super::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum TaskStatus {
    Todo,
    InProgress,
    Blocked,
    Done,
    Cancelled,
}

impl TaskStatus {
    pub fn label(&self) -> &'static str {
        match self {
            TaskStatus::Todo => "待办",
            TaskStatus::InProgress => "进行中",
            TaskStatus::Blocked => "阻塞",
            TaskStatus::Done => "完成",
            TaskStatus::Cancelled => "取消",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: Uuid,
    pub project_id: String,
    pub phase: Option<SDLCPhase>,
    pub title: String,
    pub description: Option<String>,
    pub status: TaskStatus,
    pub priority: u8, // 0-5, 5 最高
    pub owner: Option<String>,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub updated_at: chrono::DateTime<chrono::Local>,
    pub completed_at: Option<chrono::DateTime<chrono::Local>>,
    pub estimated_minutes: Option<u32>,
    pub tags: Vec<String>,
}

pub struct TaskTracker {
    tasks: dashmap::DashMap<Uuid, Task>,
}

impl TaskTracker {
    pub fn new() -> Self {
        Self {
            tasks: dashmap::DashMap::new(),
        }
    }

    pub fn create(&self, project_id: impl Into<String>, title: impl Into<String>) -> Uuid {
        let id = Uuid::new_v4();
        let now = chrono::Local::now();
        self.tasks.insert(
            id,
            Task {
                id,
                project_id: project_id.into(),
                phase: None,
                title: title.into(),
                description: None,
                status: TaskStatus::Todo,
                priority: 3,
                owner: None,
                created_at: now,
                updated_at: now,
                completed_at: None,
                estimated_minutes: None,
                tags: Vec::new(),
            },
        );
        id
    }

    pub fn update<F: FnOnce(&mut Task)>(&self, id: Uuid, f: F) -> MemoryResult<()> {
        let mut entry = self
            .tasks
            .get_mut(&id)
            .ok_or_else(|| MemoryError::NotFound(format!("任务 {}", id)))?;
        f(entry.value_mut());
        entry.updated_at = chrono::Local::now();
        if entry.status == TaskStatus::Done && entry.completed_at.is_none() {
            entry.completed_at = Some(chrono::Local::now());
        }
        Ok(())
    }

    pub fn list_by_project(&self, project_id: &str) -> Vec<Task> {
        let mut list: Vec<Task> = self
            .tasks
            .iter()
            .filter(|e| e.value().project_id == project_id)
            .map(|e| e.value().clone())
            .collect();
        list.sort_by(|a, b| {
            b.priority
                .cmp(&a.priority)
                .then_with(|| a.created_at.cmp(&b.created_at))
        });
        list
    }

    pub fn stats(&self, project_id: &str) -> TaskStats {
        let mut stats = TaskStats::default();
        for e in self.tasks.iter() {
            let t = e.value();
            if t.project_id != project_id {
                continue;
            }
            stats.total += 1;
            match t.status {
                TaskStatus::Todo => stats.todo += 1,
                TaskStatus::InProgress => stats.in_progress += 1,
                TaskStatus::Blocked => stats.blocked += 1,
                TaskStatus::Done => stats.done += 1,
                TaskStatus::Cancelled => stats.cancelled += 1,
            }
        }
        stats
    }
}

impl Default for TaskTracker {
    fn default() -> Self {
        Self::new()
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct TaskStats {
    pub total: u32,
    pub todo: u32,
    pub in_progress: u32,
    pub blocked: u32,
    pub done: u32,
    pub cancelled: u32,
}
