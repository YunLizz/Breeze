//! 多 Agent 调度器（基于 tokio 多线程运行时）

use super::*;

pub struct AgentScheduler {
    agents: dashmap::DashMap<AgentId, Arc<Agent>>,
    runs: dashmap::DashMap<Uuid, AgentRun>,
    tools: Arc<ToolRegistry>,
}

impl AgentScheduler {
    pub fn new(tools: Arc<ToolRegistry>) -> Self {
        Self {
            agents: dashmap::DashMap::new(),
            runs: dashmap::DashMap::new(),
            tools,
        }
    }

    pub fn register_agent(&self, agent: Agent) {
        let id = agent.id.clone();
        self.agents.insert(id, Arc::new(agent));
    }

    pub fn list_agents(&self) -> Vec<Arc<Agent>> {
        self.agents.iter().map(|e| e.value().clone()).collect()
    }

    pub fn get(&self, id: &AgentId) -> Option<Arc<Agent>> {
        self.agents.get(id).map(|e| e.value().clone())
    }

    /// 启动一个 Agent 任务（MVP：创建 run，后续 step 函数执行实际调度）
    pub async fn start(&self, agent_id: &AgentId, prompt: String) -> AgentResult<Uuid> {
        let agent = self
            .get(agent_id)
            .ok_or_else(|| AgentError::NotFound(agent_id.clone()))?;
        let run_id = Uuid::new_v4();
        let run = AgentRun {
            id: run_id,
            agent_id: agent.id.clone(),
            started_at: chrono::Local::now(),
            finished_at: None,
            status: AgentStatus::Running,
            steps: vec![AgentStep::Thought { text: format!("用户任务: {}", prompt) }],
        };
        self.runs.insert(run_id, run);
        *agent.status.lock() = AgentStatus::Running;
        Ok(run_id)
    }

    pub fn stop(&self, agent_id: &AgentId) {
        if let Some(agent) = self.agents.get(agent_id) {
            *agent.status.lock() = AgentStatus::Stopped;
        }
    }

    pub fn run_status(&self, run_id: &Uuid) -> Option<AgentRun> {
        self.runs.get(run_id).map(|e| e.value().clone())
    }
}
