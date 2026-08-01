import { useState } from "react";
import { useAppStore } from "@/store/app";
import { SDLC_PHASES } from "@/types";
import {
  ChevronRight,
  Play,
  ClipboardCheck,
  Flag,
  CircleAlert,
  CheckCircle2,
} from "lucide-react";

export default function SdlcPanel() {
  const sdlc = useAppStore((s) => s.sdlc);
  if (!sdlc) {
    return (
      <div className="sdlc-panel">
        <div style={{ color: "var(--fg-2)", fontSize: 13 }}>
          当前项目未开启 SDLC 追踪。
          <br />
          在『设置 → SDLC』中启用后即可开始管理流程。
        </div>
      </div>
    );
  }

  const currentOrder =
    SDLC_PHASES.find((p) => p.key === sdlc.current_phase)?.order ?? 0;
  const progress = Math.min(100, (currentOrder / (SDLC_PHASES.length - 1)) * 100);

  const [list, setList] = useState(sdlc.checklist_for_current_phase);

  const toggle = (i: number) =>
    setList((prev) =>
      prev.map((it, idx) => (idx === i ? [it[0], !it[1]] : it))
    );

  const doneCount = list.filter((l) => l[1]).length;
  const totalCount = list.length;

  const setPhase = (phaseKey: typeof sdlc.current_phase) => {
    // TODO: 真正提交到后端，这里本地演示
    useAppStore.setState((s) => ({
      sdlc: s.sdlc
        ? {
            ...s.sdlc,
            current_phase: phaseKey,
            checklist_for_current_phase: SDLC_PHASES.find(
              (p) => p.key === phaseKey
            )?.key === "Requirement"
              ? [
                  ["明确功能范围与边界", false],
                  ["列出非功能需求", false],
                  ["确认可用硬件与工具链", false],
                ]
              : [
                  ["待补充检查项", false],
                  ["完成里程碑定义", false],
                ],
          }
        : s.sdlc,
    }));
    setList(
      useAppStore.getState().sdlc?.checklist_for_current_phase ?? []
    );
  };

  return (
    <div className="sdlc-panel">
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Flag size={14} style={{ color: "var(--accent)" }} />
            SDLC 进度
          </div>
          <div style={{ fontSize: 11, color: "var(--fg-2)" }}>
            {progress.toFixed(0)}%
          </div>
        </div>
        <div className="sdlc-progress">
          <div className="bar">
            <div style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            marginBottom: 4,
            fontWeight: 500,
          }}
        >
          阶段导航
        </div>
        <div className="sdlc-phases">
          {SDLC_PHASES.map((p) => {
            const active = p.key === sdlc.current_phase;
            const done = p.order < currentOrder;
            return (
              <button
                key={p.key}
                onClick={() => setPhase(p.key)}
                className={`sdlc-phase ${active ? "active" : ""} ${done ? "done" : ""}`}
                style={{ cursor: "pointer" }}
              >
                {done && <CheckCircle2 size={10} style={{ marginRight: 2 }} />}
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 4,
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: "var(--fg-2)",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <ClipboardCheck size={12} /> 检查项 ({doneCount}/{totalCount})
          </div>
          <button
            style={{
              fontSize: 11,
              color: "var(--accent)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Play size={10} /> 移至下一阶段
          </button>
        </div>
        <div className="sdlc-checklist">
          {list.map(([text, checked], i) => (
            <label key={i} className={checked ? "done" : ""}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(i)}
              />
              <span>{text}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            fontWeight: 500,
            marginBottom: 4,
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <CircleAlert size={12} /> 为什么要有这个面板？
        </div>
        <div
          style={{
            fontSize: 12,
            color: "var(--fg-1)",
            lineHeight: 1.6,
            padding: 8,
            background: "var(--bg-2)",
            borderRadius: 6,
            border: "1px dashed var(--border)",
          }}
        >
          <div style={{ marginBottom: 4 }}>
            <ChevronRight
              size={12}
              style={{
                verticalAlign: "text-top",
                color: "var(--accent)",
              }}
            />
            对话中 AI 经常忘记"推进到哪一步"。
          </div>
          <div style={{ marginBottom: 4 }}>
            <ChevronRight
              size={12}
              style={{
                verticalAlign: "text-top",
                color: "var(--accent)",
              }}
            />
            此面板将 SDLC 状态保存在 IDE 内（SQLite 持久化），
            每次 LLM 回答前都自动注入当前阶段 + 检查项。
          </div>
          <div>
            <ChevronRight
              size={12}
              style={{
                verticalAlign: "text-top",
                color: "var(--accent)",
              }}
            />
            阶段切换必须显式确认（手动或工具调用），避免 AI 幻觉式跳步。
          </div>
        </div>
      </div>
    </div>
  );
}
