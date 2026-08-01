import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/store/app";
import {
  Send,
  Paperclip,
  Camera,
  Workflow as WorkflowIcon,
  FolderGit2,
  Image as ImageIcon,
  Bot,
  User,
  Trash2,
} from "lucide-react";

export default function ChatPanel() {
  const messages = useAppStore((s) => s.chatMessages);
  const sendChat = useAppStore((s) => s.sendChat);
  const clearChat = useAppStore((s) => s.clearChat);
  const [draft, setDraft] = useState("");
  const [model, setModel] = useState("deepseek-chat");
  const [workflow, setWorkflow] = useState("default");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const submit = async () => {
    const text = draft.trim();
    if (!text || loading) return;
    setDraft("");
    setLoading(true);
    try {
      await sendChat(text, model);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="ai-conversation" ref={scrollRef}>
        {messages.map((m) => (
          <div
            key={m.id}
            className={`ai-message ${m.role === "user" ? "user" : "assistant"}`}
          >
            <div className="avatar">
              {m.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className="bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="ai-message assistant">
            <div className="avatar">
              <Bot size={14} />
            </div>
            <div className="bubble" style={{ opacity: 0.8 }}>
              <span
                style={{
                  display: "inline-block",
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  marginRight: 8,
                  animation: "pulse 1s infinite",
                }}
              />
              正在思考…
              <style>{`@keyframes pulse{0%,100%{opacity:0.4}50%{opacity:1}}`}</style>
            </div>
          </div>
        )}
      </div>

      <div className="ai-input">
        <div className="meta">
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              模型
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                <option value="deepseek-chat">DeepSeek V3</option>
                <option value="deepseek-reasoner">DeepSeek R1</option>
                <option value="gpt-4o-mini">GPT-4o Mini</option>
                <option value="gpt-4o">GPT-4o (多模态)</option>
                <option value="qwen2.5-coder">Qwen 2.5 Coder</option>
                <option value="custom">自定义...</option>
              </select>
            </label>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <WorkflowIcon size={12} />
              工作流
              <select
                value={workflow}
                onChange={(e) => setWorkflow(e.target.value)}
              >
                <option value="default">纯对话（默认）</option>
                <option value="code-review">代码审查流</option>
                <option value="bugfix">Bug 诊断→截图→修复</option>
                <option value="embedded-firmware">嵌入式固件开发流</option>
                <option value="design-first">设计文档驱动开发</option>
              </select>
            </label>
          </div>
          <button
            onClick={() => clearChat()}
            style={{
              color: "var(--fg-2)",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <Trash2 size={11} />
            清空
          </button>
        </div>
        <textarea
          placeholder="给清风 AI 发消息，用 Shift+Enter 换行，Enter 发送…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className="bottom">
          <div className="tools">
            <button title="附加文件">
              <Paperclip size={14} />
            </button>
            <button title="选择项目上下文">
              <FolderGit2 size={14} />
            </button>
            <button title="截图并解读">
              <Camera size={14} />
            </button>
            <button title="上传图片（多模态）">
              <ImageIcon size={14} />
            </button>
          </div>
          <button className="send-btn" onClick={submit} disabled={loading || !draft.trim()}>
            <Send size={14} />
            发送
          </button>
        </div>
      </div>
    </>
  );
}
