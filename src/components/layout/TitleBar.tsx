import { useAppStore } from "@/store/app";

export default function TitleBar() {
  const appInfo = useAppStore((s) => s.appInfo);
  const projectName = useAppStore((s) => s.projectName);
  const activeEditor = useAppStore(
    (s) => s.editorTabs.find((t) => t.id === s.activeEditorId)?.name
  );

  const title = [
    appInfo?.name ?? "清风 IDE",
    projectName,
    activeEditor,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <div className="title-bar">
      <div className="title">
        <div className="logo" />
        <span>{title}</span>
      </div>
      <div className="menu">
        <button>文件</button>
        <button>编辑</button>
        <button>视图</button>
        <button>项目</button>
        <button>终端</button>
        <button>AI</button>
        <button>帮助</button>
      </div>
      <div style={{ width: 100 }} />
    </div>
  );
}
