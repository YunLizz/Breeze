import { useMemo, useState } from "react";
import { useAppStore } from "@/store/app";
import type { FileNode } from "@/types";
import type { LucideIcon } from "lucide-react";
import {
  ChevronRight,
  ChevronDown,
  FileText,
  Folder,
  FolderOpen as FolderOpenIcon,
  FileCode,
  FileJson,
  FileCog,
  Terminal,
} from "lucide-react";

const LANG_ICONS: Record<string, LucideIcon> = {
  rs: FileCode,
  ts: FileCode,
  tsx: FileCode,
  js: FileCode,
  jsx: FileCode,
  py: FileCode,
  c: FileCode,
  cpp: FileCode,
  h: FileCode,
  hpp: FileCode,
  ino: Terminal,
  json: FileJson,
  toml: FileCog,
  yaml: FileCog,
  yml: FileCog,
  md: FileText,
  txt: FileText,
};

function extOf(name: string): string {
  const idx = name.lastIndexOf(".");
  if (idx === -1) return "";
  return name.slice(idx + 1).toLowerCase();
}

function FileIcon({ name }: { name: string }) {
  const ext = extOf(name);
  const Icon = LANG_ICONS[ext] ?? FileText;
  return <Icon size={14} style={{ color: "var(--fg-2)" }} />;
}

function TreeNode({
  node,
  depth,
  onSelect,
}: {
  node: FileNode;
  depth: number;
  onSelect: (n: FileNode) => void;
}) {
  const [open, setOpen] = useState(depth === 0);
  const activeEditorId = useAppStore((s) => s.activeEditorId);

  if (node.is_dir) {
    return (
      <div>
        <div
          className="node dir"
          onClick={() => setOpen((o) => !o)}
          style={{ paddingLeft: 8 + depth * 12 }}
        >
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          {open ? (
            <FolderOpenIcon size={14} style={{ color: "#d4a72c" }} />
          ) : (
            <Folder size={14} style={{ color: "#d4a72c" }} />
          )}
          <span className="name">{node.name}</span>
        </div>
        {open && node.children && (
          <div>
            {node.children.map((c, i) => (
              <TreeNode
                key={c.path + i}
                node={c}
                depth={depth + 1}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const LANG_MAP: Record<string, string> = {
    rs: "rust",
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    py: "python",
    c: "c",
    cpp: "cpp",
    h: "cpp",
    hpp: "cpp",
    json: "json",
    toml: "toml",
    yaml: "yaml",
    yml: "yaml",
    md: "markdown",
    html: "html",
    css: "css",
  };

  const openFile = useAppStore((s) => s.openFile);

  return (
    <div
      className={`node file ${activeEditorId === node.path ? "active" : ""}`}
      style={{ paddingLeft: 8 + depth * 12 }}
      onClick={() => {
        openFile(
          node.path,
          node.name,
          LANG_MAP[extOf(node.name)] ?? "plaintext",
          undefined
        );
        onSelect(node);
      }}
    >
      <span style={{ width: 12 }} />
      <FileIcon name={node.name} />
      <span className="name">{node.name}</span>
    </div>
  );
}

export default function FileTree() {
  const tree = useAppStore((s) => s.fileTree);
  const projectName = useAppStore((s) => s.projectName ?? "演示项目");

  const items = useMemo(() => tree, [tree]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 12px",
          fontWeight: 600,
          fontSize: 11,
          color: "var(--fg-1)",
          textTransform: "uppercase",
          letterSpacing: 0.3,
        }}
      >
        <ChevronDown size={12} />
        <span>{projectName}</span>
      </div>
      <div className="file-tree">
        {items.map((n, i) => (
          <TreeNode
            key={n.path + i}
            node={n}
            depth={0}
            onSelect={() => {}}
          />
        ))}
      </div>
    </div>
  );
}
