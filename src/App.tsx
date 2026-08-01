import { useEffect } from "react";
import { useAppStore } from "@/store/app";
import { getAppInfo, greet } from "@/services/ipc";
import TitleBar from "@/components/layout/TitleBar";
import StatusBar from "@/components/layout/StatusBar";
import ActivityBar from "@/components/layout/ActivityBar";
import Sidebar from "@/components/layout/Sidebar";
import EditorPanel from "@/components/editor/EditorPanel";
import TerminalPanel from "@/components/terminal/TerminalPanel";
import AiSidebar from "@/components/ai/AiSidebar";

export default function App() {
  const setAppInfo = useAppStore((s) => s.setAppInfo);

  useEffect(() => {
    (async () => {
      try {
        const info = await getAppInfo();
        setAppInfo(info);
        console.log(await greet("清风"));
      } catch (e) {
        console.warn("IPC 未就绪（可能是非 Tauri 环境）", e);
      }
    })();
  }, [setAppInfo]);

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
    </div>
  );
}
