# 清风 IDE · 开发路线图 (ROADMAP)

> 项目名：清风 IDE (Breeze IDE)
> MVP 目标周期：6 个月，分 10 个里程碑
> 第一个验证硬件：**RP2040**（Rust 生态最好，probe-rs 支持完善）

---

## 0. 项目骨架 ✅ (M0 · 2026-08-01)

**内容**：
- [x] Tauri 2 + React 18 + TS + Vite 脚手架
- [x] Rust workspace 10 个 crates 创建（接口/类型骨架）
- [x] 前端四栏布局（活动栏 / 侧边栏 / 中央编辑器+终端 / AI 侧栏）
- [x] Monaco Editor 集成（示例 tab、多语言）
- [x] xterm.js 终端集成（多 tab：Shell / 串口）
- [x] AI 侧栏 5 Tab（对话 / SDLC / 记忆 / 工作流 / 设置）
- [x] 嵌入式面板（串口、工具链检测、烧录占位）
- [x] 配置示例文件 `config.example.toml`
- [x] 架构文档 `ARCHITECTURE.md`
- [x] 路线图文档 `ROADMAP.md`

**验证标准**：
- `npm install` + `npm run dev` 能正常启动前端
- `cargo check --workspace` 全部通过
- `tauri dev` 能拉起桌面应用

---

## 1. M1 · IPC 联通 + 基础文件操作 ✅ (2026-09-16)

### 目标
前后端真正打通，IDE 能打开/编辑/保存真实文件。

### 任务清单

#### Rust 侧 (breeze_core + src-tauri)
- [x] **IPC 命令注册**（`src-tauri/src/commands/`，`fs.rs` / `project.rs` / `config.rs`）：
  - `file_list(path, show_hidden) -> Vec<FileNode>`
  - `file_read(path) -> String`（非 UTF-8 二进制文件返回可读错误）
  - `file_write(path, content) -> ()`
  - `file_create(path, is_dir) -> ()`
  - `file_delete(path) -> ()`（目录递归删除）
  - `file_rename(from, to) -> ()`
  - `project_open(path) -> Project`
  - `project_get() -> Option<Project>`
  - `project_restore() -> Option<Project>`（启动时恢复上次项目，目录不存在返回 null）
  - `project_close() -> ()`
  - `config_get() -> AppConfig`
  - `config_set(AppConfig) -> ()`
- [x] 事件：`file://changed`（`src-tauri/src/watcher.rs`，700ms 聚合 + 忽略 target/node_modules/.git/dist）
- [x] 事件：`project://opened`
- [x] 所有 IPC 用 `#[serde(rename_all = "camelCase")]` 与前端 TS 类型对齐（含单元测试校验）
- [x] 配置从 `AppConfig::load()/save()` 接入 TOML（`%APPDATA%\breeze\Breeze\config\config.toml`）
- [x] 新增 `WorkspaceConfig`（lastProject / defaultProjectDir / showHiddenFiles）
- [x] `src-tauri/capabilities/default.json`：授予 core/dialog/store/opener 权限（否则前端 dialog 调用会被 ACL 拦截）
- [x] `breeze_core` 单元测试 7 项（文件读写/二进制拒绝/新建删除/重命名/目录列举/配置序列化）

#### 前端侧
- [x] 封装 `services/fs.ts`：所有文件 / 项目 / 配置类 IPC 调用
- [x] 侧边栏文件树：真实读取目录、懒加载展开、已加载目录缓存
- [x] 新建文件/目录、重命名（内联输入框）、删除、刷新（右键菜单 + 头部按钮 + 更多菜单）
- [x] 编辑器 Monaco 显示真实文件内容（按扩展名自动识别语言）
- [x] `dirty` 标记、Ctrl+S 保存、自动保存（编辑器失焦）、状态栏未保存计数
- [x] 拖拽文件到窗口 → 在编辑器中打开（`onDragDropEvent`）
- [x] 项目切换：打开文件夹对话框（`tauri-plugin-dialog`）+ Ctrl+O
- [x] 文件变更事件 → 防抖刷新文件树
- [x] 设置面板真实读写 config.toml（字号/Tab/自动保存/默认目录/隐藏文件）
- [x] 全局提示条（notice）用于错误/成功反馈

#### 测试
- [x] 后端链路验证：启动即恢复上次项目 → 启动 watcher → 前端 `file_list` 返回真实目录
- [x] 外部改动文件 → `file://changed` → 前端自动刷新（实测日志确认）
- [x] `cargo test -p breeze-core` 全绿；`npm run build` 通过
- [ ] **人工 GUI 验收（待做）**：双击文件树文件 → 编辑器显示真实代码；编辑后 Ctrl+S → 磁盘文件确实变化

---

## 2. M2 · 终端端到端 (portable-pty ↔ xterm.js) (预计 1.5 周)

### 目标
常驻终端真正运行 Shell，支持任意命令（cargo build / node --version 等）。

### 任务清单

#### Rust 侧 (breeze_terminal)
- [ ] `terminal_create(kind, title, size, cwd, shell)` → `terminal_id`
- [ ] `terminal_write(id, bytes)` 写入 PTY
- [ ] `terminal_resize(id, cols, rows)`
- [ ] `terminal_close(id)`
- [ ] `terminal_list() -> Vec<TerminalInfo>`
- [ ] PTY 读线程 → EventBus → Tauri event `terminal://output`
- [ ] 退出事件：`terminal://closed { id, exit_code }`
- [ ] Windows 上验证 PowerShell / CMD 均可

#### 前端侧
- [ ] TerminalPanel 里真正用 `listen<TerminalOutput>('terminal://output')`
- [ ] 新建/关闭/切换终端 Tab
- [ ] xterm `onData` 回写到 `terminal_write` IPC
- [ ] ResizeObserver → `terminal_resize`（FitAddon 计算 cols×rows）
- [ ] Shell 类型可选 (PowerShell / CMD / WSL / Git Bash)
- [ ] Ctrl+Shift+T 新建终端、Ctrl+Shift+W 关闭

#### 测试
- [ ] 在 IDE 终端里 `cd c:\Code\Breeze && npm -v && cargo -V` 正常输出
- [ ] 两个独立终端 Tab 互不干扰

---

## 3. M3 · 串口监视器 MVP (预计 1 周)

### 目标
RP2040 通过 USB 连接后，能实时看 printf 输出 + 发命令。

### 任务清单

#### Rust 侧 (breeze_serial)
- [ ] `serial_list_ports() -> Vec<SerialPortInfo>`（已在 skeleton 里，补 IPC）
- [ ] `serial_open(port, params) -> session_id`
- [ ] `serial_write(id, bytes)`
- [ ] `serial_close(id)`
- [ ] `serial_list_sessions() -> Vec<SerialSessionInfo>`
- [ ] 读线程输出事件 `serial://data { id, bytes, text }`
- [ ] 自动识别 RP2040 VID:2E8A / ESP32 VID:303A / GD32 VID:28E9 并预设波特率
- [ ] 重连机制（USB 断开后检测恢复）

#### 前端侧
- [ ] EmbeddedPanel 真正列出端口（当前是 demo 数据）
- [ ] 打开/关闭串口，Terminal 中新增「Serial: COM3」专用 Tab 显示输出
- [ ] 常用波特率切换、16 进制显示切换
- [ ] 自动换行、发送新行选项（CR / LF / CRLF）
- [ ] 发送区（命令输入框 + 常用宏按钮：复位、进入 BOOT、AT 测试）
- [ ] 日志保存到文件

#### 验证目标 (RP2040 第一个硬件 MVP)
- [ ] 硬件：RP2040 Pico（或 clone 板）刷入 blinky + USB serial
- [ ] 在清风内看到串口输出 "Hello from RP2040"
- [ ] 发送数字 0/1 切换 LED 亮度

---

## 4. M4 · LLM 对话 (MVP) (预计 1.5 周)

### 目标
AI 侧栏真正能用：填 API Key → 发消息 → 流式响应。

### 任务清单

#### Rust 侧 (breeze_llm_router)
- [ ] Provider 管理（CRUD）+ 持久化到配置
- [ ] `llm_chat(provider_id, conversation_id, messages, options)` → `ChatResponse`
- [ ] `llm_chat_stream(...)`：SSE 解析，逐 token 推送事件 `llm://chunk`
- [ ] ConversationManager 持久化（sqlite 或 config store）
- [ ] **记忆注入**：对话前自动注入 SDLC 状态 + 检查项 + 最近记忆
- [ ] 设置连通：AiSettingsPanel 的 Provider 真正读/写配置

#### 前端侧 (ChatPanel)
- [ ] 真实发送消息，显示 streaming delta（打字机效果）
- [ ] 停止生成按钮
- [ ] Provider / Model 真正从后端拉取列表
- [ ] 对话历史持久化（切换会话 / 新建会话 / 删除会话）
- [ ] 代码块高亮（Monaco Viewer 或 highlight.js）
- [ ] 代码块「复制 / 在 IDE 中打开 / 应用到当前文件」按钮
- [ ] Markdown 渲染（加粗、列表、表格）

#### 测试
- [ ] 在设置中填入真实 DeepSeek API Key（或 mock server），问「帮我写 Rust 快速排序」→ 正常流式输出
- [ ] SDLC 信息确实出现在系统提示词中（可在调试日志里验证）

---

## 5. M5 · SDLC 流程落地 + Memory 持久化 (预计 2 周)

### 目标
把需求→设计→开发→测试→审查→发布的流程真正固定在 IDE 里，AI 不再遗忘。

### 任务清单

#### Rust 侧 (breeze_memory)
- [ ] SQLite schema（通过 sqlx）：
  - `sdlc_projects(id, project_name, current_phase, ...)`
  - `sdlc_transitions(id, project_id, from_phase, to_phase, actor, note, artifact)`
  - `sdlc_checklists(id, project_id, phase, item_text, done)`
  - `tasks(id, project_id, phase, title, desc, status, priority, owner, ...)`
  - `knowledge(id, project_id, title, content, source, tags_json, related_files_json, created_at)`
- [ ] SDLC 切换：阶段转移必须写 transitions 表
- [ ] 阶段默认检查项首次进入时写入表
- [ ] 知识库：自动总结写入（每次 AI 输出代码后，可提示"是否记录为决策"）
- [ ] 搜索：全文搜索 + 标签 + 日期
- [ ] 每次 LLM 请求前：Memory → 构造 prompt 注入

#### 前端侧
- [ ] SDLC 面板真正展示 DB 中状态，可勾选检查项
- [ ] 转移到下一阶段对话框：填原因、附产物（设计文档路径、测试报告等）
- [ ] 转移历史时间线
- [ ] Memory 面板：搜索 / 标签 / 筛选 / 新增笔记
- [ ] 编辑器选中代码 → 右键「添加为知识片段」

#### 测试案例
- [ ] 新建 RP2040 项目 → SDLC 自动初始化为"需求阶段"
- [ ] 手动填写需求清单 3 条 → 勾选 2 条 → 点击推进阶段 → 到"设计"
- [ ] AI 对话时系统提示确实包含"当前阶段：设计阶段，检查项 2/3..."
- [ ] 在对话中做出一个架构决策 → 知识库里保存一条「Decision」

---

## 6. M6 · 工作流引擎 (DAG) + 多模型路由 (预计 2 周)

### 目标
用户配置的 DAG 工作流真正可运行，可串联多个 Provider。

### 任务清单

#### Rust 侧 (breeze_llm_router)
- [ ] `Workflow::run(workflow_id, initial_vars, ctx)` → `execution_id`
- [ ] `WorkflowExecutor::status(execution_id)`
- [ ] 步骤执行：
  - 变量替换 `{prev_output}` `{var_name}`
  - 调用 Provider / 调用工具 (breeze_agent 的 Tool)
  - 条件跳转 (on_success / on_failure / 规则匹配)
- [ ] Workflow 持久化 (toml/sqlite)
- [ ] 取消/暂停工作流

#### 前端侧
- [ ] WorkflowsPanel 真正从后端读取 + 保存
- [ ] 工作流执行日志面板（每步骤耗时 / 状态 / 输出预览）
- [ ] 基础 DAG 可视化（节点+箭头，MVP 用 HTML 即可）
- [ ] "保存为我的工作流" 模板库（代码审查流、Bug 诊断流、固件发布流）

#### 验证工作流
- [ ] 示例：「代码审查」流：
  Step1: 本地 shell 跑 clippy → Step2: 把结果 + 代码送给 DS → Step3: 生成审查清单
- [ ] 验证在 UI 中点「运行」→ 3 步依次执行完成

---

## 7. M7 · 浏览器集成 (双轨) + 截图读图 (预计 2 周)

### 目标
实现「单 API key 交叉使用多模型」的核心能力。

### 任务清单

#### Rust 侧 (breeze_browser)
- [ ] `browser_list_installed() -> Vec<HeadlessBrowserInfo>` 真正探测 Chrome/Edge 路径
- [ ] `browser_launch(backend) -> id` 后台 headless 实例
- [ ] `browser_navigate(id, url)`（后续接入 chromiumoxide CDP）
- [ ] `browser_screenshot(id, element_selector?) -> image_base64 (PNG)`
- [ ] `browser_extract_text(id, options) -> String`（readability 提取主文本）
- [ ] 「可见浏览器 Tab」：在单独 Tauri WebviewWindow 里打开
- [ ] Provider `BrowserPageProvider`（占位：用户手动在 WebView 里问答，结果复制粘贴给 LLM。后续升级为 WebDriver 自动化。）

#### 前端侧
- [ ] 活动栏新增「浏览器」Tab
- [ ] 浏览器 Tab UI (地址栏 + 前进/后退/刷新 + 书签)
- [ ] ChatPanel 的「📷 截图并解读」按钮：
  1. 选择截图区域（当前编辑器 / 当前终端 / 整个 IDE / 浏览器指定 Tab）
  2. 调用 `browser_screenshot` IPC
  3. 自动选多模态能力的 Provider（ChatGPT Web / Qwen Web）
  4. 把 prompt + image 提交 → 显示响应
- [ ] 截图缩略图可预览

#### 验证场景
- [ ] RP2040 电路图 PNG → 上传到对话 → 多模态模型描述引脚连接
- [ ] 示波器网页（saleae logic）截图 → 多模态解析 UART 波形

---

## 8. M8 · 烧录集成 + 工具链脚手架 (预计 1.5 周)

### 目标
清风内直接完成 RP2040/ESP32/GD32 的固件编译→烧录→串口监视全闭环。

### 任务清单

#### Rust 侧
- **breeze_toolchain**：
  - [ ] 探测结果缓存（10 分钟）
  - [ ] 脚手架 Scaffold 真正生成代码：
    * Rust RP2040 (基于 `cargo generate rp-rs/rp2040-project-template`)
    * ESP-IDF (基于 `idf.py create-project`)
    * GD32 (内置 ZIP 模板解压 + 替换模板变量)
- **breeze_flash**：
  - [ ] `probe-rs flash --chip RP2040 xxx.elf` 的子进程包装
  - [ ] `esptool.py write_flash 0x0 xxx.bin` 子进程包装
  - [ ] `picotool load -x xxx.uf2`
  - [ ] FlashProgressEvent 频率更新（解析输出行百分比）
  - [ ] 完成后自动打开串口监视器

#### 前端侧
- [ ] EmbeddedPanel 脚手架按钮：「新建 RP2040 项目」→ 路径 / 芯片型号 / 作者 → 生成
- [ ] 烧录进度条 + 日志 Tab
- [ ] 一键「编译 + 烧录 + 打开串口」Flow

#### 验证 (RP2040)
- [ ] 从清风新建模板项目 → 按 Build → 按 Flash → 终端显示烧录成功 → 自动跳到 Serial Tab 看到 LED 启动日志

---

## 9. M9 · Agent 调度器 (工具调用闭环) (预计 2 周)

### 目标
AI 自主在 IDE 内行动：读文件 → 问用户 → 写代码 → 终端跑命令 → 看结果 → 循环。

### 任务清单

#### Rust 侧 (breeze_agent)
- [ ] ToolRegistry 注册 fs.* / terminal.* / serial.* / flash.* / browser.* / llm.* / memory.* / toolchain.*
- [ ] Agent 主循环 ReAct / OpenAI Function Calling：
  ```
  loop:
    1. 拼 system prompt (含: SDLC + tools JSON schema + 最近对话 + 记忆)
    2. LLM 返回 或 (Thought + ToolCall JSON) 或 FinalAnswer
    3. 若 ToolCall → registry.call(ctx, call) → 把 ToolResult 写回对话
    4. 若 FinalAnswer → break
  ```
- [ ] 工具调用「需要用户确认」白名单：
  默认 terminal 破坏性命令 (rm / del / format)、写入配置文件、烧录操作 需弹窗确认
- [ ] 多 Agent 并发：tokio::spawn

#### 前端侧
- [ ] Chat 内渲染 ToolCall Card (工具名、参数、执行状态、结果折叠)
- [ ] 确认对话框：`Agent 要执行 rm -rf target ，允许？`
- [ ] Agent 任务管理面板（列出运行中/已完成 Agent，可停止/查看日志）
- [ ] 预设 Agent 角色：前端专家 / 嵌入式固件工程师 / 测试工程师 / 代码审查员

#### 验证场景
- [ ] 用户：「给 RP2040 项目加 USB 串口输出温度并通过 LED PWM 表示温度等级」
- [ ] Agent 自动：
  1. 读 Cargo.toml 确认依赖 → 缺什么加什么 (usb-device)
  2. 写 src/main.rs
  3. terminal 跑 `cargo build` → 看错误 → 根据错误自动修改 → 成功
  4. 问用户是否烧录 → 同意后 breeze_flash
  5. 打开串口监视器，确认温度输出正常后结束

---

## 10. M10 · 打磨 + 发布 v0.1.0 (预计 1 周)

### 任务
- [ ] **性能**：启动时间、内存占用、大文件 (1MB) 编辑延迟
- [ ] **稳定性**：终端 8 小时压测、串口断线重连、LLM 中断恢复
- [ ] **安装包**：
  - Windows NSIS/MSIX
  - macOS DMG
  - Linux AppImage / deb
- [ ] **文档**：README、用户使用手册、嵌入式快速上手
- [ ] **示例工程**：RP2040 温度监测、ESP32 WiFi 天气、GD32 LED 跑马灯
- [ ] **欢迎页 (Getting Started)**：首次启动时引导：
  1. 选择语言/主题
  2. 配置 AI Provider (填 Key 或走浏览器登录)
  3. 检测嵌入式工具链并引导安装缺失项
  4. 打开示例工程

---

## 长期规划 (v0.2+)

### P1 · 明月引擎深度集成
- 清风内直接预览 Lumen 场景（WebView 嵌入 WASM runtime）
- AI 自然语言生成场景脚本 (Lumen DSL)
- 截图 + 多模型分析场景性能瓶颈

### P2 · LSP / DAP
- 接入 Rust-Analyzer / clangd / pylance，真正 IDE 级的代码补全/跳转/调试
- 调试面板（断点、变量、调用栈）嵌入终端上方

### P3 · 协作 + 云同步 (可选插件)
- Git visual（diff / blame / commit graph）
- 记忆库云同步（端到端加密）
- 多 AI 协作 (2 个 Agent 结对编程：写代码 + 审查)

### P4 · 更多嵌入式芯片
- CH32V (RISC-V 国产)
- BL616 / Bouffalo Lab
- STM32 完整模板家族
- NXP i.MX RT

### P5 · 移动端
- Tauri Mobile (Android/iOS) 查看/编辑小工具项目
- WiFi 串口 → 手机直接看硬件调试输出

---

## 风险与依赖

| 风险 | 影响 | 缓解 |
|------|------|------|
| 国内 crates.io 慢 | Rust 编译时间长 | 国内镜像 `rsproxy.cn` + Sparse index |
| 最新 Monaco 与 Tauri 2 Workers 兼容 | 编辑器加载异常 | 先锁定版本，出问题回退 @monaco-editor/react 4.6 |
| portable-pty 某些 Windows 版本不兼容 | 终端不可用 | 保留 Tauri plugin-shell 的 exec 作为后备 |
| headless-chrome 二进制体积 (~10MB) | 安装包变大 | 可选下载 + 复用系统已装 Chrome |
| 国产芯片 GD32 资料少 | 脚手架缺模板 | 记忆库 + AI 工作流辅助 (DS 写代码 + 网页端读中文手册) |
