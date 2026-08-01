//! 终端管理器：维护所有活动终端实例

use super::*;

use std::sync::{mpsc, Mutex as StdMutex};

pub struct TerminalManager {
    instances: dashmap::DashMap<String, Arc<TerminalInstance>>,
    event_tx: mpsc::Sender<TerminalOutput>,
    event_rx: StdMutex<mpsc::Receiver<TerminalOutput>>,
}

impl TerminalManager {
    pub fn new() -> Self {
        let (tx, rx) = mpsc::channel::<TerminalOutput>();
        Self {
            instances: dashmap::DashMap::new(),
            event_tx: tx,
            event_rx: StdMutex::new(rx),
        }
    }

    pub fn create(
        &self,
        kind: TerminalKind,
        title: impl Into<String>,
        size: TerminalSize,
        working_dir: Option<&std::path::Path>,
        shell: Option<&str>,
    ) -> TerminalResult<String> {
        let inst = TerminalInstance::spawn(
            kind,
            title.into(),
            size,
            self.event_tx.clone(),
            working_dir,
            shell,
        )?;
        let id = inst.id.clone();
        self.instances.insert(id.clone(), inst);
        Ok(id)
    }

    pub fn list(&self) -> Vec<TerminalInfo> {
        self.instances.iter().map(|e| e.value().info()).collect()
    }

    pub fn write(&self, id: &str, data: &[u8]) -> TerminalResult<()> {
        let inst = self
            .instances
            .get(id)
            .ok_or_else(|| TerminalError::NotFound(id.to_string()))?;
        inst.write(data)
    }

    pub fn close(&self, id: &str) {
        self.instances.remove(id);
    }

    /// 轮询获取新输出（MVP 用 channel 轮询，后续可换成事件总线直接推送）
    pub fn try_recv_output(&self) -> Option<TerminalOutput> {
        self.event_rx.lock().unwrap().try_recv().ok()
    }
}

impl Default for TerminalManager {
    fn default() -> Self {
        Self::new()
    }
}
