//! Headless 浏览器探测与启动（MVP 占位，后续接入 thirtyfour / chromiumoxide）

use super::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum BrowserBackend {
    Chrome,
    Edge,
    Chromium,
    Brave,
}

impl BrowserBackend {
    pub fn label(&self) -> &'static str {
        match self {
            BrowserBackend::Chrome => "Google Chrome",
            BrowserBackend::Edge => "Microsoft Edge",
            BrowserBackend::Chromium => "Chromium",
            BrowserBackend::Brave => "Brave",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HeadlessBrowserInfo {
    pub backend: BrowserBackend,
    pub path: String,
    pub version: Option<String>,
    pub debugging_port: u16,
}

pub struct HeadlessBrowser {
    pub info: HeadlessBrowserInfo,
    pub child: StdMutex<Option<std::process::Child>>,
}

impl HeadlessBrowser {
    /// 在常见位置查找浏览器（MVP：Windows only，Linux/macOS 后续补）
    pub fn detect() -> Vec<HeadlessBrowserInfo> {
        let mut results = Vec::new();
        if cfg!(windows) {
            let candidates: &[(BrowserBackend, &[&str])] = &[
                (
                    BrowserBackend::Chrome,
                    &[
                        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                    ],
                ),
                (
                    BrowserBackend::Edge,
                    &[
                        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                    ],
                ),
                (
                    BrowserBackend::Brave,
                    &[
                        r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe",
                    ],
                ),
            ];
            for (backend, paths) in candidates {
                for p in *paths {
                    if std::path::Path::new(p).exists() {
                        let version = Self::probe_version(p).ok();
                        results.push(HeadlessBrowserInfo {
                            backend: *backend,
                            path: p.to_string(),
                            version,
                            debugging_port: 9222,
                        });
                        break;
                    }
                }
            }
        }
        results
    }

    fn probe_version(path: &str) -> BrowserResult<String> {
        let out = std::process::Command::new(path)
            .arg("--version")
            .output()
            .map_err(|_| BrowserError::BinaryNotFound)?;
        let text = String::from_utf8_lossy(&out.stdout).to_string();
        Ok(text.trim().to_string())
    }

    /// 启动一个 headless 实例（MVP：只启动进程，后续接入 DevTools Protocol / 第三方 crate）
    pub fn launch(info: HeadlessBrowserInfo) -> BrowserResult<Arc<Self>> {
        let child = std::process::Command::new(&info.path)
            .arg(format!("--headless=new"))
            .arg(format!("--remote-debugging-port={}", info.debugging_port))
            .arg("--disable-gpu")
            .arg("--hide-scrollbars")
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::piped())
            .spawn()?;
        Ok(Arc::new(Self {
            info,
            child: StdMutex::new(Some(child)),
        }))
    }

    pub fn stop(&self) -> BrowserResult<()> {
        if let Some(mut c) = self.child.lock().unwrap().take() {
            let _ = c.kill();
            let _ = c.wait();
        }
        Ok(())
    }
}
