//! LLM Provider 抽象层
//!
//! 所有模型 API 兼容 OpenAI 兼容格式（chat/completions + SSE 流）。
//! DeepSeek、Qwen、DeepSeek 多模态网页端都可以通过此接口适配。

use super::*;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ChatRole {
    System,
    User,
    Assistant,
    Tool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: ChatRole,
    pub content: String,
    #[serde(default)]
    pub name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatRequest {
    pub model: String,
    pub messages: Vec<ChatMessage>,
    #[serde(default = "default_temp")]
    pub temperature: f32,
    #[serde(default)]
    pub max_tokens: Option<u32>,
    #[serde(default)]
    pub stream: bool,
}

fn default_temp() -> f32 {
    0.7
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatResponse {
    pub content: String,
    pub model: String,
    pub usage: Option<TokenUsage>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct TokenUsage {
    pub prompt_tokens: u32,
    pub completion_tokens: u32,
    pub total_tokens: u32,
}

/// 流式 chunk（SSE 的 data 行）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LLMChunk {
    pub delta: Option<String>,
    pub done: bool,
}

#[async_trait]
pub trait LLMProvider {
    fn id(&self) -> &str;
    fn name(&self) -> &str;
    fn capabilities(&self) -> &[String];

    async fn chat(&self, req: ChatRequest) -> RouterResult<ChatResponse>;

    /// 多模态：图片（图片 base64 + 文本）
    async fn chat_with_image(
        &self,
        _prompt: &str,
        _image_base64: &str,
        _model: &str,
    ) -> RouterResult<ChatResponse> {
        Err(RouterError::Other("此 Provider 不支持多模态".into()))
    }
}

/// OpenAI 兼容实现（最通用的 Provider，DeepSeek、Qwen、豆包等均基于此类
pub struct OpenAiCompatibleProvider {
    pub id: String,
    pub name: String,
    pub base_url: String,
    pub api_key: String,
    pub capabilities: Vec<String>,
    pub client: reqwest::Client,
}

impl OpenAiCompatibleProvider {
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        base_url: impl Into<String>,
        api_key: impl Into<String>,
        capabilities: Vec<String>,
    ) -> Self {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(120))
            .build()
            .expect("reqwest client");
        Self {
            id: id.into(),
            name: name.into(),
            base_url: base_url.into(),
            api_key: api_key.into(),
            capabilities,
            client,
        }
    }
}

#[async_trait]
impl LLMProvider for OpenAiCompatibleProvider {
    fn id(&self) -> &str {
        &self.id
    }
    fn name(&self) -> &str {
        &self.name
    }
    fn capabilities(&self) -> &[String] {
        &self.capabilities
    }

    async fn chat(&self, req: ChatRequest) -> RouterResult<ChatResponse> {
        let url = format!("{}/chat/completions", self.base_url.trim_end_matches('/'));
        let body = serde_json::json!({
            "model": req.model,
            "messages": req.messages,
            "temperature": req.temperature,
            "max_tokens": req.max_tokens,
            "stream": false,
        });
        let resp = self
            .client
            .post(&url)
            .bearer_auth(&self.api_key)
            .json(&body)
            .send()
            .await
            .map_err(|e| RouterError::Http(e.to_string()))?;
        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(RouterError::Http(format!(
                "HTTP {}: {}", status, text)));
        }
        let value: serde_json::Value = resp
            .json()
            .await
            .map_err(|e| RouterError::Http(e.to_string()))?;
        let content = value["choices"][0]["message"]["content"]
            .as_str()
            .unwrap_or("")
            .to_string();
        let model = value["model"].as_str().unwrap_or("").to_string();
        let usage = value.get("usage").and_then(|u| serde_json::from_value(u.clone()).ok());
        Ok(ChatResponse {
            content,
            model,
            usage,
        })
    }
}
