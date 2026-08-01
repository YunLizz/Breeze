import { useAppStore } from "@/store/app";
import FileTree from "@/components/explorer/FileTree";
import SdlcOverview from "@/components/sdlc/SdlcOverview";
import EmbeddedPanel from "@/components/embedded/EmbeddedPanel";
import SettingsPanel from "@/components/settings/SettingsPanel";
import {
  ChevronDown,
  Ellipsis,
  FilePlus,
  FolderPlus,
  RefreshCw,
} from "lucide-react";

export default function Sidebar() {
  const active = useAppStore((s) => s.activeActivity);

  const titles: Record<string, string> = {
    files: "资源管理器",
    search: "搜索",
    sdlc: "SDLC 流程",
    terminal: "终端",
    embedded: "嵌入式工具",
    settings: "设置",
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <ChevronDown size={12} />
          <span>{titles[active] ?? "资源管理器"}</span>
        </div>
        {active === "files" && (
          <div style={{ display: "flex", gap: 2 }}>
            <button
              title="新建文件"
              style={{
                width: 22,
                height: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 3,
                color: "var(--fg-2)",
              }}
            >
              <FilePlus size={14} />
            </button>
            <button
              title="新建目录"
              style={{
                width: 22,
                height: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 3,
                color: "var(--fg-2)",
              }}
            >
              <FolderPlus size={14} />
            </button>
            <button
              title="刷新"
              style={{
                width: 22,
                height: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 3,
                color: "var(--fg-2)",
              }}
            >
              <RefreshCw size={14} />
            </button>
            <button
              title="更多"
              style={{
                width: 22,
                height: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 3,
                color: "var(--fg-2)",
              }}
            >
              <Ellipsis size={14} />
            </button>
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
