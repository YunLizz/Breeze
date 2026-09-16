//! 串口监视器管理器

use super::*;

use std::io::{Read, Write};
use std::sync::{mpsc, Mutex as StdMutex};

pub struct SerialSession {
    pub id: String,
    pub port_name: String,
    pub params: SerialParams,
    pub opened_at: chrono::DateTime<chrono::Local>,
    pub bytes_read: StdMutex<u64>,
    pub bytes_written: StdMutex<u64>,
    writer: StdMutex<Box<dyn SerialPort>>,
    pub event_tx: mpsc::Sender<SerialEvent>,
    pub stop_tx: StdMutex<Option<mpsc::Sender<()>>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SerialEvent {
    Data { session_id: String, data: Vec<u8>, text: String },
    Error { session_id: String, message: String },
    Closed { session_id: String },
}

pub struct SerialManager {
    sessions: dashmap::DashMap<String, Arc<SerialSession>>,
    event_tx: mpsc::Sender<SerialEvent>,
    event_rx: StdMutex<mpsc::Receiver<SerialEvent>>,
}

impl SerialManager {
    pub fn new() -> Self {
        let (tx, rx) = mpsc::channel();
        Self {
            sessions: dashmap::DashMap::new(),
            event_tx: tx,
            event_rx: StdMutex::new(rx),
        }
    }

    /// 枚举可用串口
    pub fn list_ports() -> Vec<SerialPortInfo> {
        match serialport::available_ports() {
            Ok(ports) => ports
                .into_iter()
                .map(|p| {
                    let (manu, product, sn, vid, pid) = match &p.port_type {
                        serialport::SerialPortType::UsbPort(info) => (
                            info.manufacturer.clone(),
                            info.product.clone(),
                            info.serial_number.clone(),
                            Some(info.vid),
                            Some(info.pid),
                        ),
                        _ => (None, None, None, None, None),
                    };
                    SerialPortInfo {
                        port_name: p.port_name,
                        port_type: match p.port_type {
                            serialport::SerialPortType::UsbPort(_) => "USB",
                            serialport::SerialPortType::BluetoothPort => "Bluetooth",
                            serialport::SerialPortType::PciPort => "PCI",
                            serialport::SerialPortType::Unknown => "Unknown",
                        }
                        .to_string(),
                        manufacturer: manu,
                        product,
                        serial_number: sn,
                        usb_vid: vid,
                        usb_pid: pid,
                    }
                })
                .collect(),
            Err(_) => Vec::new(),
        }
    }

    pub fn open(
        &self,
        port_name: impl Into<String>,
        params: SerialParams,
    ) -> SerialResult<String> {
        let port_name = port_name.into();
        let builder = serialport::new(&port_name, params.baud_rate)
            .data_bits(params.data_bits.into())
            .flow_control(params.flow_control.into())
            .parity(params.parity.into())
            .stop_bits(params.stop_bits.into())
            .timeout(Duration::from_millis(params.timeout_ms));
        let port = builder.open()?;

        // 读取端的 clone
        let mut reader = port.try_clone()?;

        let id = Uuid::new_v4().to_string();
        let (stop_tx, stop_rx) = mpsc::channel::<()>();
        let session = Arc::new(SerialSession {
            id: id.clone(),
            port_name: port_name.clone(),
            params,
            opened_at: chrono::Local::now(),
            bytes_read: StdMutex::new(0),
            bytes_written: StdMutex::new(0),
            writer: StdMutex::new(port),
            event_tx: self.event_tx.clone(),
            stop_tx: StdMutex::new(Some(stop_tx)),
        });

        // 读线程
        let session_clone = session.clone();
        let id_clone = id.clone();
        let tx = self.event_tx.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 2048];
            loop {
                if stop_rx.try_recv().is_ok() {
                    break;
                }
                match reader.read(&mut buf) {
                    Ok(0) => {}
                    Ok(n) => {
                        *session_clone.bytes_read.lock().unwrap() += n as u64;
                        let data = buf[..n].to_vec();
                        let text = String::from_utf8_lossy(&data).to_string();
                        let _ = tx.send(SerialEvent::Data {
                            session_id: id_clone.clone(),
                            data,
                            text,
                        });
                    }
                    Err(ref e) if e.kind() == std::io::ErrorKind::TimedOut => continue,
                    Err(e) => {
                        let _ = tx.send(SerialEvent::Error {
                            session_id: id_clone.clone(),
                            message: e.to_string(),
                        });
                        break;
                    }
                }
            }
            let _ = tx.send(SerialEvent::Closed {
                session_id: id_clone.clone(),
            });
        });

        self.sessions.insert(id.clone(), session);
        Ok(id)
    }

    pub fn write(&self, id: &str, data: &[u8]) -> SerialResult<usize> {
        let session = self
            .sessions
            .get(id)
            .ok_or_else(|| SerialError::NotFound(id.to_string()))?;
        let mut w = session.writer.lock().unwrap();
        let n = w.write(data)?;
        *session.bytes_written.lock().unwrap() += n as u64;
        Ok(n)
    }

    pub fn close(&self, id: &str) {
        if let Some((_, session)) = self.sessions.remove(id) {
            if let Some(stop) = session.stop_tx.lock().unwrap().take() {
                let _ = stop.send(());
            }
        }
    }

    pub fn list_sessions(&self) -> Vec<SerialSessionInfo> {
        self.sessions
            .iter()
            .map(|e| {
                let s = e.value();
                SerialSessionInfo {
                    id: s.id.clone(),
                    port: s.port_name.clone(),
                    params: s.params,
                    opened_at: s.opened_at,
                    bytes_read: *s.bytes_read.lock().unwrap(),
                    bytes_written: *s.bytes_written.lock().unwrap(),
                }
            })
            .collect()
    }

    pub fn try_recv_event(&self) -> Option<SerialEvent> {
        self.event_rx.lock().unwrap().try_recv().ok()
    }
}

impl Default for SerialManager {
    fn default() -> Self {
        Self::new()
    }
}
