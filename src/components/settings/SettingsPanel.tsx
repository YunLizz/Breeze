import { useState } from "react";
import {
  Palette,
  Type,
  Moon,
  Sun,
  Monitor,
  MonitorUp,
  KeyRound,
  FolderOpen,
  Save,
} from "lucide-react";

export default function SettingsPanel() {
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");
  const [fontSize, setFontSize] = useState(14);
  const [tabSize, setTabSize] = useState(4);
  const [autoSave, setAutoSave] = useState(true);
  const [defaultFolder, setDefaultFolder] = useState("c:\\Code");

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 12,
        overflowY: "auto",
      }}
    >
      <div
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
          <Palette size={14} style={{ color: "var(--accent)" }} /> 外观
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                color: "var(--fg-2)",
                marginBottom: 4,
              }}
            >
              主题
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {([
                ["dark", "深色", Moon],
                ["light", "浅色", Sun],
                ["system", "跟随系统", Monitor],
              ] as const).map(([k, label, Icon]) => (
                <button
                  key={k}
                  onClick={() => setTheme(k)}
                  style={{
                    flex: 1,
                    padding: "6px 8px",
                    fontSize: 11,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    borderRadius: 4,
                    background:
                      theme === k
                        ? "color-mix(in srgb, var(--accent) 25%, transparent)"
                        : "var(--bg-3)",
                    color: theme === k ? "var(--accent)" : "var(--fg-1)",
                    border:
                      "1px solid " +
                      (theme === k
                        ? "color-mix(in srgb, var(--accent) 60%, transparent)"
                        : "var(--border)"),
                  }}
                >
                  <Icon size={12} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
            }}
          >
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 3,
                fontSize: 11,
                color: "var(--fg-2)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Type size={11} /> 编辑器字号
              </div>
              <input
                type="number"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                style={{ fontSize: 12 }}
              />
            </label>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 3,
                fontSize: 11,
                color: "var(--fg-2)",
              }}
            >
              Tab 大小
              <input
                type="number"
                value={tabSize}
                onChange={(e) => setTabSize(Number(e.target.value))}
                style={{ fontSize: 12 }}
              />
            </label>
          </div>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: "var(--fg-1)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={autoSave}
              onChange={(e) => setAutoSave(e.target.checked)}
              style={{ width: 14, height: 14 }}
            />
            自动保存 (离开焦点时)
          </label>
        </div>
      </div>

      <div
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
          <FolderOpen size={14} style={{ color: "var(--accent-2)" }} /> 工作目录
        </div>
        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 3,
            fontSize: 11,
            color: "var(--fg-2)",
          }}
        >
          默认项目目录
          <input
            value={defaultFolder}
            onChange={(e) => setDefaultFolder(e.target.value)}
            style={{ fontSize: 12, fontFamily: "JetBrains Mono, monospace" }}
          />
        </label>
      </div>

      <div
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
          <KeyRound size={14} style={{ color: "var(--warning)" }} /> AI 模型配置
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            lineHeight: 1.6,
          }}
        >
          模型/API Key/工作流配置已移动到右侧 AI 面板的
          <span
            style={{
              margin: "0 4px",
              padding: "1px 6px",
              background: "var(--bg-0)",
              borderRadius: 3,
              color: "var(--accent)",
            }}
          >
            ⚙ 设置
          </span>
          选项卡（齿轮图标）。
        </div>
      </div>

      <div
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
          <MonitorUp size={14} /> 性能
        </div>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            color: "var(--fg-1)",
            cursor: "pointer",
          }}
        >
          <input type="checkbox" defaultChecked style={{ width: 14, height: 14 }} />
          硬件加速（WebView 渲染）
        </label>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          paddingTop: 4,
        }}
      >
        <button
          onClick={() => alert("演示：保存到 breeze_core config")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 6,
            background: "var(--accent)",
            color: "#0d1117",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Save size={14} /> 应用设置
        </button>
      </div>
    </div>
  );
}
