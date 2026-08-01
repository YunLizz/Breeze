//! SDLC 状态机 — 软件生命周期追踪
//!
//! 解决对话中 AI 忘记推进到哪一步的问题。
//! 每个项目维护一个 SDLCState，阶段切换需显式确认（可通过 IDE UI 按钮或对话命令）。

use super::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum SDLCPhase {
    Requirement,       // 需求分析
    Design,            // 设计（架构/接口/数据库）
    Development,       // 开发编码
    Testing,           // 测试（单测/集成）
    Review,            // 代码审查
    Staging,           // 预上线/灰度
    Release,           // 上线发布
    Postmortem,        // 复盘总结
    Done,              // 完成归档
}

impl SDLCPhase {
    pub fn order(&self) -> u8 {
        match self {
            SDLCPhase::Requirement => 0,
            SDLCPhase::Design => 1,
            SDLCPhase::Development => 2,
            SDLCPhase::Testing => 3,
            SDLCPhase::Review => 4,
            SDLCPhase::Staging => 5,
            SDLCPhase::Release => 6,
            SDLCPhase::Postmortem => 7,
            SDLCPhase::Done => 8,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            SDLCPhase::Requirement => "需求分析",
            SDLCPhase::Design => "设计阶段",
            SDLCPhase::Development => "开发编码",
            SDLCPhase::Testing => "测试验证",
            SDLCPhase::Review => "代码审查",
            SDLCPhase::Staging => "预上线",
            SDLCPhase::Release => "发布上线",
            SDLCPhase::Postmortem => "复盘总结",
            SDLCPhase::Done => "已归档",
        }
    }

    pub fn all() -> &'static [SDLCPhase] {
        &[
            SDLCPhase::Requirement,
            SDLCPhase::Design,
            SDLCPhase::Development,
            SDLCPhase::Testing,
            SDLCPhase::Review,
            SDLCPhase::Staging,
            SDLCPhase::Release,
            SDLCPhase::Postmortem,
            SDLCPhase::Done,
        ]
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhaseTransition {
    pub from: SDLCPhase,
    pub to: SDLCPhase,
    pub timestamp: chrono::DateTime<chrono::Local>,
    pub actor: String, // 用户或 AI agent 名
    pub note: Option<String>,
    pub artifact_path: Option<String>, // 关联产物：需求文档/设计文档/测试报告/审查记录
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SDLCMilestone {
    pub id: Uuid,
    pub title: String,
    pub phase: SDLCPhase,
    pub description: Option<String>,
    pub completed_at: Option<chrono::DateTime<chrono::Local>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SDLCState {
    pub id: String,
    pub project_name: String,
    pub current_phase: SDLCPhase,
    pub phase_started_at: chrono::DateTime<chrono::Local>,
    pub milestones: Vec<SDLCMilestone>,
    pub transitions: Vec<PhaseTransition>,
    pub checklist_for_current_phase: Vec<(String, bool)>,
}

impl SDLCState {
    pub fn new(project_name: impl Into<String>) -> Self {
        let now = chrono::Local::now();
        let id = Uuid::new_v4().to_string();
        let mut this = Self {
            id,
            project_name: project_name.into(),
            current_phase: SDLCPhase::Requirement,
            phase_started_at: now,
            milestones: Vec::new(),
            transitions: Vec::new(),
            checklist_for_current_phase: Self::default_checklist(SDLCPhase::Requirement),
        };
        this.add_milestone("收集用户需求与约束");
        this.add_milestone("确定优先级与范围");
        this
    }

    fn default_checklist(phase: SDLCPhase) -> Vec<(String, bool)> {
        match phase {
            SDLCPhase::Requirement => vec![
                ("明确功能范围与边界".into(), false),
                ("列出非功能需求（性能/安全/兼容）".into(), false),
                ("确认可用硬件与工具链".into(), false),
            ],
            SDLCPhase::Design => vec![
                ("完成架构/模块划分图".into(), false),
                ("定义关键接口与数据结构".into(), false),
                ("风险项与应对策略".into(), false),
            ],
            SDLCPhase::Development => vec![
                ("搭建项目脚手架与基础构建".into(), false),
                ("按模块完成核心代码".into(), false),
                ("关键流程自测通过".into(), false),
            ],
            SDLCPhase::Testing => vec![
                ("单元测试覆盖率达标".into(), false),
                ("集成/手动测试用例通过".into(), false),
                ("Bug 修复与回归通过".into(), false),
            ],
            SDLCPhase::Review => vec![
                ("代码风格/规范检查通过".into(), false),
                ("架构与设计一致性".into(), false),
                ("安全与性能自查".into(), false),
            ],
            SDLCPhase::Staging => vec![
                ("预上线环境部署".into(), false),
                ("生产级联调通过".into(), false),
            ],
            SDLCPhase::Release => vec![
                ("发布包构建完成".into(), false),
                ("发布说明/CHANGELOG".into(), false),
            ],
            SDLCPhase::Postmortem => vec![
                ("记录遗留问题与 TODO".into(), false),
                ("经验教训总结".into(), false),
            ],
            SDLCPhase::Done => vec![],
        }
    }

    pub fn add_milestone(&mut self, title: impl Into<String>) -> Uuid {
        let id = Uuid::new_v4();
        self.milestones.push(SDLCMilestone {
            id,
            title: title.into(),
            phase: self.current_phase,
            description: None,
            completed_at: None,
        });
        id
    }

    pub fn complete_milestone(&mut self, id: Uuid) -> bool {
        if let Some(m) = self.milestones.iter_mut().find(|m| m.id == id) {
            m.completed_at = Some(chrono::Local::now());
            true
        } else {
            false
        }
    }

    /// 阶段切换，记录转移记录
    pub fn transition_to(
        &mut self,
        target: SDLCPhase,
        actor: impl Into<String>,
        note: Option<String>,
        artifact: Option<String>,
    ) -> MemoryResult<()> {
        if target.order() < self.current_phase.order() && target != SDLCPhase::Done {
            return Err(MemoryError::InvalidTransition(format!(
                "不允许从 {} 回退到 {}（如需返工请手动指定）",
                self.current_phase.label(),
                target.label()
            )));
        }
        let from = self.current_phase;
        self.transitions.push(PhaseTransition {
            from,
            to: target,
            timestamp: chrono::Local::now(),
            actor: actor.into(),
            note,
            artifact_path: artifact,
        });
        self.current_phase = target;
        self.phase_started_at = chrono::Local::now();
        self.checklist_for_current_phase = Self::default_checklist(target);
        Ok(())
    }

    pub fn progress(&self) -> f32 {
        let total = (SDLCPhase::Done.order() as f32).max(1.0);
        self.current_phase.order() as f32 / total
    }
}

/// 多项目 SDLC 管理器（MVP 用内存 HashMap，后续落 SQLite）
pub struct SDLCManager {
    states: dashmap::DashMap<String, SDLCState>,
}

impl SDLCManager {
    pub fn new() -> Self {
        Self {
            states: dashmap::DashMap::new(),
        }
    }

    pub fn init_project(&self, project_name: impl Into<String>) -> String {
        let state = SDLCState::new(project_name);
        let id = state.id.clone();
        self.states.insert(id.clone(), state);
        id
    }

    pub fn get(&self, id: &str) -> Option<SDLCState> {
        self.states.get(id).map(|e| e.value().clone())
    }

    pub fn list(&self) -> Vec<SDLCState> {
        self.states.iter().map(|e| e.value().clone()).collect()
    }

    pub fn update<F: FnOnce(&mut SDLCState) -> MemoryResult<()>>(
        &self,
        id: &str,
        f: F,
    ) -> MemoryResult<()> {
        let mut entry = self
            .states
            .get_mut(id)
            .ok_or_else(|| MemoryError::NotFound(format!("SDLC 项目 {}", id)))?;
        f(entry.value_mut())
    }
}

impl Default for SDLCManager {
    fn default() -> Self {
        Self::new()
    }
}
