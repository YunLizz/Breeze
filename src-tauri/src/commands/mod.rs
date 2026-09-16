//! Tauri IPC 命令层
//!
//! 约定：
//! - 命令名：查询类 `get_xxx` / `list_xxx`，动作类 `xxx_open` / `xxx_write` / `xxx_create`
//! - 参数与返回值统一 camelCase（Rust 侧 `#[serde(rename_all = "camelCase")]`）
//! - 所有错误统一转成 String 返回给前端

pub mod config;
pub mod fs;
pub mod project;

/// 统一错误转换：BreezeError / io::Error → 前端可读字符串
pub(crate) fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}
