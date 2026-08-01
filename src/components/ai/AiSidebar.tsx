import { useAppStore, type AiSidebarTab } from "@/store/app";
import {
  Bot,
  LayoutList,
  Database,
  Workflow,
  Settings,
  MoreHorizontal,
  X,
  Download,
  Maximize2,
} from "lucide-react";
import ChatPanel from "./ChatPanel";
import SdlcPanel from "./SdlcPanel";
import WorkflowsPanel from "./WorkflowsPanel";
import MemoryPanel from "./MemoryPanel";
import AiSettingsPanel from "./AiSettingsPanel";

const TABS: { id: AiSidebarTab; icon: React.ReactNode; label: string }[] = [
  { id: "chat", icon: <Bot size={16} />, label: "AI 对话" },
  { id: "sdlc", icon: <LayoutList size={16} />, label: "SDLC 流程" },
  { id: "memory", icon: <Database size={16} />, label: "项目记忆" },
  { id: "workflows", icon: <Workflow size={16} />, label: "工作流" },
  { id: "settings", icon: <Settings size={16} />, label: "AI 设置" },
];

export default function AiSidebar() {
  const active = useAppStore((s) => s.aiActiveTab);
  const setActive = useAppStore((s) => s.setAiActiveTab);
  const activeLabel = TABS.find((t) => t.id === active)?.label ?? "AI";

  return (
    <div className="ai-sidebar">
      <div className="ai-header">
        <div className="title">
          <Bot size={16} style={{ color: "var(--accent)" }} />
          <span>{activeLabel}</span>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              borderRight: "1px solid var(--border)",
              paddingRight: 4,
              marginRight: 4,
            }}
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                title={t.label}
                onClick={() => setActive(t.id)}
                style={{
                  width: 28,
                  height: 28,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 4,
                  color: active === t.id ? "var(--accent)" : "var(--fg-2)",
                  background:
                    active === t.id ? "var(--bg-2)" : "transparent",
                }}
              >
                {t.icon}
              </button>
            ))}
          </div>
          <button title="导出对话">
            <Download size={14} />
          </button>
          <button title="全屏">
            <Maximize2 size={14} />
          </button>
          <button title="关闭对话">
            <X size={14} />
          </button>
          <button title="更多">
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      {active === "chat" && <ChatPanel />}
      {active === "sdlc" && <SdlcPanel />}
      {active === "memory" && <MemoryPanel />}
      {active === "workflows" && <WorkflowsPanel />}
      {active === "settings" && <AiSettingsPanel />}
    </div>
  );
}
