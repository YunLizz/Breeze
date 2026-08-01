//! 截图 / DOM 抽取工具（MVP：占位，后续通过 CDP 实现）

use super::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ScreenshotFormat {
    Png,
    Jpeg(u8), // quality
    Webp(u8),
}

impl Default for ScreenshotFormat {
    fn default() -> Self {
        ScreenshotFormat::Png
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DomExtractOptions {
    pub include_links: bool,
    pub include_images: bool,
    pub remove_scripts: bool,
    pub remove_styles: bool,
    pub max_text_length: Option<u32>,
}

impl Default for DomExtractOptions {
    fn default() -> Self {
        Self {
            include_links: true,
            include_images: true,
            remove_scripts: true,
            remove_styles: true,
            max_text_length: Some(20000),
        }
    }
}

/// 对可见 WebView 的截图请求（前端 Canvas 截图后返回 base64，后端只做接口定义）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScreenshotResult {
    pub image_base64: String,
    pub format: ScreenshotFormat,
    pub width: u32,
    pub height: u32,
    pub size_bytes: usize,
}

/// 通过 reqwest 直接抓取 URL 的 HTML 文本（不执行 JS，MVP 用）
pub async fn fetch_text_html(url: &str) -> BrowserResult<String> {
    let resp = reqwest::get(url)
        .await
        .map_err(|e| BrowserError::Http(e.to_string()))?;
    if !resp.status().is_success() {
        return Err(BrowserError::Http(format!("HTTP {}", resp.status())));
    }
    let text = resp.text().await.map_err(|e| BrowserError::Http(e.to_string()))?;
    Ok(text)
}
