import { useAppStore, type ActivityTab } from "@/store/app";
import {
  FolderOpen,
  Search,
  GitBranch as GitBranchIcon,
  LayoutList,
  Microchip,
  Settings,
  Bug,
  Puzzle,
  User,
} from "lucide-react";

interface Item {
  id: ActivityTab;
  icon: React.ReactNode;
  label: string;
}

const ITEMS: Item[] = [
  { id: "files", icon: <FolderOpen size={20} />, label: "资源管理器" },
  { id: "search", icon: <Search size={20} />, label: "搜索" },
  { id: "sdlc", icon: <LayoutList size={20} />, label: "SDLC 流程" },
  { id: "terminal", icon: <Bug size={20} />, label: "终端与调试" },
  { id: "embedded", icon: <Microchip size={20} />, label: "嵌入式工具" },
  { id: "settings", icon: <Settings size={20} />, label: "设置" },
];

const BOTTOM: Item[] = [
  { id: "sdlc", icon: <Puzzle size={20} />, label: "扩展" },
  { id: "settings", icon: <User size={20} />, label: "账户" },
];

export default function ActivityBar() {
  const active = useAppStore((s) => s.activeActivity);
  const setActive = useAppStore((s) => s.setActiveActivity);

  return (
    <div className="activity-bar">
      {ITEMS.map((it) => (
        <button
          key={it.id}
          className={`icon-btn ${active === it.id ? "active" : ""}`}
          onClick={() => setActive(it.id)}
          title={it.label}
        >
          {it.icon}
        </button>
      ))}
      <div className="spacer" />
      {BOTTOM.map((it) => (
        <button
          key={it.id}
          className="icon-btn"
          title={it.label}
          onClick={() => setActive(it.id)}
        >
          {it.icon}
        </button>
      ))}
    </div>
  );
}
