import { useAppStore } from "@/store/app";
import {
  Cpu,
  GitBranch,
  HardDrive,
  CircleDot,
  Activity,
} from "lucide-react";

export default function StatusBar() {
  const appInfo = useAppStore((s) => s.appInfo);
  const projectName = useAppStore((s) => s.projectName ?? "未打开项目");
  const sdlc = useAppStore((s) => s.sdlc);
  const phaseLabel =
    sdlc?.current_phase === "Requirement"
      ? "需求分析"
      : sdlc?.current_phase === "Design"
      ? "设计阶段"
      : sdlc?.current_phase === "Implementation"
      ? "开发编码"
      : sdlc?.current_phase === "Testing"
      ? "测试验证"
      : sdlc?.current_phase === "Review"
      ? "代码审查"
      : sdlc?.current_phase === "Release"
      ? "发布上线"
      : sdlc?.current_phase ?? "—";

  return (
    <div className="status-bar">
      <div className="left">
        <div className="item">
          <GitBranch size={12} />
          <span>main</span>
        </div>
        <div className="item">
          <CircleDot size={12} />
          <span>0 错误 · 0 警告</span>
        </div>
        <div className="item">
          <Activity size={12} />
          <span>SDLC: {phaseLabel}</span>
        </div>
      </div>
      <div className="right">
        <div className="item">
          <span>{projectName}</span>
        </div>
        <div className="item">
          <Cpu size={12} />
          <span>UTF-8</span>
        </div>
        <div className="item">
          <HardDrive size={12} />
          <span>LF</span>
        </div>
        <div className="item">
          <span>v{appInfo?.version ?? "0.1.0-dev"}</span>
        </div>
      </div>
    </div>
  );
}
