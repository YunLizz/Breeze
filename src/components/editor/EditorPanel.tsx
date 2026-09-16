import Editor, { type OnMount } from "@monaco-editor/react";
import { useAppStore } from "@/store/app";
import { X, FileCode2, Sparkles, FolderOpen, FilePlus } from "lucide-react";
import { useCallback } from "react";

export default function EditorPanel() {
  const tabs = useAppStore((s) => s.editorTabs);
  const activeId = useAppStore((s) => s.activeEditorId);
  const setActive = useAppStore((s) => s.setActiveEditor);
  const closeEditor = useAppStore((s) => s.closeEditor);
  const updateContent = useAppStore((s) => s.updateEditorContent);
  const config = useAppStore((s) => s.config);
  const project = useAppStore((s) => s.project);
  const openProjectByDialog = useAppStore((s) => s.openProjectByDialog);
  const startCreateEntry = useAppStore((s) => s.startCreateEntry);
  const saveActiveEditor = useAppStore((s) => s.saveActiveEditor);

  const active = tabs.find((t) => t.id === activeId);

  const saveIfAutoSave = useCallback(() => {
    if (useAppStore.getState().config?.editor.autoSave ?? true) {
      void saveActiveEditor();
    }
  }, [saveActiveEditor]);

  const handleMount: OnMount = useCallback(
    (editor, monaco) => {
      editor.focus();
      // Ctrl/Cmd + S 保存
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        void useAppStore.getState().saveActiveEditor();
      });
      // 失焦自动保存
      editor.onDidBlurEditorText(() => saveIfAutoSave());
    },
    [saveIfAutoSave]
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        minWidth: 0,
      }}
    >
      <div className="editor-tabs">
        {tabs.length === 0 && (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              fontSize: 12,
              color: "var(--fg-2)",
              gap: 6,
            }}
          >
            <Sparkles size={14} style={{ color: "var(--accent)" }} />
            <span>打开一个文件开始编辑，或直接与右侧 AI 助手对话</span>
          </div>
        )}
        {tabs.map((t) => (
          <div
            key={t.id}
            className={`tab ${t.id === activeId ? "active" : ""}`}
            onClick={() => setActive(t.id)}
            title={t.path}
          >
            <FileCode2 size={12} />
            <span>
              {t.name}
              {t.dirty ? (
                <span
                  style={{
                    marginLeft: 4,
                    color: "var(--warning)",
                    fontSize: 14,
                    lineHeight: 1,
                  }}
                >
                  •
                </span>
              ) : null}
            </span>
            <button
              className="close-btn"
              onClick={(e) => {
                e.stopPropagation();
                closeEditor(t.id);
              }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      <div className="editor-wrapper">
        {tabs.length === 0 ? (
          <div className="editor-empty">
            <div className="big-logo">清风</div>
            <h2>清风 IDE · Breeze</h2>
            <div className="tips">
              <span>AI 驱动的智能开发环境</span>
              <span>嵌入式友好 · 串口监视 · 多模型路由 · SDLC 流程追踪</span>
              <span>
                {project
                  ? `当前项目：${project.name} · 双击左侧文件树中的文件即可打开`
                  : "先打开一个文件夹作为项目，再双击文件树中的文件开始编辑"}
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button
                className="btn-primary"
                onClick={() => void openProjectByDialog()}
              >
                <FolderOpen size={14} /> 打开文件夹
              </button>
              {project && (
                <button
                  className="btn-ghost"
                  onClick={() => void startCreateEntry(project.root, false)}
                >
                  <FilePlus size={14} /> 新建文件
                </button>
              )}
            </div>
          </div>
        ) : active ? (
          <Editor
            key={active.id}
            path={active.path}
            language={active.language}
            value={active.content}
            onChange={(v) => updateContent(active.id, v ?? "")}
            theme="vs-dark"
            onMount={handleMount}
            options={{
              fontSize: config?.editor.fontSize ?? 14,
              fontFamily:
                config?.editor.fontFamily ??
                "JetBrains Mono, Consolas, 'Courier New', monospace",
              tabSize: config?.editor.tabSize ?? 4,
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              cursorBlinking: "smooth",
              renderLineHighlight: "all",
              padding: { top: 12, bottom: 12 },
              wordWrap: "on",
              bracketPairColorization: { enabled: true },
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
