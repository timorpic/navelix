# TASK.md — 当前任务与 Agent 接力

## 当前任务

- **任务**：系统性架构降熵、规范化归一、模块解耦与复杂度治理。
- **状态**：IN_PROGRESS。
- **Git 分支**：`worktree-arch-governance`（隔离 worktree，基于 `main` @ `5d9617c`）。
- **目标与验收标准**：
  - 建立架构地图、状态所有权、重复实现与偏差台账。
  - 每批完成“基线 → 迁移调用方 → 删除旧实现 → 复审 → 验证 → 加约束”闭环。
  - 保留现有功能、数据兼容性与对外契约；不引入过度抽象或形式化目录搬迁。
  - 已确立的边界具备自动化防回归检查。

## 已完成

- 三路只读审计：API 路由、UI/状态、领域/数据层。
- 基线验证：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm test:coverage`。
- 建立 `docs/ARCHITECTURE-MAP.md`、`docs/adr/0001-governance-boundaries.md`。
- 在隔离 worktree 中工作，忽略本地 worktree 目录。
- 批次 1：收敛 `ConfigInput`、`LinkUsageMap`、`LicensePayload`、环境开关、
  会话常量与 DDL 常量；新增 `env.test.ts`、`architecture-consistency.test.ts`。
- 批次 2：统一链接探针特性键与配置默认值；专注计时单例化；席位计数复用；
  修复恢复后重复迁移与后台 Telegram 路由日志归属。
- 批次 3：通知读取、链接访问记录、后台用户态与工作区事件收敛到客户端适配层。
- 批次 4：看板/日历/项目视图的待办切换统一走 `useWorkspaceTodos`；
  日程管理面板复用共享 `Modal`；链接空态文案本地化。
- 批次 5：AI 工具的待办/项目增改删改走 `todos-projects` 领域入口；
  待办删除路由复用 `deleteTodo`；新增 AI 写路径回归测试。

## 待完成

- 批次 6：API 请求体入口与路由薄层化。
- 批次 7：防回归约束扩展。
- 产品决策待确认：`keepCopies` 云备份保留配额的语义（本地/云端）。

## 关键文件与未提交改动

- `docs/ARCHITECTURE-MAP.md`：治理台账与任务池。
- `docs/adr/README.md`、`docs/adr/0001-governance-boundaries.md`：架构决策。
- `TODO.md`：新增架构治理任务池。

## 验证记录

| 日期 | 命令 | 结果 |
| --- | --- | --- |
| 2026-11-30 | `pnpm typecheck` | 通过 |
| 2026-11-30 | `pnpm lint` | 通过 |
| 2026-11-30 | `pnpm test` | 652 通过 / 0 失败 |
| 2026-11-30 | `pnpm test:coverage` | 88.09% 行 / 83.08% 分支 / 80.05% 函数（基线） |
| 2026-11-30 | `pnpm test`（批次 1） | 665 项，663 通过，2 项因 CE 环境跳过 |
| 2026-11-30 | `pnpm test:coverage`（批次 1） | 90.85% 行 / 83.12% 分支 / 85.56% 函数 |
| 2026-11-30 | `pnpm test`（批次 2） | 674 项，672 通过，2 项因 CE 环境跳过 |
| 2026-11-30 | `pnpm test:coverage`（批次 2） | 90.91% 行 / 83.11% 分支 / 85.71% 函数 |
| 2026-11-30 | `pnpm test`（批次 3） | 676 项，674 通过，2 项因 CE 环境跳过 |
| 2026-11-30 | `pnpm build`（批次 3） | 通过 |
| 2026-11-30 | `pnpm test:coverage`（批次 3） | 90.91% 行 / 83.11% 分支 / 85.71% 函数 |
| 2026-11-30 | `pnpm test`（批次 4） | 676 项，674 通过，2 项因 CE 环境跳过 |
| 2026-11-30 | `pnpm build`（批次 4） | 通过 |
| 2026-11-30 | `pnpm test:coverage`（批次 4） | 90.92% 行 / 83.10% 分支 / 85.71% 函数 |
| 2026-11-30 | `pnpm test`（批次 5） | 679 项，677 通过，2 项因 CE 环境跳过 |
| 2026-11-30 | `pnpm build`（批次 5） | 通过 |
| 2026-11-30 | `pnpm test:coverage`（批次 5） | 92.14% 行 / 82.84% 分支 / 87.01% 函数 |

## 阻塞与风险

- 无阻塞。
- 风险：领域写入下沉与 Provider 拆分影响面大，必须分批并保留回归测试。
- 不在本任务内：破坏性 API 契约变更、Schema 语义变更、依赖升级。

## 下一步（交接）

1. 执行批次 6：API 请求体入口与路由薄层化。
2. 每批独立 commit，保持工作区可回滚。
3. 批次完成后更新本文件与 `TODO.md` 状态。
