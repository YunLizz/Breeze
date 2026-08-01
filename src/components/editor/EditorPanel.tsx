import Editor from "@monaco-editor/react";
import { useAppStore } from "@/store/app";
import {
  X,
  FileCode2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { useEffect, useRef } from "react";

export default function EditorPanel() {
  const tabs = useAppStore((s) => s.editorTabs);
  const activeId = useAppStore((s) => s.activeEditorId);
  const setActive = useAppStore((s) => s.setActiveEditor);
  const closeEditor = useAppStore((s) => s.closeEditor);
  const updateContent = useAppStore((s) => s.updateEditorContent);
  const active = tabs.find((t) => t.id === activeId);
  const editorRef = useRef<unknown>(null);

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
            <div className="big-logo">BR</div>
            <h2>清风 IDE · Breeze</h2>
            <div className="tips">
              <span>AI 驱动的智能开发环境</span>
              <span>
                嵌入式友好 · 串口监视 · 多模型路由 · SDLC 流程追踪
              </span>
              <span>
                <AlertTriangle
                  size={12}
                  style={{
                    display: "inline-block",
                    verticalAlign: "text-top",
                    marginRight: 4,
                  }}
                />
                点击左侧文件树的示例文件以开始
              </span>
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
            onMount={(e) => {
              editorRef.current = e;
              e.focus();
            }}
            options={{
              fontSize: 14,
              fontFamily:
                "JetBrains Mono, Consolas, 'Courier New', monospace",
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
