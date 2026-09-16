/**
 * 路径与语言辅助函数
 *
 * 路径统一使用后端返回的原始字符串（Windows 下为反斜杠），
 * 这里只做拼接/拆分/语言识别，不做规范化，避免与后端返回的路径不一致。
 */

/** 取文件名（含扩展名） */
export function baseName(path: string): string {
  const idx = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  return idx === -1 ? path : path.slice(idx + 1);
}

/** 取所在目录（无分隔符时返回空串） */
export function dirName(path: string): string {
  const idx = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  return idx <= 0 ? path.slice(0, Math.max(idx, 0)) : path.slice(0, idx);
}

/** 拼接路径，自动匹配分隔符风格 */
export function joinPath(dir: string, name: string): string {
  if (!dir) return name;
  const sep = dir.includes("\\") ? "\\" : "/";
  return dir.endsWith(sep) ? dir + name : dir + sep + name;
}

/** 扩展名（小写，不含点） */
export function extOf(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx === -1 ? "" : name.slice(idx + 1).toLowerCase();
}

const LANG_MAP: Record<string, string> = {
  rs: "rust",
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  py: "python",
  c: "c",
  h: "cpp",
  cpp: "cpp",
  cc: "cpp",
  hpp: "cpp",
  cs: "csharp",
  go: "go",
  java: "java",
  kt: "kotlin",
  swift: "swift",
  php: "php",
  rb: "ruby",
  sh: "shell",
  ps1: "powershell",
  bat: "bat",
  json: "json",
  toml: "toml",
  yaml: "yaml",
  yml: "yaml",
  ini: "ini",
  xml: "xml",
  html: "html",
  htm: "html",
  css: "css",
  scss: "scss",
  less: "less",
  md: "markdown",
  vue: "html",
  svelte: "html",
  sql: "sql",
  dockerfile: "dockerfile",
  cmake: "cmake",
  txt: "plaintext",
  log: "plaintext",
  gitignore: "plaintext",
};

/** 根据文件名推断 Monaco 语言 id */
export function detectLanguage(path: string): string {
  const name = baseName(path).toLowerCase();
  if (name === "dockerfile") return "dockerfile";
  if (name === "cmakelists.txt") return "cmake";
  if (name.startsWith(".git")) return "plaintext";
  return LANG_MAP[extOf(name)] ?? "plaintext";
}
