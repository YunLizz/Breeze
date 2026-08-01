import { create } from "zustand";
import type { FileNode, TerminalInfo, SDLCState } from "@/types";

export type ActivityTab =
  | "files"
  | "search"
  | "sdlc"
  | "terminal"
  | "embedded"
  | "settings";

export type AiSidebarTab = "chat" | "sdlc" | "memory" | "workflows" | "settings";

export interface EditorTab {
  id: string;
  path: string;
  name: string;
  content: string;
  dirty: boolean;
  language: string;
}

export interface ChatMessage {
  id: string;
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  timestamp: number;
}

export interface TerminalTab {
  id: string;
  title: string;
  kind: "shell" | "build" | "serial" | "flash" | "agent";
  terminalInfo?: TerminalInfo;
}

interface AppState {
  // 项目
  projectPath: string | null;
  projectName: string | null;
  fileTree: FileNode[];

  // 活动栏
  activeActivity: ActivityTab;
  setActiveActivity: (a: ActivityTab) => void;

  // 编辑器
  editorTabs: EditorTab[];
  activeEditorId: string | null;
  openFile: (path: string, name: string, language?: string, content?: string) => void;
  closeEditor: (id: string) => void;
  setActiveEditor: (id: string) => void;
  updateEditorContent: (id: string, content: string) => void;
  markClean: (id: string) => void;

  // AI 侧栏
  aiActiveTab: AiSidebarTab;
  setAiActiveTab: (t: AiSidebarTab) => void;
  chatMessages: ChatMessage[];
  sendChat: (content: string, model: string) => Promise<void>;
  clearChat: () => void;

  // 终端
  terminalTabs: TerminalTab[];
  activeTerminalId: string | null;
  addTerminal: (t: TerminalTab) => void;
  closeTerminal: (id: string) => void;
  setActiveTerminal: (id: string) => void;

  // SDLC
  sdlc: SDLCState | null;

  // 全局状态
  appInfo: {
    name: string;
    version: string;
    platform: string;
    arch: string;
  } | null;
  setAppInfo: (info: {
    name: string;
    version: string;
    platform: string;
    arch: string;
  }) => void;
}

const DEFAULT_SDLC: SDLCState = {
  id: "demo",
  project_name: "未命名项目",
  current_phase: "Requirement",
  phase_started_at: new Date().toISOString(),
  milestones: [],
  transitions: [],
  checklist_for_current_phase: [
    ["明确功能范围与边界", false],
    ["列出非功能需求（性能/安全/兼容）", false],
    ["确认可用硬件与工具链", false],
  ],
};

export const useAppStore = create<AppState>((set, get) => ({
  projectPath: null,
  projectName: null,
  fileTree: [
    {
      name: "README.md",
      path: "README.md",
      is_dir: false,
      size: 1024,
      children: undefined,
    },
    {
      name: "src",
      path: "src",
      is_dir: true,
      size: undefined,
      children: [
        {
          name: "main.rs",
          path: "src/main.rs",
          is_dir: false,
          size: 2048,
          children: undefined,
        },
      ],
    },
  ],

  activeActivity: "files",
  setActiveActivity: (a) => set({ activeActivity: a }),

  editorTabs: [],
  activeEditorId: null,

  openFile: (path, name, language = "plaintext", content) => {
    const existing = get().editorTabs.find((t) => t.path === path);
    if (existing) {
      set({ activeEditorId: existing.id });
      return;
    }
    const tab: EditorTab = {
      id: path,
      path,
      name,
      language,
      content: content ?? `// ${name}\n// 欢迎使用清风 IDE\n`,
      dirty: false,
    };
    set((s) => ({
      editorTabs: [...s.editorTabs, tab],
      activeEditorId: tab.id,
    }));
  },

  closeEditor: (id) => {
    set((s) => {
      const tabs = s.editorTabs.filter((t) => t.id !== id);
      const nextActive =
        s.activeEditorId === id
          ? tabs[tabs.length - 1]?.id ?? null
          : s.activeEditorId;
      return { editorTabs: tabs, activeEditorId: nextActive };
    });
  },

  setActiveEditor: (id) => set({ activeEditorId: id }),
  updateEditorContent: (id, content) =>
    set((s) => ({
      editorTabs: s.editorTabs.map((t) =>
        t.id === id ? { ...t, content, dirty: true } : t
      ),
    })),
  markClean: (id) =>
    set((s) => ({
      editorTabs: s.editorTabs.map((t) => (t.id === id ? { ...t, dirty: false } : t)),
    })),

  aiActiveTab: "chat",
  setAiActiveTab: (t) => set({ aiActiveTab: t }),

  chatMessages: [
    {
      id: "welcome",
      role: "assistant",
      content:
        "你好！我是清风 AI 助手 🌬️\n\n我可以帮你：\n• 阅读、生成和审查代码\n• 在终端中执行命令（编译、烧录、测试）\n• 跟踪 SDLC 阶段进度，避免对话中遗忘推进\n• 截图并调用多模态模型解读界面/电路图/波形\n\n试试打开一个项目，或者直接和我聊聊你的需求。",
      timestamp: Date.now(),
    },
  ],

  sendChat: async (content, _model) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
      timestamp: Date.now(),
    };
    set((s) => ({ chatMessages: [...s.chatMessages, userMsg] }));

    // TODO: 实际调用后端 LLM IPC，此处占位模拟
    await new Promise((r) => setTimeout(r, 600));
    const reply: ChatMessage = {
      id: `a-${Date.now()}`,
      role: "assistant",
      content:
        "（演示响应）后端 IPC 对接后此处会返回真实模型输出。\n\n当前 MVP 骨架运行正常，前端布局/状态管理/样式均已就绪。下一步：\n1. 对接 Tauri 命令 (`invoke('greet', { name: '清风' })`) 验证前后端联通\n2. 接入 Monaco Editor 的多语言配置\n3. 接入 xterm.js + portable-pty 的端到端通信",
      timestamp: Date.now(),
    };
    set((s) => ({ chatMessages: [...s.chatMessages, reply] }));
  },

  clearChat: () =>
    set({
      chatMessages: [
        {
          id: "welcome-2",
          role: "assistant",
          content: "对话已清空。有什么可以帮你的？",
          timestamp: Date.now(),
        },
      ],
    }),

  terminalTabs: [
    {
      id: "term-1",
      title: "PowerShell",
      kind: "shell",
    },
    {
      id: "term-2",
      title: "串口监视器",
      kind: "serial",
    },
  ],
  activeTerminalId: "term-1",
  addTerminal: (t) =>
    set((s) => ({
      terminalTabs: [...s.terminalTabs, t],
      activeTerminalId: t.id,
    })),
  closeTerminal: (id) =>
    set((s) => {
      const tabs = s.terminalTabs.filter((t) => t.id !== id);
      return {
        terminalTabs: tabs,
        activeTerminalId: s.activeTerminalId === id ? tabs[0]?.id ?? null : s.activeTerminalId,
      };
    }),
  setActiveTerminal: (id) => set({ activeTerminalId: id }),

  sdlc: DEFAULT_SDLC,

  appInfo: null,
  setAppInfo: (info) => set({ appInfo: info }),
}));
