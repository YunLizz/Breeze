//! 终端实例封装（PTY 读写）

use super::*;

use portable_pty::{CommandBuilder, NativePtySystem, PtySize, PtySystem};
use std::io::Write;
use std::sync::{mpsc, Mutex as StdMutex};

pub struct TerminalInstance {
    pub id: String,
    pub kind: TerminalKind,
    pub title: String,
    pub size: StdMutex<TerminalSize>,
    pub created_at: chrono::DateTime<chrono::Local>,
    pub exit_code: StdMutex<Option<i32>>,
    writer: StdMutex<Box<dyn Write + Send>>,
    pub event_tx: mpsc::Sender<TerminalOutput>,
}

impl TerminalInstance {
    /// 创建新 shell 终端（MVP 版本，Windows 默认 PowerShell，其他默认 bash）
    pub fn spawn(
        kind: TerminalKind,
        title: String,
        size: TerminalSize,
        event_tx: mpsc::Sender<TerminalOutput>,
        working_dir: Option<&std::path::Path>,
        shell: Option<&str>,
    ) -> TerminalResult<Arc<Self>> {
        let pty_system = NativePtySystem::default();
        let pair = pty_system
            .openpty(PtySize {
                rows: size.rows,
                cols: size.cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| TerminalError::Pty(e.to_string()))?;

        let (shell_cmd, args): (String, Vec<String>) = if let Some(s) = shell {
            (s.to_string(), Vec::new())
        } else if cfg!(windows) {
            ("powershell.exe".to_string(), vec!["-NoLogo".to_string()])
        } else if cfg!(target_os = "macos") {
            ("/bin/zsh".to_string(), Vec::new())
        } else {
            ("/bin/bash".to_string(), Vec::new())
        };

        let mut cmd = CommandBuilder::new(shell_cmd);
        for a in args {
            cmd.arg(a);
        }
        if let Some(cwd) = working_dir {
            cmd.cwd(cwd);
        }
        // 继承父进程环境变量（保证 PATH / cargo / rustc 可用）
        cmd.env("TERM", "xterm-256color");

        let child = pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| TerminalError::Pty(e.to_string()))?;

        let id = Uuid::new_v4().to_string();
        let created_at = chrono::Local::now();
        let reader = pair.master.try_clone_reader().map_err(|e| TerminalError::Pty(e.to_string()))?;
        let writer = pair.master.take_writer().map_err(|e| TerminalError::Pty(e.to_string()))?;

        let inst = Arc::new(Self {
            id: id.clone(),
            kind,
            title,
            size: StdMutex::new(size),
            created_at,
            exit_code: StdMutex::new(None),
            writer: StdMutex::new(writer),
            event_tx: event_tx.clone(),
        });

        // 输出读取线程
        let inst_clone = inst.clone();
        std::thread::spawn(move || {
            use std::io::Read;
            let mut buf = [0u8; 4096];
            let mut reader = reader;
            loop {
                match reader.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let data = String::from_utf8_lossy(&buf[..n]).to_string();
                        let out = TerminalOutput {
                            terminal_id: id.clone(),
                            data,
                            timestamp: chrono::Local::now(),
                        };
                        if inst_clone.event_tx.send(out).is_err() {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
        });

        // 等待退出
        let inst_clone = inst.clone();
        std::thread::spawn(move || {
            let mut child = child;
            if let Ok(status) = child.wait() {
                *inst_clone.exit_code.lock().unwrap() = status.success().then_some(0).or(Some(1));
            }
        });

        Ok(inst)
    }

    pub fn info(&self) -> TerminalInfo {
        TerminalInfo {
            id: self.id.clone(),
            kind: self.kind,
            title: self.title.clone(),
            size: *self.size.lock().unwrap(),
            created_at: self.created_at,
            exited: self.exit_code.lock().unwrap().is_some(),
            exit_code: *self.exit_code.lock().unwrap(),
        }
    }

    /// 写入（用户输入）
    pub fn write(&self, data: &[u8]) -> TerminalResult<()> {
        let mut writer = self.writer.lock().unwrap();
        writer.write_all(data).map_err(Into::into)
    }
}
