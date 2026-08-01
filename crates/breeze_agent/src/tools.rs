//! 工具注册表与 ToolContext

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolCall {
    pub id: String,
    pub tool_name: String,
    pub arguments: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolResult {
    pub call_id: String,
    pub success: bool,
    pub data: serde_json::Value,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone)]
pub struct ToolContext {
    // 后端各子系统的引用（运行时通过 Arc 注入，MVP 占位）
    pub event_bus: Option<Arc<breeze_core::events::EventBus>>,
}

impl Default for ToolContext {
    fn default() -> Self {
        Self { event_bus: None }
    }
}

#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn schema(&self) -> serde_json::Value; // JSON Schema of arguments

    async fn call(&self, ctx: &ToolContext, args: serde_json::Value) -> ToolResult;
}

pub struct ToolRegistry {
    tools: dashmap::DashMap<String, Arc<dyn Tool>>,
}

impl ToolRegistry {
    pub fn new() -> Self {
        Self {
            tools: dashmap::DashMap::new(),
        }
    }

    pub fn register(&self, tool: Arc<dyn Tool>) {
        self.tools.insert(tool.name().to_string(), tool);
    }

    pub fn list(&self) -> Vec<(String, String)> {
        self.tools
            .iter()
            .map(|e| (e.key().clone(), e.value().description().to_string()))
            .collect()
    }

    pub async fn call(&self, ctx: &ToolContext, call: &ToolCall) -> ToolResult {
        let tool = match self.tools.get(&call.tool_name) {
            Some(t) => t.value().clone(),
            None => {
                return ToolResult {
                    call_id: call.id.clone(),
                    success: false,
                    data: serde_json::Value::Null,
                    error_message: Some(format!("未知工具: {}", call.tool_name)),
                }
            }
        };
        tool.call(ctx, call.arguments.clone()).await
    }
}

impl Default for ToolRegistry {
    fn default() -> Self {
        Self::new()
    }
}
