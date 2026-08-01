import { SDLC_PHASES } from "@/types";
import { useAppStore } from "@/store/app";
import {
  Flag,
  ClipboardCheck,
  TrendingUp,
  Play,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

export default function SdlcOverview() {
  const sdlc = useAppStore((s) => s.sdlc);
  if (!sdlc) {
    return (
      <div
        style={{
          padding: 12,
          fontSize: 12,
          color: "var(--fg-2)",
          lineHeight: 1.6,
        }}
      >
        当前未启用 SDLC 追踪。
        <br />
        在右侧『AI 设置』面板启用即可。
      </div>
    );
  }
  const current =
    SDLC_PHASES.find((p) => p.key === sdlc.current_phase) ?? SDLC_PHASES[0];
  const progress = Math.min(
    100,
    (current.order / (SDLC_PHASES.length - 1)) * 100
  );
  const list: [string, boolean][] = sdlc.checklist_for_current_phase;
  const done = list.filter((l: [string, boolean]) => l[1]).length;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 12,
        height: "100%",
      }}
    >
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          <Flag size={14} style={{ color: "var(--accent)" }} />
          {sdlc.project_name}
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <TrendingUp size={12} />
          当前阶段：
          <span style={{ color: "var(--accent)", fontWeight: 600 }}>
            {current.label}
          </span>
          · 总体 {progress.toFixed(0)}%
        </div>
        <div
          style={{
            marginTop: 6,
            height: 6,
            background: "var(--bg-2)",
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background:
                "linear-gradient(90deg, var(--accent), var(--accent-2))",
            }}
          />
        </div>
      </div>

      <div
        style={{
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          padding: 8,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            marginBottom: 6,
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <ClipboardCheck size={12} /> 阶段检查项（{done}/{list.length}）
        </div>
        {list.map(([text, checked]: [string, boolean], i: number) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 0",
              fontSize: 12,
              color: checked ? "var(--fg-2)" : "var(--fg-1)",
              textDecoration: checked ? "line-through" : "none",
            }}
          >
            <CheckCircle2
              size={12}
              style={{
                color: checked ? "var(--accent-2)" : "var(--bg-3)",
                flexShrink: 0,
              }}
            />
            <span>{text}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          padding: 8,
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-2)",
            marginBottom: 2,
          }}
        >
          快捷跳转
        </div>
        {SDLC_PHASES.map((p, i) => {
          const isCur = p.key === sdlc.current_phase;
          const done = i < current.order;
          return (
            <div
              key={p.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 6px",
                borderRadius: 4,
                background: isCur
                  ? "color-mix(in srgb, var(--accent) 18%, transparent)"
                  : "transparent",
                color: isCur
                  ? "var(--accent)"
                  : done
                  ? "var(--accent-2)"
                  : "var(--fg-1)",
                fontSize: 12,
              }}
            >
              {done ? (
                <CheckCircle2 size={12} />
              ) : isCur ? (
                <Play size={12} />
              ) : (
                <ChevronRight size={12} style={{ opacity: 0.4 }} />
              )}
              {p.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
