# 架构地图与治理台账

> 本文记录模块所有权、状态所有权、重复实现与治理进度。运行架构与部署约束见
> [ARCHITECTURE](ARCHITECTURE.md)，模块组合规则见 [MODULES](MODULES.md)。
> 更新时机：公开入口、状态所有权、数据访问层或架构约束发生变化时。

## 1. 系统形态与依赖方向

单一 Next.js App Router 应用，Node 运行时 + `node:sqlite`。运行时依赖保持单向：

```text
app (页面 / Route Handler)
  → components / hooks / context
  → lib/client（浏览器适配）
  → lib（业务、安全、数据访问）
  → db / migrations（持久化）
```

- `lib/` 不引用页面、组件、Hook 或 Context。
- 客户端导入链不得出现 Node 内置模块、数据库、文件系统或密钥处理。
- 运行时导入无环；类型导入使用 `import type`。
- 现有自动检查：`src/lib/__tests__/module-boundaries.test.ts`。

## 2. 模块所有权

| 领域 | 权威入口 | 边界约定 |
| --- | --- | --- |
| 会话、角色、API Token | `lib/auth/`、`lib/auth.ts` | Barrel 只做重导出；会话常量不依赖数据库连接 |
| 用户数据读取 | `lib/user-data.ts` | SSR、Provider 与 API 的共同读模型 |
| 配置元数据与编解码 | `lib/user-config-columns.ts` | 列定义、SQL 默认值、类型转换、作用域 |
| 全站配置读写 | `lib/global-config.ts`、`lib/system-settings.ts` | 密钥加密与审计由写入入口负责 |
| 项目与待办写入 | `lib/todos-projects.ts` | 事务、revision、通知、项目时间戳联动 |
| 待办读取与归属 | `lib/todo-store.ts` | 本人与被指派任务的唯一查询入口 |
| 工作区版本 | `lib/workspace-revision.ts` | 快照与实体写入共用冲突检查 |
| 通知 | `lib/notification-store.ts` | 写侧来源、读侧投影 |
| 许可与门禁 | `lib/license.ts`、`lib/ee-gate.ts` | 特性键、验签、席位、降级规则 |
| EE 驱动 | `lib/ee-bridge/` | 零数据库依赖的启动注册表 |
| 备份与恢复 | `lib/db-backup.ts`、`lib/db-backup-core.ts`、`lib/db-restore.ts` | 编排 / 物理动作 / 快照还原分离 |
| 日志 | `lib/logging/` | 采集、查询、清理、告警互不反向依赖 |
| 客户端适配 | `lib/client/` | HTTP、下载、本地存储与事件 |
| 工作区状态 | `context/navelix-context.ts`、`components/navelix-provider.tsx` | 唯一用户数据真源 |

## 3. 状态所有权

| 状态 | 所有者 | 约束 |
| --- | --- | --- |
| 用户、分类、链接、项目、待办、配置 | `NavelixProvider` | 组件与 Hook 不建立第二份用户数据 |
| 工作区写入队列与 revision | `NavelixProvider.mutateWorkspace` | 串行保存、冲突刷新、失败保留草稿 |
| 主题与明暗解析 | `NavelixProvider` + 根布局脚本 | 组件不维护私有主题状态 |
| 表单草稿、筛选、分页 | 局部 Hook / 组件 | 可独立，不写入 Provider |
| 专注计时 | `use-focus-tracker` | 页面内单例计时，多消费者共享 |
| 链接访问记录 | `lib/client/link-usage.ts` | 读写与订阅收敛到适配层 |
| 通知读取 | `lib/client/notifications.ts` | 列表、已读、删除统一入口 |

本地存储键（需要新增时先登记）：

| 键 | 所有者 |
| --- | --- |
| `navelix.link.usage` | 链接访问记录 |
| `navelix.focus.tracker.v1` | 专注计时 |
| `navelix_sidebar_left` / `navelix_theme` | 布局 Cookie，由 Provider 与布局共享 |

## 4. 数据访问分层

- Route Handler 只负责鉴权、请求解析、HTTP 语义与响应；业务规则、事务与多表写入由 `lib/` 领域入口承担。
- `lib/` 领域模块拥有 SQL 与事务；纯计算模块不依赖数据库、文件系统或浏览器。
- 探针类只读诊断（`/api/healthz`、`/api/admin/health`）允许在路由内直接执行 PRAGMA 与事务探测。
- 当前仍直接导入 `db` 的路由中，以下含业务写入或多表事务，属于待下沉项：
  `auth/register`、`auth/login`、`admin/users`（创建账号）、`user/data`（快照写入）、
  `categories/team`、`admin/settings`、`admin/cache-purge`。
- 待办删除路由已复用 `deleteTodo`，AI 工具已复用 `todos-projects` 领域入口。
- 其余路由仅做单表只读查询，保留在路由内，避免为转发而新增浅模块。
- 请求体上限：小型 JSON 64 KiB、普通/配置 256 KiB、图片 data URL 4 MiB、
  工作区快照与个人 JSON 导入 32 MiB。

## 5. 重复实现与偏差台账

状态值：`待处理`、`进行中`、`已收敛`、`保留（有明确理由）`。

| ID | 问题 | 证据 | 决策 | 状态 |
| --- | --- | --- | --- | --- |
| DUP-01 | `ConfigInput` 两处定义 | `user-data.ts`、`user-config-columns.ts` | 以列元数据模块为权威 | 已收敛 |
| DUP-02 | `LinkUsageMap` 两处定义 | `recent-activities.ts`、`dashboard-metrics.ts` | 下沉共享类型 | 已收敛 |
| DUP-03 | `LicensePayload` 两套形状 | `license.ts`、`admin-pro.ts` | 零依赖共享类型模块 | 已收敛 |
| DUP-04 | `TRUST_PROXY` / `NAVELIX_COOKIE_SECURE` 重复解析 | `csrf.ts`、`auth/client-id.ts`、`auth/cookie.ts`、`proxy.ts`、`user/locale` | 集中到环境开关模块 | 已收敛 |
| DUP-05 | 同一探针能力两个特性键 | `ee-gate.ts` 用 `link_status_monitor`，`api/link-status` 用 `link_latency_probe` | 统一特性键常量 | 已收敛 |
| DUP-06 | 配置 SQL 默认值与 `configDefault` 不一致 | `user-config-columns.ts` 的 `theme`、`link_status_enabled` | 元数据单一来源并加测试 | 已收敛 |
| DUP-07 | 待办/项目多套写路径 | `todos-projects.ts`、`user-data.ts` 批量写入、`ai-tools.ts`、`todos/[id]` | 领域写入唯一入口 | 已收敛 |
| DUP-08 | 专注计时多实例重复累加 | `dashboard-view`、`focus-stats-widget`、`schedule-overview-column` | 单例计时 + 多订阅 | 已收敛 |
| DUP-13 | 席位计数内联 SQL | `license.ts` 与 `license-seat-store.ts` | 共享计数模块 | 已收敛 |
| DUP-09 | 通知读取三处直接 fetch | `admin/page`、`global-search-results`、`use-recent-activities` | 收敛到 `lib/client/notifications` | 已收敛 |
| DUP-10 | 链接访问记录键与读取分散 | 4 处字面量、多个读取点 | 共享键与读写适配层 | 已收敛 |
| DUP-11 | 用户态三份 | `admin/page` 与 `use-admin-profile-account` 各自请求 `/api/auth/me` | 后台消费 Provider | 已收敛 |
| DUP-14 | 工作区事件名字符串散落 | 6 个组件重复字面量 | 集中事件常量 | 已收敛 |
| DUP-12 | 卡片/表单/徽章/空态样式重复 | 后台多个卡片与表单 | 设计原语 + 变体 | 已收敛 |
| DUP-15 | 日程管理面板私有弹窗 | `schedule-admin-panel.tsx` 手写遮罩/标题/关闭 | 复用共享 `Modal` | 已收敛 |
| DUP-16 | 后台卡片表面样式重复 7 处 | 系统与个人设置卡片 | 抽取共享 `Card` | 已收敛 |
| DUP-18 | `system_settings` 读写散落 | `global-config`、`storage-provider`、`license`、`cloud-backup`、`fingerprint` | 统一仓储入口 | 已收敛 |
| DUP-19 | 配置密钥剔除两套规则 | `config-persistence`、`admin-system` | 共享 `config-secrets` | 已收敛 |
| DUP-20 | Provider 过载 | `navelix-provider.tsx` 同时承担状态、主题、保存队列与 context 组装 | Provider 只组合上下文；主题、实体与工作区状态收敛为 Hook | 已收敛 |
| DUP-21 | 待办优先级归一多份 | `todos-projects`、`ai-tools`、`user-data` | 单一 `normalizePriority` | 已收敛 |
| DUP-22 | 通知来源为开放字符串 | `notification-store`、`recent-activities` | 保留（REST API 文档允许自定义 source，读侧兼容历史关键词） | 保留 |
| DUP-23 | `Overlay` 弹窗缺少 Escape / 遮罩关闭 | `ai-schedule-modal`、`ical-export-modal`、`top-stats-bar` | 为重载弹窗提供可选关闭能力 | 已收敛 |
| DEP-01 | 会话常量放在数据库类型模块 | `auth/cookie.ts` 经 `db.ts` 打开数据库 | 移到独立会话常量模块 | 已收敛 |
| DEP-02 | 初始 Schema 反向依赖迁移层 | `db/schema.ts` 从 `migrations/schema.ts` 取 DDL | DDL 常量下沉到 `db/` | 已收敛 |
| DEP-03 | 后台 Hook 依赖工作区 Hook | `use-admin-links`、`admin-links-table-card` | 纯类型/状态判断下沉 `lib/` | 已收敛（轮询 Hook 作为共享 UI 能力保留） |
| BUG-01 | `keepCopies` 配置无消费者 | `storage-provider`、`admin-pro`、`admin/storage` | 移除无效配置 | 已收敛（EE 驱动契约无远端删除能力） |
| BUG-02 | 恢复后重复迁移 | `admin/backup` 在快照已迁移后再次 `runMigrations` | 删除冗余调用 | 已收敛 |
| BUG-03 | 后台 Telegram 路由日志归属错标 | `admin/telegram` 重导出用户路由 | 提取共享处理器并分别包裹 | 已收敛 |
| API-01 | 请求体上限仅部分路由生效 | 7 个路由使用 `readLimitedJson`，其余裸 `req.json()` | 统一请求体入口 | 已收敛 |
| API-02 | 错误 `code` 由中文文案反查 | `localized-json.ts` 依赖 `source-index.json` | 动态错误显式传 `code` | 已收敛 |
| API-03 | 状态码与成功体不一致 | 404/502、`ok`/`success` | 逐项按契约修正 | 已收敛（favicon 404；幂等删除与 `ok`/`success` 保留为文档契约） |
| API-04 | `ok` / `success` 混用 | 通知与认证路由使用 `ok`，工作区写入使用 `success` | 保留 | 保留（REST API 文档已分别约定） |
| ENF-01 | API 路由日志覆盖 | 日志端点外的路由均需 `withRequestLogging` | AST/文本检查固定 | 已收敛 |
| ENF-02 | 客户端数据访问入口 | 通知与当前用户读取必须经 `lib/client` | 文本检查固定 | 已收敛 |
| ENF-03 | API 请求体读取入口 | 路由不得直接调用 `req.json()` | 文本检查固定 | 已收敛 |
| TX-01 | 事务封装不统一 | `BEGIN IMMEDIATE`、`SAVEPOINT` 各自实现 | 单一事务助手 | 已收敛（领域与运行时统一；历史迁移保持原样） |
| TX-02 | 恢复表与级联删除表各维护一份 | `db-restore.ts`、`admin-users.ts` | 共享表清单 | 已收敛 |

## 6. 治理原则

每批遵循：先建行为基线 → 迁移调用方 → 删除被替代实现 → 独立复审 → 验证 → 加约束。
实际批次范围与提交见第 10 节；未完成项见第 5 节与第 9 节。

## 7. 基线与验证

- 基线（2026-11-30，`main` @ `5d9617c`）：`pnpm typecheck`、`pnpm lint` 通过；
  `pnpm test` 652 项全部通过；覆盖率 88.09% 行 / 83.08% 分支 / 80.05% 函数。
- 每批至少运行 `pnpm typecheck`、`pnpm lint`、`pnpm test`。
- 涉及构建、路由或 UI 的批次追加 `pnpm build` 与相关 Playwright。
- 改动保留在隔离 worktree 的分支上，不 push、不合并。

## 8. 维护规则

- 新增架构偏差时先登记 ID 与证据，再决定修复或保留。
- 已收敛项保留一行结论与提交，不重复复审。
- 不把批次过程、失败尝试或临时日志写入本文件。

## 9. 已知限制

- 历史迁移（`migrations/versions/`）保留各自的显式事务写法，以维持升级路径稳定；
  运行时与领域写操作已统一走 `db/transaction.ts`。
- UI 主要原语（`Card` / `Field` / `Badge` / `Modal` / 空态）已收敛；个别语义化徽章
  变体保留在业务组件内。
- 工作区状态 Hook（`use-navelix-workspace`）仍集中加载、保存队列与 context 组装；
  Provider 已薄化，进一步拆分需独立回归。
- 历史 `user_configs` 行若由 v14 的默认插入创建，可能保留旧默认值
  （`theme='light'`、`link_status_enabled=1`）；无法区分用户主动选择，未做回填。
- 链接探针特性键统一为 `link_status_monitor`。仓库内无 `link_latency_probe` 的签发或
  文档证据；若外部曾按旧键签发授权，需要重签。
- `secret-recovery.ts` 由离线恢复脚本使用，不属于死代码。

## 10. 批次记录

| 批次 | 提交 | 结论 |
| --- | --- | --- |
| 0 | `c335c04` | 架构地图、ADR、任务池入库 |
| 1 | `ebb0ac5` | 共享类型、环境开关、会话常量与 DDL 依赖方向收敛；新增一致性检查 |
| 2 | `8e1cede` | 许可特性键、配置默认值、专注计时单例、席位计数与路由日志归属收敛 |
| 3 | `fa62d13` | 通知、链接访问记录、后台用户态与工作区事件收敛到适配层 |
| 4 | `835706e` | 客户端待办写入统一入口；日程弹窗复用 `Modal`；空态文案本地化 |
| 5 | `78007cb` | AI 工具与待办删除改走领域写入口；新增 AI 写路径回归测试 |
| 6 | `bcc96e4` | 后台资料态复用 Provider；新增 API 日志与客户端数据访问约束 |
| 7 | `4a760df` | 抽取共享 `Card` 并迁移 7 处后台卡片表面样式 |
| 复审 | `16751a0` | 修复资料表单逐字段同步、AI 优先级/空色值、批量链接事件与弹窗遮罩策略 |
| 8 | `b484b9d` | API 请求体统一经 `readJsonBody`，按路由设置大小上限并加约束 |
| 9 | `b97c714` | 动态错误显式 `code`，favicon 缺失改 404，`ok`/`success` 记为文档契约 |
| 10 | `5bef00a` | 统一事务入口；用户表清单集中并由恢复/级联删除共用 |
| 11 | `e0a3274` | 抽取 `Field` / `Badge`；链接探针纯类型与判定下沉 `lib` |
| 12 | `4a1d5e7` | 移除无效 `keepCopies`；删除 `logger.ts` 垫片；批量快照补齐指派通知与项目时间戳 |
| 13 | `067a120` | `system_settings` 读写统一经仓储入口 |
| 14 | `d0554a3` | 配置密钥剔除规则收敛到 `config-secrets` |
| 15 | `311e156` | Provider 薄化为上下文组合；主题、实体与工作区状态收敛为 Hook |
| 16 | `835a149` | 待办优先级归一收敛为单一函数 |
| 17 | `5e95f5e` | `Overlay` 支持 Escape / 点击遮罩关闭并接入三个弹窗 |
| 复审 | `0509f1d` | 放大工作区/媒体请求体上限；修正遮罩拖选误关闭；待办 `updated_at` 对齐；日志预览走仓储 |
