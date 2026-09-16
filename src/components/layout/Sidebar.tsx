import { useState } from "react";
import { useAppStore } from "@/store/app";
import FileTree from "@/components/explorer/FileTree";
import SdlcOverview from "@/components/sdlc/SdlcOverview";
import EmbeddedPanel from "@/components/embedded/EmbeddedPanel";
import SettingsPanel from "@/components/settings/SettingsPanel";
import {
  ChevronDown,
  Ellipsis,
  FilePlus,
  FolderOpen,
  FolderPlus,
  FoldVertical,
  RefreshCw,
} from "lucide-react";

const ICON_BTN: React.CSSProperties = {
  width: 22,
  height: 22,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 3,
  color: "var(--fg-2)",
};

export default function Sidebar() {
  const active = useAppStore((s) => s.activeActivity);
  const project = useAppStore((s) => s.project);
  const startCreateEntry = useAppStore((s) => s.startCreateEntry);
  const refreshDir = useAppStore((s) => s.refreshDir);
  const collapseAll = useAppStore((s) => s.collapseAll);
  const openProjectByDialog = useAppStore((s) => s.openProjectByDialog);
  const [moreOpen, setMoreOpen] = useState(false);

  const titles: Record<string, string> = {
    files: "资源管理器",
    search: "搜索",
    sdlc: "SDLC 流程",
    terminal: "终端",
    embedded: "嵌入式工具",
    settings: "设置",
  };

  const root = project?.root;

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <ChevronDown size={12} />
          <span>{titles[active] ?? "资源管理器"}</span>
        </div>
        {active === "files" && (
          <div style={{ display: "flex", gap: 2, position: "relative" }}>
            <button
              title="新建文件"
              style={ICON_BTN}
              disabled={!root}
              onClick={() => root && void startCreateEntry(root, false)}
            >
              <FilePlus size={14} />
            </button>
            <button
              title="新建文件夹"
              style={ICON_BTN}
              disabled={!root}
              onClick={() => root && void startCreateEntry(root, true)}
            >
              <FolderPlus size={14} />
            </button>
            <button
              title="刷新"
              style={ICON_BTN}
              disabled={!root}
              onClick={() => void refreshDir()}
            >
              <RefreshCw size={14} />
            </button>
            <button
              title="更多"
              style={ICON_BTN}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <Ellipsis size={14} />
            </button>
            {moreOpen && (
              <div className="dropdown" onMouseLeave={() => setMoreOpen(false)}>
                <button
                  onClick={() => {
                    setMoreOpen(false);
                    void openProjectByDialog();
                  }}
                >
                  <FolderOpen size={13} /> 打开文件夹…
                </button>
                <button
                  onClick={() => {
                    setMoreOpen(false);
                    collapseAll();
                  }}
                >
                  <FoldVertical size={13} /> 折叠全部目录
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="sidebar-content">
        {active === "files" && <FileTree />}
        {active === "sdlc" && <SdlcOverview />}
        {active === "embedded" && <EmbeddedPanel />}
        {active === "settings" && <SettingsPanel />}
        {active === "search" && (
          <div
            style={{
              padding: 12,
              fontSize: 12,
              color: "var(--fg-2)",
              lineHeight: 1.6,
            }}
          >
            搜索面板
            <br />
            <small>M2 阶段实现：全局搜索 + 正则 + 替换</small>
          </div>
        )}
        {active === "terminal" && (
          <div
            style={{
              padding: 12,
              fontSize: 12,
              color: "var(--fg-2)",
              lineHeight: 1.6,
            }}
          >
            终端与调试
            <br />
            <small>M3 阶段实现：断点、变量观察、调用栈</small>
          </div>
        )}
      </div>
    </div>
  );
}
