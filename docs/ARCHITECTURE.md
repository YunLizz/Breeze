# 清风 IDE · 架构设计

> 版本 v0.1.0（MVP 架构骨架）
> 项目名：清风 IDE (Breeze IDE) · 与明月引擎 (Lumen Engine) 对应「清风明月」
> 定位：**AI Agent 驱动、嵌入式友好、SDLC 显式状态管理**的开发环境

---

## 1. 设计哲学

### 1.1 四个核心目标

| 目标 | 背景痛点 | 清风如何解决 |
|------|---------|-------------|
| **SDLC 不丢失** | 对话长了 AI 会忘记推进到哪一步（需求/设计/开发/测试） | IDE 内置 SQLite 状态机，每次 LLM 请求都注入当前阶段、检查项、历史决策 |
| **单 key 交叉用模型** | 纯文本模型（DS）便宜但不支持多模态；硬件/前端场景需要读图 | 内置 WebView 复用网页登录态 + headless 浏览器截图 → 任意模型可配合多模态 |
| **嵌入式友好** | 传统 IDE 对 ESP32/RP2040/GD32 支持差，串口/烧录/监视分散 | 内置串口监视器 + 工具链检测 + flash 集成，一屏完成硬件全流程 |
| **长线 AI 协作** | Agent 在长任务上缺乏持续性 | 持久化记忆库 + 多线程 Agent 调度 + 工具调用闭环，可断点续跑 |

### 1.2 技术选型依据

- **Tauri 2 + React 18 + TypeScript**：
  包体小（~10MB，远小于 Electron 的 ~150MB），Rust 后端原生集成，
  与明月引擎技术栈一致，可复用 Rust 生态（tokio、sqlx、serialport、portable-pty）。
- **Monaco Editor**：VS Code 同款，支持多语言高亮、LSP、多光标。
- **xterm.js + portable-pty**：跨平台伪终端，支持并发多终端（shell / 编译 / 串口 / 烧录 / agent）。
- **SQLite (sqlx)**：本地、零依赖、嵌入式开发场景足够，记忆和 SDLC 状态持久化。
- **reqwest (rustls-tls)**：OpenAI 兼容 API、headless 浏览器 CDP 通信。
- **notify**：文件系统监听触发自动刷新 / 增量编译。

---

## 2. 总体分层架构

```
┌──────────────────────────────────────────────────────────────────────┐
│  前端层 (Tauri WebView · React 18 + TS + Zustand + Monaco + xterm)    │
│ ┌──────────┬──────────────┬──────────────────┬────────────────────┐ │
│ │ 活动栏   │ 侧边栏       │   中央区         │  AI 侧边栏         │ │
│ │ Explorer │ FileTree     │   Tabs+Editor    │ · Chat (对话)      │ │
│ │ Search   │ SDLCOverview │   (Monaco)       │ · SDLC 面板        │ │
│ │ SDLC     │ Embedded     │ ┌──────────────┐ │ · Memory 面板      │ │
│ │ Terminal │ Toolchain    │ │ 终端面板     │ │ · Workflows 面板   │ │
│ │ Embedded │ Settings     │ │ (xterm × N)  │ │ · AI 设置         │ │
│ │ Settings │              │ └──────────────┘ │                    │ │
│ └──────────┴──────────────┴──────────────────┴────────────────────┘ │
│                    ↕  TitleBar · StatusBar                           │
├──────────────────────────────────────────────────────────────────────┤
│  Tauri IPC 桥接 (invoke / event / WebviewWindow)                      │
│  · Promise invoke: 同步命令 (ping, file_read, llm_chat)              │
│  · Event: 流式输出 (terminal://output, serial://output)              │
│  · WebviewWindow: 内置浏览器 Tab                                     │
├──────────────────────────────────────────────────────────────────────┤
│  Rust 后端（Workspace crates）· tokio 多线程运行时                    │
│                                                                      │
│  ┌────────────┐   ┌──────────────────┐   ┌───────────────────────┐  │
│  │breeze_core │   │ breeze_memory    │   │  breeze_llm_router    │  │
│  │· 配置管理  │──▶│ · SDLC 状态机    │──▶│  · Provider 抽象      │  │
│  │· 事件总线  │   │ · 知识库 SQLite  │   │  · 工作流 DAG 引擎    │  │
│  │· 项目模型  │   │ · Task 追踪      │   │  · 对话上下文管理     │  │
│  │· FS 工具   │   │ · Embedding (预留)│   │  · 流式 SSE 解析     │  │
│  └────┬───────┘   └────────┬─────────┘   └──────────┬────────────┘  │
│       │                    │                          │              │
│  ┌────▼───────┐  ┌─────────▼─────────┐  ┌──────────▼────────────┐  │
│  │ breeze_    │  │ breeze_terminal   │  │  breeze_browser       │  │
│  │ fs_watcher │  │  · 多 PTY 管理    │  │  · Headless Chrome    │  │
│  │ (notify)   │  │  · Shell/Build/   │  │  · 截图 (PNG/JPEG)    │  │
│  └────┬───────┘  │    Agent/Serial   │  │  · DOM 文本抽取      │  │
│       │          │  · xterm 桥接     │  │  · 可见 WebView Tab   │  │
│  ┌────▼───────┐  └────────┬─────────┘  └──────────┬────────────┘  │
│  │ breeze_    │           │                        │              │
│  │ toolchain  │  ┌────────▼─────────┐  ┌──────────▼────────────┐  │
│  │ · 探测     │  │  breeze_serial   │  │  breeze_agent         │  │
│  │ · 脚手架   │  │  · 串口枚举/打开 │  │  · 多 Agent 调度器    │  │
│  └────┬───────┘  │  · 读写事件      │  │  · 工具注册表        │  │
│       │          │  · 自动检测芯片  │  │  · 工具调用闭环      │  │
│  ┌────▼───────┐  └────────┬─────────┘  │  · 断点续跑 (记忆)    │  │
│  │ breeze_    │           │            └──────────┬────────────┘  │
│  │ flash      │           │                       │              │
│  │ · probe-rs │  ┌────────▼────────────────────────▼──────────┐  │
│  │ · esptool  │  │           Tauri App Handle 聚合层          │  │
│  │ · picotool │  │  (src-tauri/src/lib.rs · init/IPC 注册)    │  │
│  │ · openocd  │  └────────────────────────────────────────────┘  │
│  └────────────┘                                                  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Rust Workspace Crates 详解

### 3.1 breeze_core — 核心基础设施

| 模块 | 职责 | 关键类型 |
|------|------|---------|
| `config` | 全局配置读写 (TOML) | `AppConfig`, `Theme`, `AiConfig`, `ModelProvider`, `WorkflowDef` |
| `events` | 订阅/发布事件总线 | `Event`, `EventBus`, `ListenerId` |
| `fs_util` | 文件读写、目录列出、文件类型检测 | `FileNode`, `list_directory`, `read_text`, `write_text` |
| `project` | 项目元模型、自动识别项目类型 | `Project`, `ProjectKind`（含 Rust/EmbeddedRust/Espressif/RP2040/GD32） |

**设计亮点**：
- `Project::detect_kind` 识别 `.cargo/embed.toml`、`idf.py`、`pico_sdk_import.cmake` 等
  特征文件，自动切换嵌入式侧栏展示的内容。

---

### 3.2 breeze_llm_router — 多模型路由 + 工作流

```
Provider 抽象 (LLMProvider trait)
├─ OpenAiCompatibleProvider  ← DeepSeek / Qwen API / 任何 OpenAI 兼容
├─ BrowserPageProvider       ← 通过 WebView 控制网页端模型（无 key 模式）
└─ WebApiMcpProvider         ← 预留：外部 MCP 服务

ConversationManager
└─ 对话 id → 消息列表 (带自动截断 + 最近摘要)

WorkflowExecutor
└─ DAG: step(prompt_template, provider, model) → on_success/on_failure
```

**单 key 交叉调用流程 (典型 Bug 修复)**：

```
用户: "这个 UI 样式不对"
  ↓
WorkflowExecutor.start(bugfix-screenshot)
  ↓
Step 1 (breeze_browser headless):
  screenshot(area = "编辑器区域或硬件示波器 WebView 页面")  → image_base64
  ↓
Step 2 (BrowserPageProvider → chatgpt-web + gpt-4o):
  注入: {prev_output} + 图片 + "描述图中的视觉/波形问题"
  结果: "按钮样式缺少 hover 颜色 + 底部被终端面板遮挡"
  ↓
Step 3 (OpenAiCompatible → deepseek-coder-v2):
  注入: 当前文件内容 + 视觉诊断文本 + "请修正"
  结果: Patch diff
  ↓
Step 4 (breeze_terminal):
  cargo build / npm run build
  ↓
成功 → 结束
失败 → 回到 Step 1 截图错误信息，再诊断
```

---

### 3.3 breeze_memory — 长期记忆 + SDLC 状态机

```
MemorySystem
├─ SDLCManager
│  ├─ SDLCState (phase: Requirement→Design→Dev→Test→Review→Staging→Release→Postmortem→Done)
│  ├─ PhaseTransition 记录（谁、何时、为什么跳阶段）
│  └─ Checklist for current phase（必须显式勾选完成才允许推进）
│
├─ TaskTracker
│  └─ Task (id, phase, status: Todo/InProgress/Blocked/Done, priority, tags)
│
└─ KnowledgeStore (MVP HashMap · 后续 SQLite + Embedding)
   └─ KnowledgeItem (决策记录 / Bug 修复 / 文档摘要 / 对话总结)
```

**记忆注入策略（每次 LLM 请求前）**：
1. 当前 SDLC 阶段 + 检查项进度
2. 最近 5 条 KnowledgeItem（按 keyword 召回）
3. 当前文件路径 + 相邻 3 个文件摘要
4. 未完成的阻塞 Task

---

### 3.4 breeze_terminal — 多 PTY 终端

基于 `portable-pty`，支持多个并发会话：

| 终端类型 | 用途 | 默认 Shell |
|---------|------|-----------|
| Shell | 用户交互、git 操作 | PowerShell (Win) / zsh (macOS) / bash (Linux) |
| Build | 编译输出 | `cargo build` / `cmake --build` / `idf.py build` |
| Serial | 串口监视器 → 数据来源实际为 `breeze_serial` | N/A (桥接) |
| Flash | 烧录过程输出 | `probe-rs flash` / `esptool.py write_flash` |
| Agent | AI Agent 工具调用（避免污染用户 Shell） | `$SHELL` 独立 cwd |

IPC 通道：
- `terminal_create(kind, size, working_dir)` → `terminal_id`
- `terminal_write(id, data_bytes)` 写入 PTY
- Event `terminal://output { id, data }` 推送 xterm.js

---

### 3.5 breeze_serial — 串口监视器

- 枚举可用串口（VID/PID/生产商/产品名）
- 支持常见参数：波特率 (9600~921600)、数据位 5/6/7/8、奇偶校验、停止位、流控
- 读线程：后台 + 超时容错 + UTF-8 容错
- 事件：`serial://output`（文本 + 原始字节）
- 识别 RP2040 (`VID:2E8A PID:000A`) / ESP32 (`303A:1001`) / GD32 (`28E9:0189`) 并自动推荐波特率

---

### 3.6 breeze_toolchain — 工具链检测 + 脚手架

- 检测：rustc / cargo / probe-rs / arm-none-eabi-gcc / idf.py / openocd / esptool / picotool / dfu-util
- 脚手架生成：
  - `cargo generate` 风格的 Rust 嵌入式模板
  - ESP-IDF 新项目
  - RP2040 Pico SDK + CMake
  - GD32 StdPeriph (国产资料少，配合知识库 + LLM 辅助)

---

### 3.7 breeze_flash — 烧录集成

| 工具 | 支持芯片 | 备注 |
|------|---------|------|
| probe-rs | RP2040, nRF, STM32, GD32 | 首选，DAPLink / CMSIS-DAP / STLink 通用 |
| esptool.py | ESP32 全系列 | UART 下载 |
| picotool | RP2040 | BOOTSEL 模式 |
| openocd | JTAG/SWD 通用 | 调试 |
| dfu-util | STM32, GD32 DFU | USB DFU 模式 |

输出通过 `breeze_terminal` 的 Flash 专用终端显示，进度事件推送到前端。

---

### 3.8 breeze_browser — 可见 + Headless 双轨

**可见浏览器 (WebView Tab)**：
- Tauri 自带 WebView2 (Win) / WKWebView (macOS) / WebKitGTK (Linux)
- 零额外包体
- 用于登录网页模型 ChatGPT / 通义 / Gemini
- 保留 cookies、登录态，跨会话复用

**Headless 浏览器 (按需启动)**：
- 优先顺序：系统已装 Chrome → Edge → Brave → Chromium
- 使用 `headless=new` + `--remote-debugging-port=9222`
- 后续接入 `chromiumoxide` / `thirtyfour` 做精确 DOM 操作
- 截图读图链路：`fetch html → screenshot PNG → base64 → llm_router Provider`

---

### 3.9 breeze_agent — 多线程 Agent 调度器

```
AgentScheduler (tokio tasks 并行)
├─ Agent (id, system_prompt, available_tools[])
├─ ToolRegistry
│  └─ Tool trait (name, description, JSON schema, call(ctx, args) -> ToolResult)
│     ├─ fs.read, fs.write, fs.ls, fs.grep
│     ├─ terminal.run, terminal.write
│     ├─ serial.list, serial.open, serial.write
│     ├─ flash.start, flash.status
│     ├─ browser.navigate, browser.screenshot, browser.fetch
│     ├─ llm.chat, llm.workflow
│     ├─ memory.recall, memory.store, memory.sdlc_transition
│     └─ toolchain.detect, toolchain.scaffold
│
└─ AgentRun (steps: Thought → ToolCall → ToolResult → Thought → … → FinalAnswer)
```

**长线设计**：每次 Agent step 完成都会把状态存到 `breeze_memory`，下次启动可 resume。

---

### 3.10 breeze_fs_watcher — 文件监听

- 项目根目录 + SDK 目录递归监视
- 事件：create / modify / remove
- 去抖后：触发侧边栏刷新 + 自动保存提示 + 可选增量编译触发

---

## 4. 前端布局规范

```
┌────────────────────────────────── 标题栏 (TitleBar) ──────────────────────────┐
│  🍃 清风 IDE — LumenEngine — main.rs      文件 编辑 视图 项目 终端 AI 帮助    │
├────┬─────────┬─────────────────────────────────────────────┬───────────────────┤
│A   │ 文件    │  📁 main.rs   📄 lib.rs   ✕                 │ 🤖 AI · 对话 ⚙    │
│c   ├─────────┤─────────────────────────────────────────────┤───────────────────│
│t   │ SDLC    │                                             │  AI: 你好！       │
│i   │ 流程    │              Monaco Editor                  │  User: ...        │
│v   │         │                                             │  (流式响应)       │
│.   │ 嵌入    │                                             │                   │
│b   │ 工具    │  (空态: 清风 Logo + 欢迎 + 打开项目入口)     │ ══════════════════│
│a   ├─────────┼─────────────────────────────────────────────┤                   │
│r   │ 设置    │  🖥 Shell (1)  📡 串口 (2)  ➕  🗑           │ model▼ wf▼   + 📷│
│    │         │                                             │ [输入框...][发送]│
│    │         │              xterm.js 多 Tab                ├───────────────────┤
│    │         │  PS C:\Code\LumenEngine> cargo build --r..  │ SDLC: 开发编码 6/8│
│    │         │     Compiling lm_engine v0.1.0              │ 📋 检查项列表     │
│    │         │     Finished dev [unoptimized + debuginfo]  │ 📚 记忆/工作流    │
├────┴─────────┴─────────────────────────────────────────────┴───────────────────┤
│ 🔀 main ● 0错误 0警告 ● SDLC: 开发编码   LumenEngine ● UTF-8 ● LF ● v0.1.0     │
└────────────────────────────────── 状态栏 (StatusBar) ──────────────────────────┘
```

### 4.1 AI 侧边栏 5 个 Tab

1. **Chat**：对话 + 模型选择 + 工作流选择 + 工具按钮（📎附加文件、🗂选上下文、📷截图读图、🖼上传图）
2. **SDLC 面板**：阶段进度条、检查项、转移记录、"为什么要有这个面板"说明（教育用户显式 SDLC 的好处）
3. **Memory 面板**：搜索 + 标签 + 知识条目列表（决策、Bug、文档摘要、对话总结）
4. **Workflows 面板**：工作流列表（可展开查看 DAG 步骤 + 每个步骤 Provider/Model/提示）
5. **AI 设置**：Provider 列表、API Key、Base URL、能力标注、模型列表

---

## 5. 数据流与事件总线

### 5.1 事件总线（Rust 侧）

所有 crate 通过 `breeze_core::EventBus` 发布：

| 事件 | 发布者 | 订阅者 |
|------|-------|-------|
| `FileChanged(path)` | fs_watcher | UI 刷新 / 自动保存 |
| `TerminalOutput(id, data)` | terminal | Tauri event → xterm |
| `SerialOutput(port, bytes)` | serial | Terminal Serial Tab |
| `LlmChunk(conv_id, text)` | llm_router | Chat UI 流式 |
| `FlashProgress(id, step, percent)` | flash | UI 烧录进度条 |
| `SdlcTransition(from, to)` | memory | SDLC 面板 + 状态栏 |
| `ToolCallFinish(ok, data)` | agent | Agent 状态 + 对话历史 |

### 5.2 Tauri IPC 命名规范

- **查询类** (纯函数，返回值)：`get_xxx`, `list_xxx`, `ping`
- **动作类** (有副作用)：`open_xxx`, `start_xxx`, `run_xxx`, `create_xxx`, `update_xxx`
- **事件推送** (前端 listen)：`domain://event-name`，如 `terminal://output`

---

## 6. 安全与隐私

| 维度 | 策略 |
|------|------|
| API Key 存储 | 本地用户配置目录，Tauri stronghold 加密。**默认加入 .gitignore**。 |
| 网络访问 | 仅用户配置的 Provider Base URL 和 headless 浏览器。**绝不**向任何遥测服务器发送数据。 |
| 记忆数据 | 本地 SQLite。未来云同步作为可选插件。 |
| WebView 浏览器 | 使用 Tauri 默认隔离，不共享主应用 cookies。单独窗口。 |
| 终端命令 | AI Agent 执行的命令一律在独立 Shell (Agent 终端) 运行，用户可查看并在执行前确认（可配置是否自动确认）。 |

---

## 7. 持久化清单

```
%APPDATA%\breeze\Breeze\
├─ config\
│  └─ config.toml              (编辑器/主题/Provider/工作流)
├─ data\
│  └─ breeze-memory.db         (SQLite: SDLC / Tasks / Knowledge)
├─ store\
│  └─ config.json              (tauri-plugin-store 前端偏好)
└─ logs\
   └─ breeze-YYYYMMDD.log
```

---

## 8. 与明月引擎的协作

清风 → 明月的长期规划：
- 在清风内直接创建「Lumen Engine 场景项目」脚手架
- 嵌入明月的渲染预览面板 (WebGPU WASM build)
- Agent 读场景配置 JSON → 调用明月 DSL 生成实体/材质/脚本
- 浏览器面板 + headless → 捕获明月运行时截图，给多模态模型分析性能瓶颈

---

## 9. 关键非功能性指标（MVP 目标）

| 指标 | 目标 |
|------|------|
| 冷启动（首屏） | < 2.5s |
| 编辑器输入延迟 | < 16ms（Monaco 默认已达标） |
| 终端回显延迟 | < 20ms |
| LLM 首 token 延迟 | < 1.5s（取决于网络，不阻塞 UI） |
| 内存占用（空工程） | < 400MB（对比 VS Code ~600MB） |
| 安装包体积 (Windows x64) | < 25MB（Electron 同类 ~200MB） |
