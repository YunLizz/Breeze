import { useEffect, useState } from "react";
import { useAppStore } from "@/store/app";
import type { AppConfig, ThemeName } from "@/types";
import {
  Palette,
  Type,
  Moon,
  Sun,
  Monitor,
  FolderOpen,
  Save,
  KeyRound,
  Eye,
  RotateCcw,
} from "lucide-react";

const DEFAULTS: AppConfig = {
  theme: "dark",
  editor: {
    fontFamily: "JetBrains Mono, Consolas, monospace",
    fontSize: 14,
    tabSize: 4,
    autoSave: true,
  },
  ai: { providers: [], defaultProvider: null, workflows: [] },
  workspace: { lastProject: null, defaultProjectDir: null, showHiddenFiles: false },
};

export default function SettingsPanel() {
  const config = useAppStore((s) => s.config);
  const saveConfig = useAppStore((s) => s.saveConfig);
  const refreshDir = useAppStore((s) => s.refreshDir);
  const notify = useAppStore((s) => s.notify);

  const [draft, setDraft] = useState<AppConfig>(config ?? DEFAULTS);
  const [dirty, setDirty] = useState(false);

  // 后端配置加载完成后同步到本地草稿
  useEffect(() => {
    if (config) {
      setDraft(config);
      setDirty(false);
    }
  }, [config]);

  const patch = (fn: (c: AppConfig) => AppConfig) => {
    setDraft((d) => fn(d));
    setDirty(true);
  };

  const onSave = async () => {
    await saveConfig(draft);
    setDirty(false);
    notify("设置已写入 config.toml");
    void refreshDir();
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 12,
        overflowY: "auto",
      }}
    >
      <div className="settings-card">
        <div className="settings-card-title">
          <Palette size={14} style={{ color: "var(--accent)" }} /> 外观
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <div style={{ fontSize: 11, color: "var(--fg-2)", marginBottom: 4 }}>
              主题
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {(
                [
                  ["dark", "深色", Moon],
                  ["light", "浅色", Sun],
                  ["system", "跟随系统", Monitor],
                ] as const
              ).map(([k, label, Icon]) => (
                <button
                  key={k}
                  onClick={() => patch((c) => ({ ...c, theme: k as ThemeName }))}
                  style={{
                    flex: 1,
                    padding: "6px 8px",
                    fontSize: 11,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    borderRadius: 4,
                    background:
                      draft.theme === k
                        ? "color-mix(in srgb, var(--accent) 25%, transparent)"
                        : "var(--bg-3)",
                    color: draft.theme === k ? "var(--accent)" : "var(--fg-1)",
                    border:
                      "1px solid " +
                      (draft.theme === k
                        ? "color-mix(in srgb, var(--accent) 60%, transparent)"
                        : "var(--border)"),
                  }}
                >
                  <Icon size={12} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <label className="settings-label">
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Type size={11} /> 编辑器字号
              </div>
              <input
                type="number"
                min={10}
                max={32}
                value={draft.editor.fontSize}
                onChange={(e) =>
                  patch((c) => ({
                    ...c,
                    editor: { ...c.editor, fontSize: Number(e.target.value) || 14 },
                  }))
                }
                style={{ fontSize: 12 }}
              />
            </label>
            <label className="settings-label">
              Tab 大小
              <input
                type="number"
                min={1}
                max={8}
                value={draft.editor.tabSize}
                onChange={(e) =>
                  patch((c) => ({
                    ...c,
                    editor: { ...c.editor, tabSize: Number(e.target.value) || 4 },
                  }))
                }
                style={{ fontSize: 12 }}
              />
            </label>
          </div>

          <label className="settings-check">
            <input
              type="checkbox"
              checked={draft.editor.autoSave}
              onChange={(e) =>
                patch((c) => ({
                  ...c,
                  editor: { ...c.editor, autoSave: e.target.checked },
                }))
              }
            />
            自动保存（编辑器失焦时写入磁盘）
          </label>
        </div>
      </div>

      <div className="settings-card">
        <div className="settings-card-title">
          <FolderOpen size={14} style={{ color: "var(--accent-2)" }} /> 工作区
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <label className="settings-label">
            默认项目目录（打开文件夹对话框的起始位置）
            <input
              value={draft.workspace.defaultProjectDir ?? ""}
              placeholder="例如 d:\\Code"
              onChange={(e) =>
                patch((c) => ({
                  ...c,
                  workspace: {
                    ...c.workspace,
                    defaultProjectDir: e.target.value || null,
                  },
                }))
              }
              style={{ fontSize: 12, fontFamily: "JetBrains Mono, monospace" }}
            />
          </label>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={draft.workspace.showHiddenFiles}
              onChange={(e) =>
                patch((c) => ({
                  ...c,
                  workspace: { ...c.workspace, showHiddenFiles: e.target.checked },
                }))
              }
            />
            <Eye size={12} /> 文件树显示隐藏文件（以 . 开头）
          </label>
          {draft.workspace.lastProject && (
            <div style={{ fontSize: 11, color: "var(--fg-2)" }}>
              上次打开的项目：
              <code style={{ marginLeft: 4 }}>{draft.workspace.lastProject}</code>
            </div>
          )}
        </div>
      </div>

      <div className="settings-card">
        <div className="settings-card-title">
          <KeyRound size={14} style={{ color: "var(--warning)" }} /> AI 模型配置
        </div>
        <div style={{ fontSize: 11, color: "var(--fg-2)", lineHeight: 1.6 }}>
          模型 / API Key / 工作流配置在右侧 AI 面板的
          <span
            style={{
              margin: "0 4px",
              padding: "1px 6px",
              background: "var(--bg-0)",
              borderRadius: 3,
              color: "var(--accent)",
            }}
          >
            ⚙ 设置
          </span>
          选项卡中维护（M4 接入）。
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
        <button
          className="btn-ghost"
          onClick={() => {
            setDraft(config ?? DEFAULTS);
            setDirty(false);
          }}
        >
          <RotateCcw size={14} /> 还原
        </button>
        <button className="btn-primary" onClick={() => void onSave()} disabled={!dirty}>
          <Save size={14} /> {dirty ? "应用设置" : "已保存"}
        </button>
      </div>
    </div>
  );
}
