import {
  Workflow,
  ArrowRightLeft,
  Bot,
  Camera,
  Play,
  ChevronRight,
  ChevronDown,
  Plus,
  Settings as SettingsIcon,
  Eye,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

type Step = {
  id: string;
  name: string;
  provider: string;
  model: string;
  icon: React.ReactNode;
  note?: string;
};

type Flow = {
  id: string;
  name: string;
  desc: string;
  steps: Step[];
};

const FLOWS: Flow[] = [
  {
    id: "default",
    name: "纯对话",
    desc: "用户 ↔ 指定模型，无额外步骤",
    steps: [
      {
        id: "s1",
        name: "用户输入",
        provider: "用户",
        model: "-",
        icon: <Eye size={12} />,
      },
      {
        id: "s2",
        name: "模型回答",
        provider: "DeepSeek",
        model: "deepseek-chat",
        icon: <Bot size={12} />,
      },
    ],
  },
  {
    id: "code-review",
    name: "代码审查工作流",
    desc: "静态检查 → AI 审查 → 建议补丁 → 用户确认",
    steps: [
      {
        id: "s1",
        name: "静态分析",
        provider: "本地工具",
        model: "cargo clippy / eslint",
        icon: <SettingsIcon size={12} />,
      },
      {
        id: "s2",
        name: "LLM 审查",
        provider: "DeepSeek",
        model: "deepseek-coder-v2",
        icon: <Sparkles size={12} />,
        note: "注入：当前 SDLC 阶段、项目记忆",
      },
      {
        id: "s3",
        name: "生成补丁",
        provider: "DeepSeek",
        model: "deepseek-chat",
        icon: <Bot size={12} />,
      },
      {
        id: "s4",
        name: "用户确认",
        provider: "用户",
        model: "-",
        icon: <Eye size={12} />,
      },
    ],
  },
  {
    id: "bugfix",
    name: "截图 Bug 诊断 → 修复流",
    desc: "单 API key 场景的多模型交叉调用示例",
    steps: [
      {
        id: "s1",
        name: "截图窗口 / 硬件波形",
        provider: "清风浏览器",
        model: "headless-chrome + WebView",
        icon: <Camera size={12} />,
      },
      {
        id: "s2",
        name: "多模态解读",
        provider: "网页端模型",
        model: "GPT-4o / Qwen-VL",
        icon: <ArrowRightLeft size={12} />,
        note: "通过浏览器 WebView 调用，复用 session",
      },
      {
        id: "s3",
        name: "撰写修复代码",
        provider: "DeepSeek",
        model: "deepseek-coder-v2",
        icon: <Bot size={12} />,
      },
      {
        id: "s4",
        name: "终端执行验证",
        provider: "本地终端",
        model: "cargo test / pytest",
        icon: <SettingsIcon size={12} />,
      },
    ],
  },
  {
    id: "embedded-firmware",
    name: "嵌入式固件开发流",
    desc: "RP2040/ESP32 专用：生成、编译、烧录、串口",
    steps: [
      {
        id: "s1",
        name: "生成固件代码",
        provider: "DeepSeek",
        model: "deepseek-coder-v2",
        icon: <Sparkles size={12} />,
        note: "记忆库：芯片手册、寄存器",
      },
      {
        id: "s2",
        name: "终端编译",
        provider: "工具链",
        model: "cargo build / idf.py",
        icon: <SettingsIcon size={12} />,
      },
      {
        id: "s3",
        name: "烧录",
        provider: "breeze_flash",
        model: "probe-rs / esptool",
        icon: <Bot size={12} />,
      },
      {
        id: "s4",
        name: "串口监视器",
        provider: "breeze_serial",
        model: "115200 8N1",
        icon: <SettingsIcon size={12} />,
      },
      {
        id: "s5",
        name: "日志诊断",
        provider: "DeepSeek",
        model: "deepseek-chat",
        icon: <Bot size={12} />,
      },
    ],
  },
];

export default function WorkflowsPanel() {
  const [openId, setOpenId] = useState<string>("bugfix");

  return (
    <div className="sdlc-panel">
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
            fontWeight: 600,
          }}
        >
          <Workflow size={14} style={{ color: "var(--accent-2)" }} />
          工作流配置
        </div>
        <button
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 8px",
            borderRadius: 4,
            background: "var(--bg-2)",
            color: "var(--fg-1)",
            fontSize: 12,
          }}
        >
          <Plus size={12} />
          新建
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {FLOWS.map((f) => {
          const open = openId === f.id;
          return (
            <div
              key={f.id}
              style={{
                border: "1px solid var(--border)",
                borderRadius: 6,
                background: "var(--bg-2)",
              }}
            >
              <div
                onClick={() => setOpenId(open ? "" : f.id)}
                style={{
                  padding: "8px 10px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--fg-0)",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    {open ? (
                      <ChevronDown size={14} />
                    ) : (
                      <ChevronRight size={14} />
                    )}
                    <Workflow size={13} style={{ color: "var(--accent-2)" }} />
                    {f.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--fg-2)",
                      marginTop: 2,
                      paddingLeft: 20,
                    }}
                  >
                    {f.desc}
                  </div>
                </div>
                <button
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "3px 8px",
                    borderRadius: 4,
                    background: "color-mix(in srgb, var(--accent-2) 20%, transparent)",
                    color: "var(--accent-2)",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  <Play size={10} /> 运行
                </button>
              </div>
              {open && (
                <div
                  style={{
                    padding: "6px 10px 12px 28px",
                    borderTop: "1px dashed var(--border)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  {f.steps.map((s, i) => (
                    <div key={s.id} style={{ display: "flex", gap: 8 }}>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          width: 24,
                        }}
                      >
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 4,
                            background: "var(--bg-3)",
                            border: "1px solid var(--border)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "var(--fg-1)",
                            flexShrink: 0,
                          }}
                        >
                          {s.icon}
                        </div>
                        {i < f.steps.length - 1 && (
                          <div
                            style={{
                              flex: 1,
                              width: 2,
                              background: "var(--bg-3)",
                              margin: "2px 0",
                            }}
                          />
                        )}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--fg-0)",
                          }}
                        >
                          Step {i + 1}: {s.name}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--fg-2)",
                            marginTop: 1,
                          }}
                        >
                          {s.provider} · {s.model}
                        </div>
                        {s.note && (
                          <div
                            style={{
                              marginTop: 4,
                              padding: "4px 6px",
                              background: "var(--bg-0)",
                              borderRadius: 3,
                              fontSize: 10,
                              color: "var(--warning)",
                              border: "1px dashed var(--border)",
                            }}
                          >
                            💡 {s.note}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
