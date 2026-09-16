import { useEffect } from "react";
import { useAppStore } from "@/store/app";
import { getAppInfo, isTauri } from "@/services/ipc";
import { onFsChanged } from "@/services/fs";
import TitleBar from "@/components/layout/TitleBar";
import StatusBar from "@/components/layout/StatusBar";
import ActivityBar from "@/components/layout/ActivityBar";
import Sidebar from "@/components/layout/Sidebar";
import EditorPanel from "@/components/editor/EditorPanel";
import TerminalPanel from "@/components/terminal/TerminalPanel";
import AiSidebar from "@/components/ai/AiSidebar";

export default function App() {
  const setAppInfo = useAppStore((s) => s.setAppInfo);
  const initWorkspace = useAppStore((s) => s.initWorkspace);
  const applyFsChanges = useAppStore((s) => s.applyFsChanges);
  const notice = useAppStore((s) => s.notice);
  const dismissNotice = useAppStore((s) => s.dismissNotice);

  // 应用信息 + 工作区初始化（配置 / 上次项目）
  useEffect(() => {
    (async () => {
      try {
        const info = await getAppInfo();
        setAppInfo(info);
      } catch (e) {
        console.warn("IPC 未就绪（可能是非 Tauri 环境）", e);
      }
    })();
    void initWorkspace();
  }, [setAppInfo, initWorkspace]);

  // 文件变更事件（后端 700ms 聚合）→ 防抖刷新文件树
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let timer: number | undefined;
    let disposed = false;

    void onFsChanged((payload) => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => void applyFsChanges(payload), 250);
    }).then((u) => {
      if (disposed) u();
      else unlisten = u;
    });

    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      unlisten?.();
    };
  }, [applyFsChanges]);

  // 全局快捷键：Ctrl+S 保存 / Ctrl+O 打开文件夹
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        void useAppStore.getState().saveActiveEditor();
      } else if (key === "o") {
        e.preventDefault();
        void useAppStore.getState().openProjectByDialog();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 拖拽文件到窗口 → 在编辑器中打开
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    let disposed = false;
    (async () => {
      try {
        const { getCurrentWebview } = await import("@tauri-apps/api/webview");
        const u = await getCurrentWebview().onDragDropEvent((event) => {
          if (event.payload.type !== "drop") return;
          const path = event.payload.paths?.[0];
          if (path) void useAppStore.getState().openFileByPath(path);
        });
        if (disposed) u();
        else unlisten = u;
      } catch (e) {
        console.warn("注册拖拽事件失败", e);
      }
    })();
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  return (
    <div className="app-shell">
      <TitleBar />

      <div className="main-area">
        <ActivityBar />
        <Sidebar />

        <div className="center-area">
          <EditorPanel />
          <TerminalPanel />
        </div>

        <AiSidebar />
      </div>

      <StatusBar />

      {notice && (
        <div
          className={`notice ${notice.kind}`}
          onClick={dismissNotice}
          title="点击关闭"
        >
          {notice.text}
        </div>
      )}
    </div>
  );
}
