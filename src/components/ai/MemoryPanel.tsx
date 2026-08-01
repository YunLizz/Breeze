import {
  Database,
  BookOpen,
  Bug,
  FileSearch,
  Lightbulb,
  Search,
  Plus,
  Tag,
} from "lucide-react";

const DEMO_ITEMS = [
  {
    kind: "决策",
    icon: Lightbulb,
    color: "var(--accent)",
    title: "前端选择 Tauri 2 + React 18",
    time: "2026-08-01 15:00",
    tags: ["架构", "前端"],
    summary:
      "包体小、Rust 后端原生集成、与明月引擎栈一致。放弃 Electron 和纯原生 egui。",
  },
  {
    kind: "Bug修复",
    icon: Bug,
    color: "var(--danger)",
    title: "编辑器 tab 切换时 Monaco 焦点丢失",
    time: "2026-08-01 15:30",
    tags: ["编辑器", "Bug"],
    summary:
      "原因：Editor 组件 key 使用 tab.id 每次切换重新挂载。修复：key 保持一致并手动 editor.focus()。",
  },
  {
    kind: "文档摘要",
    icon: BookOpen,
    color: "var(--accent-2)",
    title: "RP2040 SDK C/C++ 第 3 章 GPIO",
    time: "2026-08-01 16:10",
    tags: ["RP2040", "硬件"],
    summary:
      "通过 sio_hw->gpio_out_set/clr 直接操作寄存器比 digitalWrite 快 30x，可用于软件 SPI 场景。",
  },
  {
    kind: "对话总结",
    icon: FileSearch,
    color: "var(--warning)",
    title: "清风 IDE MVP 需求对话",
    time: "2026-08-01 17:00",
    tags: ["清风IDE", "需求"],
    summary:
      "MVP: 编辑器 + LLM 侧边栏 + 常驻终端。嵌入式目标从 RP2040 开始。长线：截图多模型交叉调用。",
  },
];

export default function MemoryPanel() {
  return (
    <div className="sdlc-panel">
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 8,
          }}
        >
          <input
            placeholder="搜索记忆：按关键词 / 标签 / 文件"
            style={{
              flex: 1,
              padding: "5px 8px",
              fontSize: 12,
              background: "var(--bg-2)",
              borderRadius: 4,
            }}
          />
          <button
            style={{
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--bg-2)",
              borderRadius: 4,
              color: "var(--fg-2)",
            }}
            title="新增笔记"
          >
            <Plus size={14} />
          </button>
          <button
            style={{
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--bg-2)",
              borderRadius: 4,
              color: "var(--fg-2)",
            }}
            title="搜索"
          >
            <Search size={14} />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 4,
            flexWrap: "wrap",
            marginBottom: 8,
          }}
        >
          {["全部", "清风IDE", "RP2040", "架构", "Bug"].map((t) => (
            <span
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                padding: "2px 6px",
                borderRadius: 10,
                fontSize: 11,
                background: t === "全部" ? "var(--accent)" : "var(--bg-2)",
                color: t === "全部" ? "#0d1117" : "var(--fg-1)",
              }}
            >
              <Tag size={10} />
              {t}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {DEMO_ITEMS.map((it, i) => {
          const Icon = it.icon;
          return (
            <div
              key={i}
              style={{
                padding: 10,
                background: "var(--bg-2)",
                borderRadius: 6,
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  marginBottom: 4,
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
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      background: "color-mix(in srgb, " + it.color + " 18%, transparent)",
                      color: it.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={12} />
                  </div>
                  <span>{it.title}</span>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    color: "var(--fg-2)",
                  }}
                >
                  {it.time}
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--fg-1)",
                  lineHeight: 1.5,
                  marginBottom: 6,
                }}
              >
                {it.summary}
              </div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {it.tags.map((t) => (
                  <span
                    key={t}
                    style={{
                      padding: "1px 6px",
                      fontSize: 10,
                      background: "var(--bg-3)",
                      color: "var(--fg-2)",
                      borderRadius: 3,
                    }}
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 8,
          padding: 8,
          fontSize: 11,
          color: "var(--fg-2)",
          lineHeight: 1.5,
          borderTop: "1px dashed var(--border)",
          paddingTop: 12,
        }}
      >
        <Database size={12} style={{ verticalAlign: "text-top" }} />{" "}
        记忆存储：本地 SQLite (breeze-memory.db)。后续将引入 Embedding 向量检索，
        与 LLM 对话自动做上下文召回。
      </div>
    </div>
  );
}
