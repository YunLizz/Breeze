import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { useAppStore } from "@/store/app";
import {
  Plus,
  Trash2,
  SplitSquareHorizontal,
  Search,
  ChevronDown,
  Cpu,
  Usb,
  Flame,
  Bot,
} from "lucide-react";

const KIND_ICON = {
  shell: Cpu,
  build: Flame,
  serial: Usb,
  flash: Flame,
  agent: Bot,
};

export default function TerminalPanel() {
  const tabs = useAppStore((s) => s.terminalTabs);
  const activeId = useAppStore((s) => s.activeTerminalId);
  const setActive = useAppStore((s) => s.setActiveTerminal);
  const addTerminal = useAppStore((s) => s.addTerminal);
  const closeTerminal = useAppStore((s) => s.closeTerminal);
  const active = tabs.find((t) => t.id === activeId);

  const termElRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Map<string, { term: Terminal; fit: FitAddon }>>(
    new Map()
  );

  // 初始化当前 tab 的终端
  useEffect(() => {
    if (!activeId || !termElRef.current) return;
    if (termRef.current.has(activeId)) {
      const { term } = termRef.current.get(activeId)!;
      term.open(termElRef.current);
      const fit = termRef.current.get(activeId)!.fit;
      try {
        fit.fit();
      } catch {}
      return;
    }

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      lineHeight: 1.2,
      fontFamily:
        "JetBrains Mono, Consolas, 'Cascadia Mono', 'Courier New', monospace",
      convertEol: true,
      scrollback: 5000,
      theme: {
        background: "#0a0e14",
        foreground: "#e6edf3",
        cursor: "#60a5fa",
        cursorAccent: "#0a0e14",
        black: "#2a2f3a",
        red: "#f87171",
        green: "#34d399",
        yellow: "#fbbf24",
        blue: "#60a5fa",
        magenta: "#c084fc",
        cyan: "#22d3ee",
        white: "#e6edf3",
        brightBlack: "#484f58",
        brightRed: "#fca5a5",
        brightGreen: "#6ee7b7",
        brightYellow: "#fcd34d",
        brightBlue: "#93c5fd",
        brightMagenta: "#d8b4fe",
        brightCyan: "#67e8f9",
        brightWhite: "#f0f6fc",
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());

    term.open(termElRef.current);
    try {
      fitAddon.fit();
    } catch {}

    const activeTab = tabs.find((t) => t.id === activeId);
    if (activeTab?.kind === "shell") {
      term.writeln(
        "\x1b[38;5;117mPowerShell / CMD 占位 · 端到端 PTY 需 IPC 接入\x1b[0m"
      );
      term.writeln("MVP 演示：xterm.js 已就绪，输入模拟回显。\r\n");
      term.write(`PS ${activeTab.title}> `);
    } else if (activeTab?.kind === "serial") {
      term.writeln(
        "\x1b[38;5;84m=== 清风串口监视器 MVP ===\x1b[0m"
      );
      term.writeln("Port: N/A (点击左侧『嵌入式工具』选择端口)");
      term.writeln("Baud: 115200  Data Bits: 8  Parity: None  Stop: 1");
      term.writeln("");
      term.write("> ");
    } else {
      term.writeln(`[${activeTab?.kind}] 终端占位 · 等待后端启动 ...`);
    }

    term.onData((e) => {
      // TODO: 通过 IPC 写入到实际 PTY/串口
      if (e === "\r") {
        term.writeln("");
        term.write("> ");
      } else if (e === "\u007f") {
        term.write("\b \b");
      } else {
        term.write(e);
      }
    });

    termRef.current.set(activeId, { term, fit: fitAddon });

    const ro = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {}
    });
    ro.observe(termElRef.current!);

    return () => {
      ro.disconnect();
    };
  }, [activeId, tabs]);

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <div className="terminal-tabs">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "0 8px",
              color: "var(--fg-2)",
              fontSize: 11,
            }}
          >
            <ChevronDown size={12} />
            <span>终端</span>
          </div>
          <div style={{ width: 8 }} />
          {tabs.map((t) => {
            const Icon = KIND_ICON[t.kind] ?? Cpu;
            return (
              <div
                key={t.id}
                className={`tab ${t.id === activeId ? "active" : ""}`}
                onClick={() => setActive(t.id)}
              >
                <Icon size={12} />
                <span>{t.title}</span>
              </div>
            );
          })}
        </div>
        <div className="terminal-actions">
          <button
            title="新建终端"
            onClick={() =>
              addTerminal({
                id: `term-${Date.now()}`,
                title: "PowerShell",
                kind: "shell",
              })
            }
          >
            <Plus size={14} />
          </button>
          <button title="拆分终端">
            <SplitSquareHorizontal size={14} />
          </button>
          <button title="搜索">
            <Search size={14} />
          </button>
          <button
            title="删除终端"
            onClick={() => activeId && closeTerminal(activeId)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <div className="terminal-body" ref={termElRef} />
    </div>
  );
}
