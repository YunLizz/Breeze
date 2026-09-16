import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/store/app";
import type { FileNode } from "@/types";
import { extOf } from "@/utils/path";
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
  FilePlus,
  FolderPlus,
  Pencil,
  Trash2,
  RefreshCw,
  FolderOpen,
} from "lucide-react";

const INDENT = 12;

const EXT_ICONS: Record<string, LucideIcon> = {
  rs: FileCode,
  ts: FileCode,
  tsx: FileCode,
  js: FileCode,
  jsx: FileCode,
  py: FileCode,
  c: FileCode,
  h: FileCode,
  cpp: FileCode,
  hpp: FileCode,
  ino: Terminal,
  json: FileJson,
  toml: FileCog,
  yaml: FileCog,
  yml: FileCog,
  md: FileText,
  txt: FileText,
};

function FileIcon({ name }: { name: string }) {
  const Icon = EXT_ICONS[extOf(name)] ?? FileText;
  return <Icon size={14} className="tree-icon" />;
}

/** 内联输入行（新建 / 重命名）*/
function EditRow({
  depth,
  initialValue,
  isDir,
  onCommit,
  onCancel,
}: {
  depth: number;
  initialValue: string;
  isDir: boolean;
  onCommit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const finish = (commit: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (commit) onCommit(value);
    else onCancel();
  };

  return (
    <div
      className="node edit-row"
      style={{ paddingLeft: 8 + depth * INDENT }}
    >
      <span style={{ width: 12 }} />
      {isDir ? <Folder size={14} className="tree-icon" /> : <FileText size={14} className="tree-icon" />}
      <input
        ref={inputRef}
        value={value}
        placeholder={isDir ? "目录名" : "文件名"}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") finish(true);
          else if (e.key === "Escape") finish(false);
        }}
        style={{ flex: 1, minWidth: 0, padding: "1px 4px", fontSize: 12 }}
      />
    </div>
  );
}

interface MenuState {
  x: number;
  y: number;
  node: FileNode | null;
}

function ContextMenu({
  state,
  onClose,
}: {
  state: MenuState;
  onClose: () => void;
}) {
  const project = useAppStore((s) => s.project);
  const startCreateEntry = useAppStore((s) => s.startCreateEntry);
  const startRenameEntry = useAppStore((s) => s.startRenameEntry);
  const deleteEntry = useAppStore((s) => s.deleteEntry);
  const openFileByPath = useAppStore((s) => s.openFileByPath);
  const refreshDir = useAppStore((s) => s.refreshDir);

  useEffect(() => {
    const onDown = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const { node } = state;
  const targetDir = node ? (node.isDir ? node.path : null) : project?.root;
  const isDir = !node || node.isDir;

  const items: { label: string; icon: LucideIcon; action: () => void }[] = [];

  if (isDir) {
    items.push({
      label: "新建文件",
      icon: FilePlus,
      action: () => void startCreateEntry(targetDir!, false),
    });
    items.push({
      label: "新建文件夹",
      icon: FolderPlus,
      action: () => void startCreateEntry(targetDir!, true),
    });
  } else {
    items.push({
      label: "打开",
      icon: FolderOpen,
      action: () => void openFileByPath(node.path),
    });
  }

  if (node) {
    items.push({
      label: "重命名",
      icon: Pencil,
      action: () => startRenameEntry(node),
    });
    items.push({
      label: "删除",
      icon: Trash2,
      action: () => void deleteEntry(node),
    });
  } else {
    items.push({
      label: "刷新",
      icon: RefreshCw,
      action: () => void refreshDir(project?.root),
    });
  }

  return (
    <div
      className="context-menu"
      style={{ left: state.x, top: state.y }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {items.map((it) => (
        <button
          key={it.label}
          className={it.label === "删除" ? "danger" : ""}
          onClick={() => {
            onClose();
            it.action();
          }}
        >
          <it.icon size={13} />
          {it.label}
        </button>
      ))}
    </div>
  );
}

function TreeNode({
  node,
  depth,
  onMenu,
}: {
  node: FileNode;
  depth: number;
  onMenu: (e: React.MouseEvent, node: FileNode) => void;
}) {
  const expanded = useAppStore((s) => !!s.expandedDirs[node.path]);
  const loaded = useAppStore((s) => !!s.loadedDirs[node.path]);
  const expandedDirs = useAppStore((s) => s.expandedDirs);
  const toggleDir = useAppStore((s) => s.toggleDir);
  const openFileByPath = useAppStore((s) => s.openFileByPath);
  const activeEditorId = useAppStore((s) => s.activeEditorId);
  const treeEdit = useAppStore((s) => s.treeEdit);
  const commitTreeEdit = useAppStore((s) => s.commitTreeEdit);
  const cancelTreeEdit = useAppStore((s) => s.cancelTreeEdit);
  const paddingLeft = 8 + depth * INDENT;

  if (treeEdit?.mode === "rename" && treeEdit.targetPath === node.path) {
    return (
      <EditRow
        depth={depth}
        initialValue={treeEdit.initialValue}
        isDir={node.isDir}
        onCommit={(v) => void commitTreeEdit(v)}
        onCancel={cancelTreeEdit}
      />
    );
  }

  if (node.isDir) {
    const children = node.children ?? [];
    return (
      <div>
        <div
          className="node dir"
          style={{ paddingLeft }}
          onClick={() => void toggleDir(node)}
          onContextMenu={(e) => onMenu(e, node)}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          {expanded ? (
            <FolderOpenIcon size={14} className="tree-icon folder" />
          ) : (
            <Folder size={14} className="tree-icon folder" />
          )}
          <span className="name">{node.name}</span>
        </div>
        {expanded && (
          <div>
            {treeEdit && treeEdit.parentDir === node.path && (
              <EditRow
                depth={depth + 1}
                initialValue={treeEdit.initialValue}
                isDir={treeEdit.mode === "create-dir"}
                onCommit={(v) => void commitTreeEdit(v)}
                onCancel={cancelTreeEdit}
              />
            )}
            {!loaded && children.length === 0 && (
              <div className="node muted" style={{ paddingLeft: paddingLeft + INDENT + 12 }}>
                加载中…
              </div>
            )}
            {children.map((c) => (
              <TreeNode key={c.path} node={c} depth={depth + 1} onMenu={onMenu} />
            ))}
            {expandedDirs[node.path] && loaded && children.length === 0 && (
              <div className="node muted" style={{ paddingLeft: paddingLeft + INDENT + 12 }}>
                （空目录）
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`node file ${activeEditorId === node.path ? "active" : ""}`}
      style={{ paddingLeft }}
      onClick={() => void openFileByPath(node.path)}
      onContextMenu={(e) => onMenu(e, node)}
    >
      <span style={{ width: 12 }} />
      <FileIcon name={node.name} />
      <span className="name">{node.name}</span>
    </div>
  );
}

export default function FileTree() {
  const project = useAppStore((s) => s.project);
  const tree = useAppStore((s) => s.fileTree);
  const treeEdit = useAppStore((s) => s.treeEdit);
  const commitTreeEdit = useAppStore((s) => s.commitTreeEdit);
  const cancelTreeEdit = useAppStore((s) => s.cancelTreeEdit);
  const openProjectByDialog = useAppStore((s) => s.openProjectByDialog);
  const [menu, setMenu] = useState<MenuState | null>(null);

  const onMenu = (e: React.MouseEvent, node: FileNode | null) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, node });
  };

  if (!project) {
    return (
      <div className="tree-empty">
        <p>尚未打开项目</p>
        <button className="btn-primary" onClick={() => void openProjectByDialog()}>
          <FolderOpen size={14} /> 打开文件夹
        </button>
        <small>打开一个目录作为项目，即可浏览并编辑磁盘上的真实文件</small>
      </div>
    );
  }

  return (
    <div className="file-tree-root" onContextMenu={(e) => onMenu(e, null)}>
      <div className="tree-project-label" title={project.root}>
        {project.name}
      </div>
      <div className="file-tree">
        {treeEdit && treeEdit.parentDir === project.root && (
          <EditRow
            depth={0}
            initialValue={treeEdit.initialValue}
            isDir={treeEdit.mode === "create-dir"}
            onCommit={(v) => void commitTreeEdit(v)}
            onCancel={cancelTreeEdit}
          />
        )}
        {tree.map((n) => (
          <TreeNode key={n.path} node={n} depth={0} onMenu={onMenu} />
        ))}
        {tree.length === 0 && <div className="node muted">目录为空</div>}
      </div>
      {menu && <ContextMenu state={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
