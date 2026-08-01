//! 工作流引擎
//!
//! 支持用户配置 DAG 式工作流，串联多模型能力
//! 典型：写代码（DS） -> 失败/截图解读（多模态） -> 重写
//! 每个步骤可配置：输入、模型、失败步骤、成功步骤

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workflow {
    pub id: String,
    pub name: String,
    pub description: String,
    pub steps: Vec<WorkflowStep>,
    pub entry_step_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkflowStep {
    pub id: String,
    pub name: String,
    pub provider_id: String,
    pub model: String,
    /// 输入 prompt 模板，支持变量占位 {variable} 以及 {prev_output}
    pub prompt_template: String,
    /// 是否需要截图输入（用于多模态读图节点）
    #[serde(default)]
    pub require_screenshot: bool,
    /// 成功后跳转到
    pub on_success: Option<String>,
    /// 失败后跳转到
    pub on_failure: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
pub enum WorkflowStatus {
    #[default]
    Pending,
    Running { current_step: String },
    Completed { output: String },
    Failed { step: String, reason: String },
    Cancelled,
}

/// 工作流执行上下文
pub struct WorkflowExecution {
    pub workflow: Workflow,
    pub status: Mutex<WorkflowStatus>,
    pub variables: dashmap::DashMap<String, String>,
    pub step_outputs: dashmap::DashMap<String, String>,
    pub id: Uuid,
}

/// 工作流执行器（占位，后续实现状态机）
pub struct WorkflowExecutor {
    router: Arc<LLMRouter>,
    executions: dashmap::DashMap<Uuid, WorkflowExecution>,
}

impl WorkflowExecutor {
    pub fn new(router: Arc<LLMRouter>) -> Self {
        Self {
            router,
            executions: dashmap::DashMap::new(),
        }
    }

    pub async fn start(&self, workflow: Workflow, initial_vars: serde_json::Value) -> RouterResult<Uuid> {
        let id = Uuid::new_v4();
        let variables = dashmap::DashMap::new();
        if let serde_json::Value::Object(map) = initial_vars {
            for (k, v) in map {
                if let Some(s) = v.as_str() {
                    variables.insert(k, s.to_string());
                } else {
                    variables.insert(k, v.to_string());
                }
            }
        }
        let exec = WorkflowExecution {
            id,
            workflow: workflow.clone(),
            status: Mutex::new(WorkflowStatus::Running {
                current_step: workflow.entry_step_id.clone(),
            }),
            variables,
            step_outputs: dashmap::DashMap::new(),
        };
        let _ = self.executions.insert(id, exec);
        // TODO: 实际执行状态机 - MVP 占位
        Ok(id)
    }

    pub fn status(&self, id: Uuid) -> Option<WorkflowStatus> {
        self.executions
            .get(&id)
            .map(|e| e.status.lock().clone())
    }
}
