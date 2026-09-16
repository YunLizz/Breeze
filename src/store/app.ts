import { create } from "zustand";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import type {
  AppConfig,
  FileNode,
  FsChangePayload,
  Project,
  SDLCState,
  TerminalInfo,
} from "@/types";
import {
  createPath,
  deletePath,
  getConfig,
  listDir,
  openProject as openProjectIpc,
  readFile,
  renamePath,
  restoreProject,
  setConfig,
  writeFile,
} from "@/services/fs";
import { detectLanguage, baseName, dirName, joinPath } from "@/utils/path";
import { isTauri } from "@/services/ipc";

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

export interface Notice {
  kind: "info" | "error";
  text: string;
}

/** 文件树内联编辑状态（新建 / 重命名） */
export interface TreeEdit {
  mode: "create-file" | "create-dir" | "rename";
  parentDir: string;
  /** rename 时的目标节点路径 */
  targetPath?: string;
  /** 输入框初始值 */
  initialValue: string;
}

interface AppState {
  // ===== 项目 / 文件树 =====
  project: Project | null;
  fileTree: FileNode[];
  treeLoading: boolean;
  /** 已展开的目录 path -> true */
  expandedDirs: Record<string, boolean>;
  /** 已从磁盘加载过子项的目录 path -> true */
  loadedDirs: Record<string, boolean>;

  initWorkspace: () => Promise<void>;
  openProjectByDialog: () => Promise<void>;
  openProject: (path: string) => Promise<void>;
  closeProject: () => Promise<void>;
  /** 重新读取某个目录（不传则读取项目根目录） */
  refreshDir: (dirPath?: string) => Promise<void>;
  toggleDir: (node: FileNode) => Promise<void>;
  createEntry: (parentDir: string, name: string, isDir: boolean) => Promise<boolean>;
  renameEntry: (node: FileNode, newName: string) => Promise<boolean>;
  deleteEntry: (node: FileNode) => Promise<void>;
  applyFsChanges: (payload: FsChangePayload) => Promise<void>;

  // ===== 文件树内联编辑 =====
  treeEdit: TreeEdit | null;
  startCreateEntry: (parentDir: string, isDir: boolean) => Promise<void>;
  startRenameEntry: (node: FileNode) => void;
  cancelTreeEdit: () => void;
  commitTreeEdit: (value: string) => Promise<void>;
  collapseAll: () => void;

  // ===== 配置 =====
  config: AppConfig | null;
  saveConfig: (config: AppConfig) => Promise<void>;

  // ===== 通知 =====
  notice: Notice | null;
  notify: (text: string, kind?: "info" | "error") => void;
  dismissNotice: () => void;

  // ===== 活动栏 =====
  activeActivity: ActivityTab;
  setActiveActivity: (a: ActivityTab) => void;

  // ===== 编辑器 =====
  editorTabs: EditorTab[];
  activeEditorId: string | null;
  openFileByPath: (path: string) => Promise<void>;
  closeEditor: (id: string) => void;
  setActiveEditor: (id: string) => void;
  updateEditorContent: (id: string, content: string) => void;
  markClean: (id: string) => void;
  saveEditor: (id: string) => Promise<void>;
  saveActiveEditor: () => Promise<void>;

  // ===== AI 侧栏 =====
  aiActiveTab: AiSidebarTab;
  setAiActiveTab: (t: AiSidebarTab) => void;
  chatMessages: ChatMessage[];
  sendChat: (content: string, model: string) => Promise<void>;
  clearChat: () => void;

  // ===== 终端 =====
  terminalTabs: TerminalTab[];
  activeTerminalId: string | null;
  addTerminal: (t: TerminalTab) => void;
  closeTerminal: (id: string) => void;
  setActiveTerminal: (id: string) => void;

  // ===== SDLC =====
  sdlc: SDLCState | null;

  // ===== 全局 =====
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

/** 把某个目录的最新子项写回树中 */
function replaceChildren(
  nodes: FileNode[],
  dirPath: string,
  children: FileNode[]
): FileNode[] {
  return nodes.map((n) => {
    if (n.path === dirPath) return { ...n, children };
    if (n.isDir && n.children?.length) {
      return { ...n, children: replaceChildren(n.children, dirPath, children) };
    }
    return n;
  });
}

/** 树中是否已包含该路径（用于判断目录是否已加载） */
function pathInTree(nodes: FileNode[], target: string): boolean {
  for (const n of nodes) {
    if (n.path === target) return true;
    if (n.isDir && n.children?.length && pathInTree(n.children, target)) {
      return true;
    }
  }
  return false;
}

export const useAppStore = create<AppState>((set, get) => ({
  // ===== 项目 / 文件树 =====
  project: null,
  fileTree: [],
  treeLoading: false,
  expandedDirs: {},
  loadedDirs: {},

  initWorkspace: async () => {
    if (!isTauri()) return;
    try {
      const config = await getConfig();
      if (config) set({ config });
    } catch (e) {
      console.warn("读取配置失败", e);
    }
    try {
      const project = await restoreProject();
      if (project) {
        set({ project });
        await get().refreshDir(project.root);
      }
    } catch (e) {
      console.warn("恢复上次项目失败", e);
    }
  },

  openProjectByDialog: async () => {
    if (!isTauri()) {
      get().notify("打开文件夹需要在桌面应用内使用", "error");
      return;
    }
    try {
      const config = get().config;
      const picked = await openDialog({
        directory: true,
        multiple: false,
        title: "打开项目文件夹",
        defaultPath: config?.workspace.defaultProjectDir ?? undefined,
      });
      if (typeof picked === "string") {
        await get().openProject(picked);
      }
    } catch (e) {
      get().notify(`打开文件夹失败：${e}`, "error");
    }
  },

  openProject: async (path) => {
    try {
      const project = await openProjectIpc(path);
      set({
        project,
        fileTree: [],
        expandedDirs: { [project.root]: true },
        loadedDirs: {},
        editorTabs: [],
        activeEditorId: null,
      });
      await get().refreshDir(project.root);
      get().notify(`已打开项目：${project.name}`);
    } catch (e) {
      get().notify(`打开项目失败：${e}`, "error");
    }
  },

  closeProject: async () => {
    set({
      project: null,
      fileTree: [],
      expandedDirs: {},
      loadedDirs: {},
      editorTabs: [],
      activeEditorId: null,
    });
  },

  refreshDir: async (dirPath) => {
    const root = dirPath ?? get().project?.root;
    if (!root) return;
    set({ treeLoading: true });
    try {
      const showHidden = get().config?.workspace.showHiddenFiles ?? false;
      const children = await listDir(root, showHidden);
      if (root === get().project?.root) {
        set({ fileTree: children });
      } else if (pathInTree(get().fileTree, root)) {
        set((s) => ({ fileTree: replaceChildren(s.fileTree, root, children) }));
      }
      set((s) => ({ loadedDirs: { ...s.loadedDirs, [root]: true } }));
    } catch (e) {
      get().notify(`读取目录失败：${e}`, "error");
    } finally {
      set({ treeLoading: false });
    }
  },

  toggleDir: async (node) => {
    const path = node.path;
    const willExpand = !get().expandedDirs[path];
    set((s) => ({ expandedDirs: { ...s.expandedDirs, [path]: willExpand } }));
    if (willExpand && !get().loadedDirs[path]) {
      await get().refreshDir(path);
    }
  },

  createEntry: async (parentDir, name, isDir) => {
    const target = joinPath(parentDir, name);
    try {
      await createPath(target, isDir);
      set((s) => ({ expandedDirs: { ...s.expandedDirs, [parentDir]: true } }));
      await get().refreshDir(parentDir);
      if (!isDir) await get().openFileByPath(target);
      return true;
    } catch (e) {
      get().notify(`创建失败：${e}`, "error");
      return false;
    }
  },

  renameEntry: async (node, newName) => {
    const parent = dirName(node.path);
    const target = joinPath(parent, newName);
    if (target === node.path) return true;
    try {
      await renamePath(node.path, target);
      // 已打开的标签页（含被重命名目录下的文件）同步更新路径
      const isUnder = (p: string) =>
        p === node.path ||
        p.startsWith(node.path + "\\") ||
        p.startsWith(node.path + "/");
      set((s) => ({
        editorTabs: s.editorTabs.map((t) => {
          if (!isUnder(t.path)) return t;
          const nextPath = target + t.path.slice(node.path.length);
          return { ...t, id: nextPath, path: nextPath, name: baseName(nextPath) };
        }),
      }));
      await get().refreshDir(parent);
      return true;
    } catch (e) {
      get().notify(`重命名失败：${e}`, "error");
      return false;
    }
  },

  deleteEntry: async (node) => {
    try {
      await deletePath(node.path);
      // 关闭被删除文件（及其子目录）对应的标签页
      set((s) => {
        const isUnder = (p: string) =>
          p === node.path ||
          p.startsWith(node.path + "\\") ||
          p.startsWith(node.path + "/");
        const tabs = s.editorTabs.filter((t) => !isUnder(t.path));
        const activeEditorId = tabs.some((t) => t.id === s.activeEditorId)
          ? s.activeEditorId
          : tabs[tabs.length - 1]?.id ?? null;
        return { editorTabs: tabs, activeEditorId };
      });
      await get().refreshDir(dirName(node.path));
      get().notify(`已删除：${node.name}`);
    } catch (e) {
      get().notify(`删除失败：${e}`, "error");
    }
  },

  applyFsChanges: async (payload) => {
    const root = get().project?.root;
    if (!root) return;
    const targets = payload.dirs.filter(
      (d) => d === root || get().loadedDirs[d]
    );
    for (const dir of targets) {
      await get().refreshDir(dir);
    }
  },

  // ===== 文件树内联编辑 =====
  treeEdit: null,

  startCreateEntry: async (parentDir, isDir) => {
    set((s) => ({ expandedDirs: { ...s.expandedDirs, [parentDir]: true } }));
    if (!get().loadedDirs[parentDir]) {
      await get().refreshDir(parentDir);
    }
    set({
      treeEdit: {
        mode: isDir ? "create-dir" : "create-file",
        parentDir,
        initialValue: "",
      },
    });
  },

  startRenameEntry: (node) => {
    set({
      treeEdit: {
        mode: "rename",
        parentDir: dirName(node.path),
        targetPath: node.path,
        initialValue: node.name,
      },
    });
  },

  cancelTreeEdit: () => set({ treeEdit: null }),

  commitTreeEdit: async (value) => {
    const edit = get().treeEdit;
    if (!edit) return;
    const name = value.trim();
    if (!name) {
      set({ treeEdit: null });
      return;
    }
    if (name.includes("\\") || name.includes("/")) {
      get().notify("名称不能包含路径分隔符", "error");
      return;
    }
    set({ treeEdit: null });
    if (edit.mode === "rename") {
      const node = { name: baseName(edit.targetPath!), path: edit.targetPath!, isDir: false };
      await get().renameEntry(node, name);
    } else {
      await get().createEntry(edit.parentDir, name, edit.mode === "create-dir");
    }
  },

  collapseAll: () => {
    const root = get().project?.root;
    set({ expandedDirs: root ? { [root]: true } : {} });
  },

  // ===== 配置 =====
  config: null,
  saveConfig: async (config) => {
    try {
      await setConfig(config);
      set({ config });
      get().notify("设置已保存");
    } catch (e) {
      get().notify(`保存设置失败：${e}`, "error");
    }
  },

  // ===== 通知 =====
  notice: null,
  notify: (text, kind = "info") => {
    set({ notice: { kind, text } });
    window.setTimeout(() => {
      if (get().notice?.text === text) set({ notice: null });
    }, 4000);
  },
  dismissNotice: () => set({ notice: null }),

  // ===== 活动栏 =====
  activeActivity: "files",
  setActiveActivity: (a) => set({ activeActivity: a }),

  // ===== 编辑器 =====
  editorTabs: [],
  activeEditorId: null,

  openFileByPath: async (path) => {
    const existing = get().editorTabs.find((t) => t.path === path);
    if (existing) {
      set({ activeEditorId: existing.id });
      return;
    }
    try {
      const content = await readFile(path);
      const tab: EditorTab = {
        id: path,
        path,
        name: baseName(path),
        language: detectLanguage(path),
        content,
        dirty: false,
      };
      set((s) => ({
        editorTabs: [...s.editorTabs, tab],
        activeEditorId: tab.id,
      }));
    } catch (e) {
      get().notify(`打开文件失败：${e}`, "error");
    }
  },

  closeEditor: (id) => {
    const tab = get().editorTabs.find((t) => t.id === id);
    if (tab?.dirty) {
      if (get().config?.editor.autoSave ?? true) {
        void get().saveEditor(id);
      } else {
        get().notify(`「${tab.name}」的未保存修改已丢弃`, "error");
      }
    }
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

  saveEditor: async (id) => {
    const tab = get().editorTabs.find((t) => t.id === id);
    if (!tab || !tab.dirty) return;
    try {
      await writeFile(tab.path, tab.content);
      get().markClean(id);
    } catch (e) {
      get().notify(`保存失败：${e}`, "error");
    }
  },

  saveActiveEditor: async () => {
    const id = get().activeEditorId;
    if (id) await get().saveEditor(id);
  },

  // ===== AI 侧栏 =====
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

    // TODO(M4): 实际调用后端 LLM IPC，此处占位模拟
    await new Promise((r) => setTimeout(r, 600));
    const reply: ChatMessage = {
      id: `a-${Date.now()}`,
      role: "assistant",
      content:
        "（演示响应）后端 LLM 通道（M4）尚未接入，此处会返回真实模型输出。\n\n当前进度：M1 已完成前后端 IPC 联通 + 真实文件读写，左侧文件树读取的是磁盘上的真实目录。",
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

  // ===== 终端 =====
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

  // ===== SDLC =====
  sdlc: DEFAULT_SDLC,

  // ===== 全局 =====
  appInfo: null,
  setAppInfo: (info) => set({ appInfo: info }),
}));
