import { useState } from "react";
import {
  Microchip,
  Cpu,
  Usb,
  Play,
  RefreshCw,
  Zap,
  Download,
  Terminal as TerminalIcon,
  AlertCircle,
} from "lucide-react";

type Port = {
  name: string;
  type: string;
  manufacturer?: string;
  product?: string;
  vid?: string;
  pid?: string;
};

const DEMO_PORTS: Port[] = [
  {
    name: "COM3",
    type: "USB",
    manufacturer: "Raspberry Pi",
    product: "RP2 Boot2",
    vid: "2E8A",
    pid: "000A",
  },
  {
    name: "COM5",
    type: "USB",
    manufacturer: "Espressif",
    product: "USB Serial",
    vid: "303A",
    pid: "1001",
  },
  {
    name: "COM7",
    type: "USB",
    manufacturer: "GigaDevice",
    product: "GD32 CMSIS-DAP",
    vid: "28E9",
    pid: "0189",
  },
];

const TOOLCHAINS = [
  {
    name: "Rust 嵌入式 (probe-rs)",
    status: "已安装",
    color: "var(--accent-2)",
    ver: "probe-rs 0.24.0 / cargo-embed 0.21",
  },
  {
    name: "ARM GCC (arm-none-eabi-gcc)",
    status: "已安装",
    color: "var(--accent-2)",
    ver: "13.2.1",
  },
  {
    name: "ESP-IDF",
    status: "未安装",
    color: "var(--warning)",
    ver: "建议 v5.3+ (esp32c3/esp32s3)",
  },
  {
    name: "RP2040 Pico SDK",
    status: "已安装",
    color: "var(--accent-2)",
    ver: "2.0.0",
  },
  {
    name: "GD32 StdPeriph",
    status: "部分",
    color: "var(--warning)",
    ver: "仅下载，未配置 CMake",
  },
];

export default function EmbeddedPanel() {
  const [baud, setBaud] = useState("115200");
  const [selectedPort, setSelectedPort] = useState<string>("COM3");
  const [opening, setOpening] = useState(false);
  const [session, setSession] = useState<{
    port: string;
    baud: string;
    openedAt: string;
  } | null>(null);

  const openSession = async () => {
    setOpening(true);
    await new Promise((r) => setTimeout(r, 500));
    setSession({
      port: selectedPort,
      baud,
      openedAt: new Date().toLocaleTimeString(),
    });
    setOpening(false);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 12,
        height: "100%",
        overflowY: "auto",
      }}
    >
      {/* 串口监视 */}
      <section
        style={{
          padding: 10,
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 8,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <Usb size={14} style={{ color: "var(--accent-2)" }} />
          串口监视器
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            marginBottom: 8,
          }}
        >
          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              fontSize: 11,
              color: "var(--fg-2)",
            }}
          >
            端口
            <select
              value={selectedPort}
              onChange={(e) => setSelectedPort(e.target.value)}
              style={{ fontSize: 12 }}
            >
              {DEMO_PORTS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} — {p.product}
                </option>
              ))}
            </select>
          </label>
          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              fontSize: 11,
              color: "var(--fg-2)",
            }}
          >
            波特率
            <select
              value={baud}
              onChange={(e) => setBaud(e.target.value)}
              style={{ fontSize: 12 }}
            >
              {[9600, 38400, 57600, 115200, 230400, 460800, 921600].map((b) => (
                <option key={b} value={String(b)}>
                  {b}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          style={{
            display: "flex",
            gap: 4,
            marginBottom: 8,
          }}
        >
          <button
            onClick={() => {}}
            style={{
              padding: "4px 8px",
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: "var(--bg-3)",
              color: "var(--fg-1)",
              borderRadius: 4,
              fontSize: 11,
            }}
          >
            <RefreshCw size={11} /> 刷新
          </button>
          <button
            onClick={openSession}
            disabled={opening}
            style={{
              padding: "4px 10px",
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: session
                ? "color-mix(in srgb, var(--danger) 30%, transparent)"
                : "var(--accent)",
              color: session ? "var(--danger)" : "#0d1117",
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {session ? (
              <>关闭会话</>
            ) : (
              <>
                <Play size={10} /> {opening ? "打开中…" : "打开监视器"}
              </>
            )}
          </button>
          <div style={{ flex: 1 }} />
          <button
            style={{
              padding: "4px 8px",
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: "var(--bg-3)",
              color: "var(--fg-1)",
              borderRadius: 4,
              fontSize: 11,
            }}
          >
            <TerminalIcon size={11} /> 发送命令
          </button>
        </div>

        {DEMO_PORTS.map((p) => (
          <div
            key={p.name}
            onClick={() => setSelectedPort(p.name)}
            style={{
              padding: "6px 8px",
              marginBottom: 4,
              borderRadius: 4,
              cursor: "pointer",
              background:
                selectedPort === p.name
                  ? "color-mix(in srgb, var(--accent) 18%, transparent)"
                  : "var(--bg-0)",
              border:
                "1px solid " +
                (selectedPort === p.name
                  ? "color-mix(in srgb, var(--accent) 50%, transparent)"
                  : "var(--border)"),
              fontSize: 11,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 2,
              }}
            >
              <div
                style={{
                  fontWeight: 600,
                  color:
                    selectedPort === p.name ? "var(--accent)" : "var(--fg-0)",
                }}
              >
                {p.name}
              </div>
              <div style={{ color: "var(--fg-2)", fontFamily: "monospace" }}>
                VID {p.vid} · PID {p.pid}
              </div>
            </div>
            <div style={{ color: "var(--fg-2)", fontSize: 10 }}>
              {p.manufacturer} · {p.product}
            </div>
          </div>
        ))}

        {session && (
          <div
            style={{
              marginTop: 8,
              padding: "6px 8px",
              background:
                "color-mix(in srgb, var(--accent-2) 12%, transparent)",
              border:
                "1px solid color-mix(in srgb, var(--accent-2) 40%, transparent)",
              borderRadius: 4,
              fontSize: 11,
              color: "var(--fg-1)",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Zap size={12} style={{ color: "var(--accent-2)" }} />
            已连接 {session.port} @ {session.baud} 波特 (8N1)，
            从 {session.openedAt} 开始
          </div>
        )}
      </section>

      {/* 工具链检测 */}
      <section
        style={{
          padding: 10,
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Microchip size={14} style={{ color: "var(--accent)" }} />
            工具链状态
          </div>
          <button
            style={{
              padding: "4px 8px",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              gap: 4,
              borderRadius: 4,
              background: "var(--bg-3)",
              color: "var(--fg-1)",
            }}
          >
            <RefreshCw size={11} /> 重检测
          </button>
        </div>

        {TOOLCHAINS.map((t) => (
          <div
            key={t.name}
            style={{
              padding: "6px 8px",
              marginBottom: 4,
              background: "var(--bg-0)",
              borderRadius: 4,
              fontSize: 11,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: 500,
                }}
              >
                <Cpu size={12} />
                {t.name}
              </div>
              <span
                style={{
                  padding: "1px 6px",
                  borderRadius: 3,
                  fontSize: 10,
                  fontWeight: 600,
                  background:
                    "color-mix(in srgb, " + t.color + " 18%, transparent)",
                  color: t.color,
                }}
              >
                {t.status}
              </span>
            </div>
            <div style={{ color: "var(--fg-2)", marginTop: 2 }}>{t.ver}</div>
          </div>
        ))}
      </section>

      {/* 烧录区 */}
      <section
        style={{
          padding: 10,
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontWeight: 600,
            fontSize: 13,
            marginBottom: 8,
          }}
        >
          <Download size={14} style={{ color: "var(--danger)" }} />
          固件烧录 (MVP 占位)
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            lineHeight: 1.6,
            padding: 8,
            background: "var(--bg-0)",
            borderRadius: 4,
            border: "1px dashed var(--border)",
          }}
        >
          <AlertCircle
            size={12}
            style={{
              verticalAlign: "text-top",
              color: "var(--warning)",
              marginRight: 4,
            }}
          />
          此处将与 breeze_flash crate 对接：自动识别芯片家族、选择工具
          (probe-rs/esptool/picotool/openocd) 并在终端中输出进度。
        </div>
      </section>
    </div>
  );
}
