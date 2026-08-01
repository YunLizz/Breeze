export interface FileNode {
  name: string;
  path: string;
  is_dir: boolean;
  size?: number;
  children?: FileNode[];
}

export interface TerminalInfo {
  id: string;
  kind: string;
  title: string;
  size: { cols: number; rows: number };
  created_at: string;
  exited: boolean;
  exit_code?: number;
}

export type SDLCPhase =
  | "Requirement"
  | "Design"
  | "Development"
  | "Testing"
  | "Review"
  | "Staging"
  | "Release"
  | "Postmortem"
  | "Done";

export const SDLC_PHASES: { key: SDLCPhase; label: string; order: number }[] = [
  { key: "Requirement", label: "需求分析", order: 0 },
  { key: "Design", label: "设计阶段", order: 1 },
  { key: "Development", label: "开发编码", order: 2 },
  { key: "Testing", label: "测试验证", order: 3 },
  { key: "Review", label: "代码审查", order: 4 },
  { key: "Staging", label: "预上线", order: 5 },
  { key: "Release", label: "发布上线", order: 6 },
  { key: "Postmortem", label: "复盘总结", order: 7 },
  { key: "Done", label: "已归档", order: 8 },
];

export interface SDLCState {
  id: string;
  project_name: string;
  current_phase: SDLCPhase;
  phase_started_at: string;
  milestones: { id: string; title: string }[];
  transitions: unknown[];
  checklist_for_current_phase: [string, boolean][];
}
