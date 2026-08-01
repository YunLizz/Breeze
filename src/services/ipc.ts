/**
 * Tauri IPC 封装
 * - 所有 invoke / listen / emit 都经过此处
 * - 方便统一错误处理、日志、类型安全
 */

import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  arch: string;
}

/** 判断是否在 Tauri 环境中（开发环境 vite preview 时可降级） */
export function isTauri(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in window
  );
}

export async function greet(name: string): Promise<string> {
  if (!isTauri()) {
    return `你好，${name}！（非 Tauri 环境演示模式）`;
  }
  return invoke<string>("greet", { name });
}

export async function ping(): Promise<string> {
  if (!isTauri()) return "pong (demo)";
  return invoke<string>("ping");
}

export async function getAppInfo(): Promise<AppInfo> {
  if (!isTauri()) {
    return {
      name: "清风 IDE (demo)",
      version: "0.1.0-dev",
      platform: navigator.platform,
      arch: "demo",
    };
  }
  return invoke<AppInfo>("get_app_info");
}

/** 监听终端输出事件 */
export async function onTerminalOutput(
  cb: (payload: { terminal_id: string; data: string; timestamp: string }) => void
) {
  if (!isTauri()) return () => {};
  return await listen("terminal://output", (event) =>
    cb(event.payload as never)
  );
}

/** 监听串口输出事件 */
export async function onSerialOutput(
  cb: (payload: { port: string; data: number[] }) => void
) {
  if (!isTauri()) return () => {};
  return await listen("serial://output", (event) => cb(event.payload as never));
}
