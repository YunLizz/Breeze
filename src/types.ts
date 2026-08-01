// 全局业务类型定义（TS 侧）
// 与 Rust breeze-core / breeze-memory / breeze-terminal 的类型保持对齐

export interface FileNode {
  name: string;
  path: string;
  is_dir: boolean;
  size?: number;
  children?: FileNode[];
}

export interface TerminalInfo {
  id: string;
  title: string;
  kind: "shell" | "build" | "serial" | "flash" | "agent";
  cols?: number;
  rows?: number;
  cwd?: string;
  shell?: string;
  serial_port?: string;
  serial_params?: {
    baud_rate: number;
    data_bits: number;
    stop_bits: number;
    parity: "None" | "Odd" | "Even";
  };
}

export type SDLCPhaseKey =
  | "Requirement"
  | "Design"
  | "Implementation"
  | "Testing"
  | "Review"
  | "Release";

export interface SDLCPhaseMeta {
  key: SDLCPhaseKey;
  label: string;
  order: number;
  description: string;
  color: string;
  defaultChecklist: string[];
}

export const SDLC_PHASES: SDLCPhaseMeta[] = [
  {
    key: "Requirement",
    label: "需求阶段",
    order: 0,
    description: "明确功能、非功能、约束、验收标准",
    color: "#60a5fa",
    defaultChecklist: [
      "明确功能范围与边界",
      "列出非功能需求（性能/安全/兼容）",
      "确认可用硬件与工具链",
    ],
  },
  {
    key: "Design",
    label: "设计阶段",
    order: 1,
    description: "架构/模块/数据结构/接口协议设计",
    color: "#c084fc",
    defaultChecklist: [
      "系统架构图 / 模块划分",
      "关键数据结构与接口定义",
      "错误处理与重试策略",
    ],
  },
  {
    key: "Implementation",
    label: "开发阶段",
    order: 2,
    description: "编码实现，按任务拆分推进",
    color: "#34d399",
    defaultChecklist: [
      "搭建脚手架 / 编译通过",
      "核心逻辑实现",
      "自测关键路径",
    ],
  },
  {
    key: "Testing",
    label: "测试阶段",
    order: 3,
    description: "单元/集成/硬件回归测试",
    color: "#fbbf24",
    defaultChecklist: [
      "单元测试覆盖核心模块",
      "集成测试通过",
      "硬件在环 (HIL) / 烧录验证",
    ],
  },
  {
    key: "Review",
    label: "审查阶段",
    order: 4,
    description: "代码审查 + 安全/性能/可维护性审查",
    color: "#f59e0b",
    defaultChecklist: [
      "代码静态检查 (clippy / lint)",
      "架构对齐与技术债评估",
      "AI 审查报告归档",
    ],
  },
  {
    key: "Release",
    label: "发布阶段",
    order: 5,
    description: "打包、固件发布、文档、版本管理",
    color: "#f87171",
    defaultChecklist: [
      "打包 / 签名 / 哈希",
      "Release Notes 与变更日志",
      "文档与示例工程更新",
    ],
  },
];

export interface SdlcChecklistItem {
  text: string;
  done: boolean;
}

export interface SdlcMilestone {
  id: string;
  title: string;
  target_phase: SDLCPhaseKey;
  deadline?: string;
  done: boolean;
}

export interface SdlcTransition {
  id: string;
  from_phase: SDLCPhaseKey;
  to_phase: SDLCPhaseKey;
  actor: "user" | "ai" | "auto";
  at: string;
  note?: string;
  artifact?: string;
}

export interface SDLCState {
  id: string;
  project_name: string;
  current_phase: SDLCPhaseKey;
  phase_started_at: string;
  milestones: SdlcMilestone[];
  transitions: SdlcTransition[];
  checklist_for_current_phase: [string, boolean][];
}
