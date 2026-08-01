//! breeze_browser — 浏览器集成（可见 WebView + headless 截图+DOM抽取）
//!
//! 双轨设计（兼顾体验与包体）：
//! 1. 可见浏览器：复用 Tauri 自带 WebView2/WebKit，零额外体积，用户可直接浏览
//! 2. Headless 截图：按需启动 headless-chrome 或 edge --headless，用于:
//!    - 对文档/网页做截图给多模态模型解读
//!    - DOM 文本抽取（给纯文本模型）
//!
//! 多模型交叉调用链路示例：
//!   IDE 前端界面 → 调用截图 headless_browser.screenshot(webview_url)
//!   → image base64 → llm_router 调用"多模态 Provider" → 返回描述 → 给 DS 写代码
//!
//! MVP：Headless 浏览器占位（先通过注册表/where 查找 chrome/edge 路径），
//! 实现 detect + screenshot_puppeteer_style + extract_text。

use std::sync::Arc;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod headless;
pub mod capture;

pub use headless::{
    HeadlessBrowser, HeadlessBrowserInfo, BrowserBackend,
};
pub use capture::{ScreenshotFormat, DomExtractOptions};

#[derive(Debug, thiserror::Error)]
pub enum BrowserError {
    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),
    #[error("找不到浏览器可执行文件")]
    BinaryNotFound,
    #[error("网络错误: {0}")]
    Http(String),
    #[error("浏览器控制失败: {0}")]
    Control(String),
    #[error("截图失败: {0}")]
    Screenshot(String),
}

pub type BrowserResult<T> = Result<T, BrowserError>;

/// 可见浏览器页签（前端实际通过 Tauri WebView 渲染，后端只做元数据）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserTab {
    pub id: String,
    pub title: String,
    pub url: String,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub favicon: Option<String>,
}

pub struct BrowserService {
    headless: StdMutex<Option<Arc<HeadlessBrowser>>>,
    tabs: dashmap::DashMap<String, BrowserTab>,
}

use std::sync::Mutex as StdMutex;

impl BrowserService {
    pub fn new() -> Self {
        Self {
            headless: StdMutex::new(None),
            tabs: dashmap::DashMap::new(),
        }
    }

    /// 新增/更新可见 Tab
    pub fn upsert_tab(&self, title: impl Into<String>, url: impl Into<String>) -> String {
        let id = Uuid::new_v4().to_string();
        self.tabs.insert(
            id.clone(),
            BrowserTab {
                id: id.clone(),
                title: title.into(),
                url: url.into(),
                created_at: chrono::Local::now(),
                favicon: None,
            },
        );
        id
    }

    pub fn list_tabs(&self) -> Vec<BrowserTab> {
        self.tabs.iter().map(|e| e.value().clone()).collect()
    }

    pub fn close_tab(&self, id: &str) {
        self.tabs.remove(id);
    }

    pub fn headless(&self) -> Option<Arc<HeadlessBrowser>> {
        self.headless.lock().unwrap().clone()
    }

    pub fn attach_headless(&self, hb: Arc<HeadlessBrowser>) {
        *self.headless.lock().unwrap() = Some(hb);
    }
}

impl Default for BrowserService {
    fn default() -> Self {
        Self::new()
    }
}
