import { useAppStore } from "@/store/app";
import { projectKindLabel } from "@/types";
import {
  Cpu,
  GitBranch,
  HardDrive,
  CircleDot,
  Activity,
} from "lucide-react";

export default function StatusBar() {
  const appInfo = useAppStore((s) => s.appInfo);
  const project = useAppStore((s) => s.project);
  const activeEditor = useAppStore((s) =>
    s.editorTabs.find((t) => t.id === s.activeEditorId)
  );
  const sdlc = useAppStore((s) => s.sdlc);
  const dirtyCount = useAppStore(
    (s) => s.editorTabs.filter((t) => t.dirty).length
  );
  const projectName = project?.name ?? "未打开项目";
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
        <div className="item" title="未保存的文件数">
          <CircleDot size={12} />
          <span>
            {dirtyCount > 0 ? `${dirtyCount} 个文件未保存` : "已全部保存"}
          </span>
        </div>
        <div className="item">
          <Activity size={12} />
          <span>SDLC: {phaseLabel}</span>
        </div>
      </div>
      <div className="right">
        <div className="item" title={project?.root ?? ""}>
          <span>
            {projectName}
            {project ? ` · ${projectKindLabel(project.metadata.kind)}` : ""}
          </span>
        </div>
        {activeEditor && (
          <div className="item">
            <span>{activeEditor.language}</span>
          </div>
        )}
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
