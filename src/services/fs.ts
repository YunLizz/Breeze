/**
 * 文件系统 / 项目 / 配置 相关 IPC 封装
 *
 * 后端命令见 src-tauri/src/commands/*.rs，参数与返回值统一 camelCase。
 * 非 Tauri 环境（浏览器里跑 vite dev）会抛出可读错误，由调用方提示用户。
 */

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { isTauri } from "./ipc";
import type { AppConfig, FileNode, FsChangePayload, Project } from "@/types";

function requireDesktop(): void {
  if (!isTauri()) {
    throw new Error("文件操作需要在清风 IDE 桌面应用内运行（当前为浏览器预览模式）");
  }
}

/** 列出目录下的条目（浅层） */
export async function listDir(
  path: string,
  showHidden = false
): Promise<FileNode[]> {
  requireDesktop();
  return invoke<FileNode[]>("file_list", { path, showHidden });
}

/** 读取文本文件 */
export async function readFile(path: string): Promise<string> {
  requireDesktop();
  return invoke<string>("file_read", { path });
}

/** 写入文本文件 */
export async function writeFile(path: string, content: string): Promise<void> {
  requireDesktop();
  return invoke<void>("file_write", { path, content });
}

/** 新建文件或目录 */
export async function createPath(
  path: string,
  isDir: boolean
): Promise<void> {
  requireDesktop();
  return invoke<void>("file_create", { path, isDir });
}

/** 删除文件或目录（目录递归删除） */
export async function deletePath(path: string): Promise<void> {
  requireDesktop();
  return invoke<void>("file_delete", { path });
}

/** 重命名 / 移动 */
export async function renamePath(from: string, to: string): Promise<void> {
  requireDesktop();
  return invoke<void>("file_rename", { from, to });
}

/** 打开项目（文件夹） */
export async function openProject(path: string): Promise<Project> {
  requireDesktop();
  return invoke<Project>("project_open", { path });
}

/** 当前已打开的项目 */
export async function getProject(): Promise<Project | null> {
  if (!isTauri()) return null;
  return invoke<Project | null>("project_get");
}

/** 恢复上次打开的项目（无记录或目录已删除时返回 null） */
export async function restoreProject(): Promise<Project | null> {
  if (!isTauri()) return null;
  return invoke<Project | null>("project_restore");
}

/** 关闭当前项目 */
export async function closeProject(): Promise<void> {
  if (!isTauri()) return;
  return invoke<void>("project_close");
}

/** 读取应用配置 */
export async function getConfig(): Promise<AppConfig | null> {
  if (!isTauri()) return null;
  return invoke<AppConfig>("config_get");
}

/** 保存应用配置 */
export async function setConfig(config: AppConfig): Promise<void> {
  requireDesktop();
  return invoke<void>("config_set", { config });
}

/** 监听项目文件变更事件（后端已按 700ms 聚合去重） */
export async function onFsChanged(
  cb: (payload: FsChangePayload) => void
): Promise<UnlistenFn> {
  if (!isTauri()) return () => {};
  return listen<FsChangePayload>("file://changed", (e) => cb(e.payload));
}

/** 监听项目打开事件 */
export async function onProjectOpened(
  cb: (project: Project) => void
): Promise<UnlistenFn> {
  if (!isTauri()) return () => {};
  return listen<Project>("project://opened", (e) => cb(e.payload));
}
