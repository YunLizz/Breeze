import { useState } from "react";
import {
  KeyRound,
  Plus,
  Trash2,
  Save,
  TestTube,
  ShieldCheck,
  Globe,
  Settings as SettingsIcon,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";

interface Provider {
  id: string;
  name: string;
  api_key: string;
  base_url: string;
  models: string;
  caps: string;
  showKey?: boolean;
}

const DEFAULT_PROVIDERS: Provider[] = [
  {
    id: "deepseek",
    name: "DeepSeek",
    api_key: "",
    base_url: "https://api.deepseek.com/v1",
    models: "deepseek-chat, deepseek-reasoner, deepseek-coder",
    caps: "文本、代码",
  },
  {
    id: "gpt-web",
    name: "网页端 ChatGPT (无 key)",
    api_key: "",
    base_url: "browser://chat.openai.com",
    models: "gpt-4o (多模态)",
    caps: "多模态、截图解读",
  },
  {
    id: "qwen-web",
    name: "网页端 通义千问 (无 key)",
    api_key: "",
    base_url: "browser://tongyi.aliyun.com",
    models: "qwen-vl-max",
    caps: "多模态、中文增强",
  },
];

export default function AiSettingsPanel() {
  const [providers, setProviders] = useState<Provider[]>(DEFAULT_PROVIDERS);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "fail">("idle");

  const save = () => {
    setSaved("saving");
    // TODO: 写入到 tauri-plugin-store / breeze_core config
    setTimeout(() => setSaved("saved"), 500);
    setTimeout(() => setSaved("idle"), 2200);
  };

  const testProvider = async (id: string) => {
    // TODO: 实际走 IPC
    alert(`测试 ${id}：后续通过 llm_router 发起一次 ping 请求`);
  };

  return (
    <div className="sdlc-panel">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontWeight: 600,
          fontSize: 13,
        }}
      >
        <KeyRound size={14} style={{ color: "var(--accent)" }} />
        AI 模型与工作流设置
      </div>

      <div
        style={{
          padding: 10,
          background:
            "color-mix(in srgb, var(--warning) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--warning) 40%, transparent)",
          borderRadius: 6,
          fontSize: 11,
          color: "var(--fg-1)",
          lineHeight: 1.6,
        }}
      >
        <AlertTriangle size={12} style={{ verticalAlign: "text-top" }} />{" "}
        <b>API Key 安全提示</b>：所有密钥仅保存在本地配置目录
        <code
          style={{
            margin: "0 4px",
            padding: "1px 5px",
            background: "var(--bg-0)",
            borderRadius: 3,
            fontSize: 10,
          }}
        >
          %APPDATA%\breeze\Breeze\config\
        </code>
        ，默认加入 .gitignore，绝不上传到云端。
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {providers.map((p, idx) => (
          <div
            key={p.id}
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
                {p.base_url.startsWith("browser://") ? (
                  <Globe size={14} style={{ color: "var(--accent-2)" }} />
                ) : (
                  <ShieldCheck size={14} style={{ color: "var(--accent)" }} />
                )}
                {p.name}
                <span
                  style={{
                    fontSize: 10,
                    color: "var(--fg-2)",
                    fontWeight: 400,
                  }}
                >
                  · ID: {p.id}
                </span>
              </div>
              <div style={{ display: "flex", gap: 2 }}>
                <button
                  title="测试连通"
                  style={{
                    width: 24,
                    height: 24,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 4,
                    color: "var(--accent-2)",
                    background: "var(--bg-3)",
                  }}
                  onClick={() => testProvider(p.id)}
                >
                  <TestTube size={12} />
                </button>
                <button
                  title="删除"
                  style={{
                    width: 24,
                    height: 24,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 4,
                    color: "var(--danger)",
                    background: "var(--bg-3)",
                  }}
                  onClick={() =>
                    setProviders((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 6,
              }}
            >
              <label
                style={{
                  fontSize: 11,
                  color: "var(--fg-2)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                API Key
                <div style={{ position: "relative" }}>
                  <input
                    type={p.showKey ? "text" : "password"}
                    value={p.api_key}
                    placeholder="在此粘贴你的 API Key"
                    onChange={(e) =>
                      setProviders((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, api_key: e.target.value } : x
                        )
                      )
                    }
                    style={{
                      width: "100%",
                      padding: "5px 30px 5px 8px",
                      fontFamily: "JetBrains Mono, Consolas, monospace",
                      fontSize: 12,
                    }}
                  />
                  <button
                    style={{
                      position: "absolute",
                      right: 4,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--fg-2)",
                      padding: 2,
                    }}
                    onClick={() =>
                      setProviders((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? { ...x, showKey: !x.showKey }
                            : x
                        )
                      )
                    }
                  >
                    {p.showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              </label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.2fr 1fr",
                  gap: 6,
                }}
              >
                <label
                  style={{
                    fontSize: 11,
                    color: "var(--fg-2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  Base URL
                  <input
                    value={p.base_url}
                    onChange={(e) =>
                      setProviders((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, base_url: e.target.value } : x
                        )
                      )
                    }
                    style={{ fontSize: 12 }}
                  />
                </label>
                <label
                  style={{
                    fontSize: 11,
                    color: "var(--fg-2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  能力标注
                  <input
                    value={p.caps}
                    onChange={(e) =>
                      setProviders((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, caps: e.target.value } : x
                        )
                      )
                    }
                    style={{ fontSize: 12 }}
                  />
                </label>
              </div>

              <label
                style={{
                  fontSize: 11,
                  color: "var(--fg-2)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                可选模型（逗号分隔）
                <input
                  value={p.models}
                  onChange={(e) =>
                    setProviders((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, models: e.target.value } : x
                      )
                    )
                  }
                  style={{ fontSize: 12, fontFamily: "JetBrains Mono, monospace" }}
                />
              </label>
            </div>
          </div>
        ))}

        <button
          onClick={() =>
            setProviders((prev) => [
              ...prev,
              {
                id: `custom-${Date.now()}`,
                name: "自定义 Provider",
                api_key: "",
                base_url: "https://",
                models: "",
                caps: "",
              },
            ])
          }
          style={{
            padding: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            border: "1px dashed var(--border)",
            borderRadius: 6,
            color: "var(--fg-2)",
            fontSize: 12,
          }}
        >
          <Plus size={14} /> 添加自定义模型提供商
        </button>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 8,
          borderTop: "1px dashed var(--border)",
        }}
      >
        <div style={{ fontSize: 11, color: "var(--fg-2)" }}>
          <SettingsIcon
            size={12}
            style={{ verticalAlign: "text-top", marginRight: 4 }}
          />
          设置保存：本地 JSON + 加密
        </div>
        <button
          onClick={save}
          disabled={saved === "saving"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 6,
            background:
              saved === "saved"
                ? "color-mix(in srgb, var(--accent-2) 30%, transparent)"
                : "var(--accent)",
            color: saved === "saved" ? "var(--accent-2)" : "#0d1117",
            fontWeight: 600,
            fontSize: 12,
          }}
        >
          {saved === "saved" ? (
            <>
              <CheckCircle2 size={14} /> 已保存
            </>
          ) : (
            <>
              <Save size={14} /> 保存设置
            </>
          )}
        </button>
      </div>
    </div>
  );
}
